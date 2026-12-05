import itertools
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.config import settings
from app.errors import AppError
from app.limits import limiter
from app.main import app
from app.services import llm

client = TestClient(app)
_clock = itertools.count()


class FakeResult:
    def __init__(self, data, row_count=None):
        self.data = data
        self.count = row_count


class FakeTable:
    def __init__(self, store, name):
        self.store, self.name = store, name
        self.op, self.payload = "select", None
        self.filters, self.sort, self.max_rows, self.want_count = [], None, None, False

    def select(self, *args, count=None, **kwargs):
        self.op, self.want_count = "select", count is not None
        return self

    def insert(self, payload):
        self.op, self.payload = "insert", payload
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def order(self, column, **kwargs):
        self.sort = column
        return self

    def limit(self, n):
        self.max_rows = n
        return self

    def execute(self):
        rows = self.store.setdefault(self.name, [])
        if self.op == "insert":
            stamp = datetime(2026, 1, 1, tzinfo=timezone.utc) + timedelta(seconds=next(_clock))
            row = {
                "id": str(uuid4()),
                "created_at": stamp.isoformat(),
                "ended_at": None,
                "outcome": "active",
                **self.payload,
            }
            rows.append(row)
            return FakeResult([row])
        found = [r for r in rows if all(r.get(c) == v for c, v in self.filters)]
        if self.sort:
            found.sort(key=lambda r: r[self.sort])
        if self.max_rows:
            found = found[: self.max_rows]
        return FakeResult(found, len(found) if self.want_count else None)


class FakeDB:
    def __init__(self):
        self.store = {}

    def table(self, name):
        return FakeTable(self.store, name)


@pytest.fixture
def db(monkeypatch):
    fake = FakeDB()
    monkeypatch.setattr("app.routers.conversations.get_db", lambda: fake)
    monkeypatch.setattr("app.auth.get_db", lambda: fake)
    monkeypatch.setattr(settings, "session_secret", "test-secret")
    monkeypatch.setattr(
        llm, "generate_reply", lambda history, conversation_id, already_booked=False: llm.ChatResult("We open at ten.", None)
    )
    limiter.reset()
    return fake


def start(mode="text"):
    r = client.post("/api/conversations", json={"consent": True, "mode": mode})
    assert r.status_code == 201
    data = r.json()
    return data["id"], {"X-Session-Token": data["session_token"]}


def test_create_requires_consent(db):
    r = client.post("/api/conversations", json={"consent": False})
    assert r.status_code == 400
    assert r.json()["error"]["code"] == "CONSENT_REQUIRED"


def test_create_returns_id_and_token_and_stores_only_a_hash(db):
    r = client.post("/api/conversations", json={"consent": True})
    assert r.status_code == 201
    body = r.json()
    assert body["id"] and body["session_token"]
    assert db.store["conversations"][0]["session_token_hash"] != body["session_token"]


def test_message_without_token_is_401(db):
    cid, _ = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "Hi"})
    assert r.status_code == 401


def test_message_with_wrong_token_is_403(db):
    cid, _ = start()
    r = client.post(
        f"/api/conversations/{cid}/messages",
        json={"content": "Hi"},
        headers={"X-Session-Token": "wrong"},
    )
    assert r.status_code == 403


def test_token_from_another_conversation_is_403(db):
    first, _ = start()
    _, other_headers = start()
    r = client.post(f"/api/conversations/{first}/messages", json={"content": "Hi"}, headers=other_headers)
    assert r.status_code == 403


def test_message_over_500_chars_is_422(db):
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "a" * 501}, headers=headers)
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "INVALID_INPUT"


def test_message_saves_both_rows_and_returns_reply(db):
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "When do you open?"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["reply"] == "We open at ten."
    assert [m["role"] for m in db.store["messages"]] == ["user", "assistant"]


def test_get_returns_messages_but_never_the_token(db):
    cid, headers = start()
    client.post(f"/api/conversations/{cid}/messages", json={"content": "Hello"}, headers=headers)
    r = client.get(f"/api/conversations/{cid}", headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert [m["role"] for m in body["messages"]] == ["user", "assistant"]
    assert "session_token" not in body and "session_token_hash" not in body


def test_get_without_token_is_401(db):
    cid, _ = start()
    assert client.get(f"/api/conversations/{cid}").status_code == 401


def test_message_cap_is_enforced(db):
    cid, headers = start()
    db.store.setdefault("messages", []).extend(
        {
            "id": str(i),
            "conversation_id": cid,
            "role": "user",
            "content": "x",
            "created_at": "2026-01-01T00:00:00+00:00",
        }
        for i in range(30)
    )
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "one more"}, headers=headers)
    assert r.status_code == 429
    assert r.json()["error"]["code"] == "MESSAGE_LIMIT_REACHED"


def test_llm_failure_returns_friendly_message(db, monkeypatch):
    def boom(history, conversation_id, already_booked=False):
        raise AppError(502, "LLM_ERROR", llm.FRIENDLY_ERROR)

    monkeypatch.setattr(llm, "generate_reply", boom)
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "Hello"}, headers=headers)
    assert r.status_code == 502
    assert r.json()["error"]["message"] == llm.FRIENDLY_ERROR


def test_reply_has_no_booking_unless_the_llm_layer_returns_one(db):
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "Hello"}, headers=headers)
    assert r.status_code == 200
    assert r.json()["booking"] is None


def test_booking_from_the_llm_layer_is_returned_to_the_browser(db, monkeypatch):
    booking = {
        "appointment_id": "appt-1",
        "service": "Initial Consultation",
        "starts_at": "2026-12-07T04:30:00+00:00",
        "ends_at": "2026-12-07T05:00:00+00:00",
        "customer_name": "Asha Rao",
        "when": "Monday 7 December, 10:00 AM IST",
    }
    monkeypatch.setattr(
        llm, "generate_reply", lambda history, conversation_id, already_booked=False: llm.ChatResult("Booked.", booking)
    )
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "Book it"}, headers=headers)
    assert r.status_code == 200
    body = r.json()
    assert body["booking"]["appointment_id"] == "appt-1"
    assert body["booking"]["when"] == "Monday 7 December, 10:00 AM IST"
    assert "contact" not in body["booking"]


def test_the_conversation_id_and_booked_state_are_passed_to_the_llm_layer(db, monkeypatch):
    seen = {}

    def spy(history, conversation_id, already_booked=False):
        seen["cid"], seen["already_booked"] = conversation_id, already_booked
        return llm.ChatResult("Ok.", None)

    monkeypatch.setattr(llm, "generate_reply", spy)
    cid, headers = start()
    db.store["conversations"][0]["outcome"] = "booked"
    client.post(f"/api/conversations/{cid}/messages", json={"content": "Thanks"}, headers=headers)
    assert seen == {"cid": cid, "already_booked": True}

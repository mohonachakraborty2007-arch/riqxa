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
    monkeypatch.setattr(llm, "generate_reply", lambda history: "We open at ten.")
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
    def boom(history):
        raise AppError(502, "LLM_ERROR", llm.FRIENDLY_ERROR)

    monkeypatch.setattr(llm, "generate_reply", boom)
    cid, headers = start()
    r = client.post(f"/api/conversations/{cid}/messages", json={"content": "Hello"}, headers=headers)
    assert r.status_code == 502
    assert r.json()["error"]["message"] == llm.FRIENDLY_ERROR

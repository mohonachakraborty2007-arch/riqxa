import json
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.auth import hash_token
from app.config import settings
from app.limits import limiter
from app.main import app
from app.services import summary
from tests.fakedb import FakeDB

client = TestClient(app)

GOOD = json.dumps(
    {"summary": "Asked about prices.", "outcome": "resolved", "topic": "pricing", "customer_name": "Asha"}
)
MESSAGES = [
    {"role": "user", "content": "What do you charge?"},
    {"role": "assistant", "content": "A consultation is 2000 rupees."},
]


# ---------- build_summary ----------


def test_valid_json_is_used(monkeypatch):
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: GOOD)
    result = summary.build_summary(MESSAGES, None)
    assert result == ("Asked about prices.", "resolved", "pricing", "Asha")


@pytest.mark.parametrize(
    "bad",
    [
        "not json at all",
        "{}",
        json.dumps({"summary": "x", "outcome": "great", "topic": "t"}),  # outcome not allowed
        json.dumps({"summary": "", "outcome": "resolved", "topic": "t"}),  # empty summary
        json.dumps({"summary": "x" * 700, "outcome": "resolved", "topic": "t"}),  # too long
    ],
)
def test_invalid_json_falls_back_to_unresolved(monkeypatch, bad):
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: bad)
    result = summary.build_summary(MESSAGES, None)
    assert result.outcome == "unresolved"
    assert result.summary == summary.FALLBACK_SUMMARY


def test_model_error_falls_back_instead_of_failing(monkeypatch):
    def boom(transcript):
        raise RuntimeError("quota")

    monkeypatch.setattr(summary, "_ask_model", boom)
    assert summary.build_summary(MESSAGES, None).outcome == "unresolved"


def test_topic_outside_the_database_list_becomes_other(monkeypatch):
    odd = json.dumps({"summary": "Chat.", "outcome": "resolved", "topic": "Weather chat", "customer_name": ""})
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: odd)
    assert summary.build_summary(MESSAGES, None).topic == "other"


def test_topic_is_matched_ignoring_case_and_spaces(monkeypatch):
    shouty = json.dumps({"summary": "Chat.", "outcome": "resolved", "topic": "  PRICING ", "customer_name": ""})
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: shouty)
    assert summary.build_summary(MESSAGES, None).topic == "pricing"


def test_every_saved_topic_is_allowed(monkeypatch):
    for raw in ("not json", GOOD):
        monkeypatch.setattr(summary, "_ask_model", lambda transcript, raw=raw: raw)
        assert summary.build_summary(MESSAGES, None).topic in summary.TOPICS
        assert summary.build_summary(MESSAGES, {"customer_name": "A", "service": "S"}).topic in summary.TOPICS
    assert summary.NO_QUESTIONS.topic in summary.TOPICS


def test_database_booking_overrides_the_model(monkeypatch):
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: GOOD)
    result = summary.build_summary(MESSAGES, {"customer_name": "Mohona", "service": "Consultation"})
    assert result.outcome == "booked"
    assert result.customer_name == "Mohona"


def test_booked_fallback_still_says_booked(monkeypatch):
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: "nope")
    result = summary.build_summary(MESSAGES, {"customer_name": "Mohona", "service": "Consultation"})
    assert result.outcome == "booked"
    assert "Consultation" in result.summary


def test_no_visitor_message_skips_the_model(monkeypatch):
    def must_not_run(transcript):
        raise AssertionError("Gemini should not be called")

    monkeypatch.setattr(summary, "_ask_model", must_not_run)
    result = summary.build_summary([{"role": "assistant", "content": "Hello"}], None)
    assert result.outcome == "unresolved"


# ---------- POST /api/conversations/{id}/end ----------


def make_db(token="secret-token", with_booking=False):
    cid = str(uuid4())
    created = (datetime.now(timezone.utc) - timedelta(seconds=90)).isoformat()
    db = FakeDB(
        conversations=[
            {
                "id": cid,
                "mode": "voice",
                "outcome": "active",
                "created_at": created,
                "ended_at": None,
                "session_token_hash": hash_token(token),
            }
        ],
        messages=[
            {"id": "1", "conversation_id": cid, "role": "user", "content": "Price?", "created_at": "2026-01-01T00:00:01+00:00"},
            {"id": "2", "conversation_id": cid, "role": "assistant", "content": "2000.", "created_at": "2026-01-01T00:00:02+00:00"},
        ],
        appointments=[],
        slots=[],
    )
    if with_booking:
        slot_id = str(uuid4())
        db.store["slots"].append({"id": slot_id, "services": {"name": "Initial Consultation"}})
        db.store["appointments"].append({"id": "a1", "conversation_id": cid, "slot_id": slot_id, "customer_name": "Mohona"})
    return cid, db


@pytest.fixture
def setup(monkeypatch):
    monkeypatch.setattr(settings, "session_secret", "test-secret")
    limiter.reset()

    def install(**kwargs):
        cid, db = make_db(**kwargs)
        monkeypatch.setattr("app.routers.conversations.get_db", lambda: db)
        monkeypatch.setattr("app.auth.get_db", lambda: db)
        return cid, db

    return install


def test_end_saves_summary_outcome_and_duration(setup, monkeypatch):
    cid, db = setup()
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: GOOD)
    r = client.post(f"/api/conversations/{cid}/end", headers={"X-Session-Token": "secret-token"})
    assert r.status_code == 200
    body = r.json()
    assert body["outcome"] == "resolved" and body["topic"] == "pricing"
    assert 85 <= body["duration_seconds"] <= 120
    saved = db.store["conversations"][0]
    assert saved["ended_at"] and saved["summary"] == "Asked about prices."


def test_end_with_a_booking_sets_booked(setup, monkeypatch):
    cid, db = setup(with_booking=True)
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: GOOD)
    r = client.post(f"/api/conversations/{cid}/end", headers={"X-Session-Token": "secret-token"})
    assert r.json()["outcome"] == "booked"
    assert r.json()["customer_name"] == "Mohona"


def test_end_survives_invalid_model_json(setup, monkeypatch):
    cid, db = setup()
    monkeypatch.setattr(summary, "_ask_model", lambda transcript: "garbage")
    r = client.post(f"/api/conversations/{cid}/end", headers={"X-Session-Token": "secret-token"})
    assert r.status_code == 200
    assert r.json()["outcome"] == "unresolved"
    assert db.store["conversations"][0]["ended_at"]


def test_ending_twice_does_not_call_gemini_again(setup, monkeypatch):
    cid, db = setup()
    calls = []

    def once(transcript):
        calls.append(1)
        return GOOD

    monkeypatch.setattr(summary, "_ask_model", once)
    headers = {"X-Session-Token": "secret-token"}
    first = client.post(f"/api/conversations/{cid}/end", headers=headers)
    second = client.post(f"/api/conversations/{cid}/end", headers=headers)
    assert first.json() == second.json()
    assert len(calls) == 1


def test_end_requires_the_right_token(setup):
    cid, _ = setup()
    assert client.post(f"/api/conversations/{cid}/end").status_code == 401
    wrong = client.post(f"/api/conversations/{cid}/end", headers={"X-Session-Token": "wrong"})
    assert wrong.status_code == 403

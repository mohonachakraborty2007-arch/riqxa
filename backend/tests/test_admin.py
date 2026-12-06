from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from app import auth
from app.config import settings
from app.limits import limiter
from app.main import app
from tests.fakedb import FakeDB

client = TestClient(app)

IST = timezone(timedelta(hours=5, minutes=30))
NOW = datetime.now(IST)


def stamp(days_ago, minute=0):
    return (NOW - timedelta(days=days_ago)).replace(hour=12, minute=minute).astimezone(timezone.utc).isoformat()


def conv(i, outcome, days_ago, topic=None, duration=None):
    return {
        "id": f"00000000-0000-0000-0000-{i:012d}",
        "mode": "voice",
        "outcome": outcome,
        "summary": f"Summary {i}" if outcome != "active" else None,
        "topic": topic,
        "customer_name": None,
        "duration_seconds": duration,
        "created_at": stamp(days_ago, i),
        "ended_at": stamp(days_ago, i) if outcome != "active" else None,
        "session_token_hash": "HASH-MUST-NOT-LEAK",
    }


# A seeded set with known numbers:
# 6 conversations: 2 booked, 1 resolved, 1 unresolved, 2 active. Durations 60, 120, 30 -> average 70.
CONVERSATIONS = [
    conv(1, "booked", 0, "Booking", 60),
    conv(2, "booked", 0, "booking", 120),
    conv(3, "resolved", 1, "Pricing", 30),
    conv(4, "unresolved", 2, "Pricing"),
    conv(5, "active", 0),
    conv(6, "active", 8),  # older than 7 days: counted in totals, not in the chart
]


@pytest.fixture
def api(monkeypatch):
    db = FakeDB(
        conversations=CONVERSATIONS,
        messages=[
            {"id": "m1", "conversation_id": CONVERSATIONS[0]["id"], "role": "user", "content": "Book me", "created_at": stamp(0, 1)},
            {"id": "m2", "conversation_id": CONVERSATIONS[0]["id"], "role": "assistant", "content": "Done", "created_at": stamp(0, 2)},
        ],
        appointments=[
            {"id": "a1", "conversation_id": CONVERSATIONS[0]["id"], "slot_id": "s1", "customer_name": "Asha", "customer_contact": "a@x.com", "created_at": stamp(0, 3)},
            {"id": "a2", "conversation_id": CONVERSATIONS[1]["id"], "slot_id": "s2", "customer_name": "Ravi", "customer_contact": "9876543210", "created_at": stamp(0, 4)},
        ],
        slots=[
            {"id": "s1", "starts_at": "2026-12-07T05:00:00+00:00", "ends_at": "2026-12-07T06:00:00+00:00", "services": {"name": "Initial Consultation"}},
            {"id": "s2", "starts_at": "2026-12-08T05:00:00+00:00", "ends_at": "2026-12-08T06:00:00+00:00", "services": {"name": "Strategy Session"}},
        ],
    )
    monkeypatch.setattr("app.routers.admin.get_db", lambda: db)
    monkeypatch.setattr(settings, "admin_emails", "boss@example.com, Second@Example.com")

    tokens = {"good": "boss@example.com", "other": "stranger@example.com", "upper": "SECOND@example.com"}

    def fake_user(token):
        if token in tokens:
            return tokens[token]
        raise ValueError("bad jwt")  # what a rejected token looks like

    monkeypatch.setattr(auth, "_get_user_email", fake_user)
    limiter.reset()
    return db


ADMIN = {"Authorization": "Bearer good"}
ROUTES = ["/api/admin/stats", "/api/admin/conversations", "/api/admin/appointments", f"/api/admin/conversations/{CONVERSATIONS[0]['id']}"]


@pytest.mark.parametrize("path", ROUTES)
def test_no_token_is_401(api, path):
    r = client.get(path)
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "MISSING_TOKEN"


@pytest.mark.parametrize("path", ROUTES)
def test_malformed_header_is_401(api, path):
    assert client.get(path, headers={"Authorization": "good"}).status_code == 401
    assert client.get(path, headers={"Authorization": "Bearer "}).status_code == 401


@pytest.mark.parametrize("path", ROUTES)
def test_wrong_token_is_401(api, path):
    r = client.get(path, headers={"Authorization": "Bearer forged"})
    assert r.status_code == 401
    assert r.json()["error"]["code"] == "INVALID_TOKEN"


@pytest.mark.parametrize("path", ROUTES)
def test_non_admin_is_403(api, path):
    r = client.get(path, headers={"Authorization": "Bearer other"})
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "NOT_ADMIN"


def test_email_check_ignores_case(api):
    assert client.get("/api/admin/stats", headers={"Authorization": "Bearer upper"}).status_code == 200


def test_empty_admin_list_lets_nobody_in(api, monkeypatch):
    monkeypatch.setattr(settings, "admin_emails", "")
    assert client.get("/api/admin/stats", headers=ADMIN).status_code == 403


def test_supabase_down_is_503(api, monkeypatch):
    import httpx

    def down(token):
        raise httpx.ConnectError("no network")

    monkeypatch.setattr(auth, "_get_user_email", down)
    assert client.get("/api/admin/stats", headers=ADMIN).status_code == 503


def test_stats_match_the_seeded_data(api):
    body = client.get("/api/admin/stats", headers=ADMIN).json()
    assert body["total_conversations"] == 6
    assert (body["booked"], body["resolved"], body["unresolved"], body["active"]) == (2, 1, 1, 2)
    assert body["appointments_booked"] == 2
    assert body["average_duration_seconds"] == 70
    assert len(body["conversations_per_day"]) == 7
    assert sum(d["count"] for d in body["conversations_per_day"]) == 5  # the 8-day-old one is outside
    assert body["conversations_per_day"][-1]["count"] == 3  # today: two booked and one active
    assert body["top_topics"][0] == {"topic": "Booking", "count": 2} or body["top_topics"][0]["count"] == 2
    assert {t["topic"].lower(): t["count"] for t in body["top_topics"]} == {"booking": 2, "pricing": 2}


def test_conversation_list_pages_and_filters(api):
    first = client.get("/api/admin/conversations?limit=2", headers=ADMIN).json()
    assert first["total"] == 6 and len(first["items"]) == 2
    second = client.get("/api/admin/conversations?limit=2&offset=2", headers=ADMIN).json()
    assert {i["id"] for i in first["items"]}.isdisjoint({i["id"] for i in second["items"]})
    booked = client.get("/api/admin/conversations?status=booked", headers=ADMIN).json()
    assert booked["total"] == 2 and all(i["outcome"] == "booked" for i in booked["items"])
    assert client.get("/api/admin/conversations?status=nonsense", headers=ADMIN).status_code == 422
    assert client.get("/api/admin/conversations?limit=500", headers=ADMIN).status_code == 422


def test_session_hash_never_leaks(api):
    for path in ("/api/admin/conversations", f"/api/admin/conversations/{CONVERSATIONS[0]['id']}"):
        assert "HASH-MUST-NOT-LEAK" not in client.get(path, headers=ADMIN).text


def test_conversation_detail_has_messages_and_appointment(api):
    body = client.get(f"/api/admin/conversations/{CONVERSATIONS[0]['id']}", headers=ADMIN).json()
    assert [m["role"] for m in body["messages"]] == ["user", "assistant"]
    assert body["appointments"][0]["service"] == "Initial Consultation"
    assert body["appointments"][0]["contact"] == "a@x.com"


def test_unknown_conversation_is_404(api):
    r = client.get("/api/admin/conversations/11111111-1111-1111-1111-111111111111", headers=ADMIN)
    assert r.status_code == 404


def test_appointments_list_joins_service_and_time(api):
    body = client.get("/api/admin/appointments", headers=ADMIN).json()
    assert body["total"] == 2
    names = {a["customer_name"]: a["service"] for a in body["items"]}
    assert names == {"Asha": "Initial Consultation", "Ravi": "Strategy Session"}

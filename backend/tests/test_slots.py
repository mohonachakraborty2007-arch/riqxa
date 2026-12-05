from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


class FakeQuery:
    def __init__(self, rows):
        self.rows = rows

    def __getattr__(self, name):
        return lambda *args, **kwargs: self

    def execute(self):
        return type("Result", (), {"data": self.rows})()


class FakeDB:
    def __init__(self, rows):
        self.rows = rows

    def table(self, name):
        return FakeQuery(self.rows)


def test_slots_bad_date_returns_422():
    r = client.get("/api/slots?date=hello")
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "INVALID_INPUT"


def test_slots_returns_json_list(monkeypatch):
    rows = [
        {
            "id": "abc",
            "starts_at": "2026-12-07T04:30:00+00:00",
            "ends_at": "2026-12-07T05:00:00+00:00",
            "services": {"name": "Initial Consultation"},
        }
    ]
    monkeypatch.setattr("app.routers.slots.get_db", lambda: FakeDB(rows))
    r = client.get("/api/slots")
    assert r.status_code == 200
    assert r.json()[0]["service"] == "Initial Consultation"
from types import SimpleNamespace
from uuid import uuid4

import pytest
from google.genai import types

from app.services import tools

CONVERSATION = "conv-1"


class FakeQuery:
    def __init__(self, rows, count=None):
        self.rows, self.count = rows, count

    def __getattr__(self, name):  # select, eq, gt, gte, lt, order, limit all return self
        return lambda *args, **kwargs: self

    def execute(self):
        return SimpleNamespace(data=self.rows, count=self.count)


class FakeRpc:
    def __init__(self, db, params):
        self.db, self.params = db, params

    def execute(self):
        self.db.rpc_calls.append(self.params)
        if self.db.rpc_error:
            raise self.db.rpc_error
        return SimpleNamespace(data=self.db.rpc_result)


class FakeDB:
    def __init__(self, slot_rows=None, appointment_count=0, rpc_result=None, rpc_error=None):
        self.slot_rows = slot_rows or []
        self.appointment_count = appointment_count
        self.rpc_result = rpc_result
        self.rpc_error = rpc_error
        self.rpc_calls = []

    def table(self, name):
        if name == "appointments":
            return FakeQuery([], count=self.appointment_count)
        return FakeQuery(self.slot_rows)

    def rpc(self, name, params):
        assert name == "book_slot"
        return FakeRpc(self, params)


def slot_row(service="Initial Consultation", starts="2026-12-07T04:30:00+00:00"):
    return {
        "id": str(uuid4()),
        "starts_at": starts,
        "ends_at": "2026-12-07T05:00:00+00:00",
        "services": {"name": service},
    }


RPC_OK = {
    "appointment_id": "appt-1",
    "starts_at": "2026-12-07T04:30:00+00:00",
    "ends_at": "2026-12-07T05:00:00+00:00",
    "service": "Initial Consultation",
    "customer_name": "Asha Rao",
}


def use_db(monkeypatch, db):
    monkeypatch.setattr("app.services.tools.get_db", lambda: db)
    return db


def good_args(**overrides):
    args = {"slot_id": str(uuid4()), "customer_name": "Asha Rao", "contact": "asha@example.com"}
    args.update(overrides)
    return args


# ---------- get_available_slots ----------


def test_slots_are_formatted_in_india_time(monkeypatch):
    use_db(monkeypatch, FakeDB(slot_rows=[slot_row()]))
    result = tools.run_tool("get_available_slots", {}, CONVERSATION)
    assert result["ok"] is True
    first = result["slots"][0]
    assert first["when"] == "Monday 7 December, 10:00 AM IST"
    assert first["starts_at"] == "2026-12-07T10:00:00+05:30"
    assert first["service"] == "Initial Consultation"
    assert first["slot_id"]


def test_invalid_date_is_rejected_without_touching_the_database(monkeypatch):
    use_db(monkeypatch, FakeDB(slot_rows=[slot_row()]))
    result = tools.run_tool("get_available_slots", {"date": "next tuesday"}, CONVERSATION)
    assert result["ok"] is False and result["error"] == "invalid_date"


def test_service_filter_matches_by_name(monkeypatch):
    rows = [slot_row("Initial Consultation"), slot_row("Strategy Session")]
    use_db(monkeypatch, FakeDB(slot_rows=rows))
    result = tools.run_tool("get_available_slots", {"service": "strategy"}, CONVERSATION)
    assert [s["service"] for s in result["slots"]] == ["Strategy Session"]


def test_slot_list_is_capped(monkeypatch):
    use_db(monkeypatch, FakeDB(slot_rows=[slot_row() for _ in range(20)]))
    result = tools.run_tool("get_available_slots", {}, CONVERSATION)
    assert len(result["slots"]) == tools.MAX_SLOTS_RETURNED


def test_no_matching_slots_returns_an_empty_list(monkeypatch):
    use_db(monkeypatch, FakeDB(slot_rows=[]))
    result = tools.run_tool("get_available_slots", {"date": "2026-12-06"}, CONVERSATION)
    assert result["ok"] is True and result["slots"] == []


# ---------- book_appointment ----------


def test_successful_booking_returns_the_database_result(monkeypatch):
    db = use_db(monkeypatch, FakeDB(rpc_result=RPC_OK))
    args = good_args(conversation_id="someone-elses-conversation")  # the model cannot choose this
    result = tools.run_tool("book_appointment", args, CONVERSATION)
    assert result["ok"] is True
    assert result["booking"]["appointment_id"] == "appt-1"
    assert result["booking"]["when"] == "Monday 7 December, 10:00 AM IST"
    assert db.rpc_calls[0]["p_conversation_id"] == CONVERSATION
    assert "contact" not in str(result["booking"]) and "asha@example.com" not in str(result)


@pytest.mark.parametrize(
    "overrides",
    [
        {"slot_id": "not-a-uuid"},
        {"slot_id": ""},
        {"customer_name": "A"},
        {"customer_name": "x" * 61},
        {"customer_name": "1234"},
        {"customer_name": "<script>"},
        {"contact": "hello"},
        {"contact": "12345"},
        {"contact": "not an email@"},
        {"contact": ""},
    ],
)
def test_invalid_details_never_reach_the_database(monkeypatch, overrides):
    db = use_db(monkeypatch, FakeDB(rpc_result=RPC_OK))
    result = tools.run_tool("book_appointment", good_args(**overrides), CONVERSATION)
    assert result["ok"] is False and result["error"] == "invalid_details"
    assert db.rpc_calls == []


@pytest.mark.parametrize("contact", ["asha@example.com", "+91 98765 43210", "9876543210", "(022) 1234-5678"])
def test_valid_contacts_are_accepted(monkeypatch, contact):
    use_db(monkeypatch, FakeDB(rpc_result=RPC_OK))
    result = tools.run_tool("book_appointment", good_args(contact=contact), CONVERSATION)
    assert result["ok"] is True


def test_taken_slot_fails_cleanly(monkeypatch):
    error = Exception("{'message': 'SLOT_UNAVAILABLE', 'code': 'P0001'}")
    use_db(monkeypatch, FakeDB(rpc_error=error))
    result = tools.run_tool("book_appointment", good_args(), CONVERSATION)
    assert result["ok"] is False and result["error"] == "slot_unavailable"
    assert "booking" not in result


def test_second_booking_in_one_conversation_is_refused(monkeypatch):
    db = use_db(monkeypatch, FakeDB(appointment_count=1, rpc_result=RPC_OK))
    result = tools.run_tool("book_appointment", good_args(), CONVERSATION)
    assert result["ok"] is False and result["error"] == "already_booked"
    assert db.rpc_calls == []


def test_unexpected_database_error_becomes_a_safe_failure(monkeypatch):
    use_db(monkeypatch, FakeDB(rpc_error=Exception("connection reset")))
    result = tools.run_tool("book_appointment", good_args(), CONVERSATION)
    assert result["ok"] is False and result["error"] == "tool_failed"


def test_unknown_tool_is_refused():
    result = tools.run_tool("delete_everything", {}, CONVERSATION)
    assert result["ok"] is False and result["error"] == "unknown_tool"


# ---------- Gemini declarations ----------


def test_tool_declarations_are_valid_for_the_sdk():
    names = [d.name for d in tools.TOOLS.function_declarations]
    assert names == ["get_available_slots", "book_appointment"]
    config = types.GenerateContentConfig(
        tools=[tools.TOOLS],
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )
    assert config.tools

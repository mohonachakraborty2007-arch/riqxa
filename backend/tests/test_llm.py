from types import SimpleNamespace

import pytest
from google.genai import types

from app.errors import AppError
from app.services import llm

HISTORY = [{"role": "user", "content": "hi"}]
CID = "conv-1"

BOOKING = {
    "appointment_id": "appt-1",
    "service": "Initial Consultation",
    "starts_at": "2026-12-07T04:30:00+00:00",
    "ends_at": "2026-12-07T05:00:00+00:00",
    "customer_name": "Asha Rao",
    "when": "Monday 7 December, 10:00 AM IST",
}


class FakeAPIError(Exception):
    def __init__(self, code):
        super().__init__(f"fake error {code}")
        self.code = code


def text_response(text):
    content = types.Content(role="model", parts=[types.Part(text=text or "")])
    return SimpleNamespace(function_calls=None, text=text, candidates=[SimpleNamespace(content=content)])


def tool_response(name, args):
    part = types.Part(function_call=types.FunctionCall(name=name, args=args))
    content = types.Content(role="model", parts=[part])
    call = SimpleNamespace(name=name, args=args)
    return SimpleNamespace(function_calls=[call], text=None, candidates=[SimpleNamespace(content=content)])


def script(monkeypatch, responses):
    """_call_gemini returns (or raises) the given items in order. Returns the list of contents sizes."""
    queue, sizes = list(responses), []

    def fake(contents):
        sizes.append(len(contents))
        item = queue.pop(0)
        if isinstance(item, Exception):
            raise item
        return item

    monkeypatch.setattr(llm, "_call_gemini", fake)
    return sizes


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    monkeypatch.setattr(llm.time, "sleep", lambda seconds: None)


# ---------- retries and errors (same behaviour as Phase 5) ----------


def test_retries_on_429_then_succeeds(monkeypatch):
    sizes = script(monkeypatch, [FakeAPIError(429), FakeAPIError(429), text_response("Hello **there**")])
    result = llm.generate_reply(HISTORY, CID)
    assert result.reply == "Hello there" and result.booking is None
    assert len(sizes) == 3


def test_retries_on_503(monkeypatch):
    script(monkeypatch, [FakeAPIError(503), text_response("Hello")])
    assert llm.generate_reply(HISTORY, CID).reply == "Hello"


def test_gives_up_after_two_retries(monkeypatch):
    sizes = script(monkeypatch, [FakeAPIError(429)] * 3)
    with pytest.raises(AppError) as info:
        llm.generate_reply(HISTORY, CID)
    assert info.value.code == "LLM_QUOTA" and len(sizes) == 3


def test_other_errors_do_not_retry(monkeypatch):
    sizes = script(monkeypatch, [FakeAPIError(500)])
    with pytest.raises(AppError) as info:
        llm.generate_reply(HISTORY, CID)
    assert info.value.code == "LLM_ERROR" and len(sizes) == 1


def test_empty_reply_is_an_error(monkeypatch):
    script(monkeypatch, [text_response("")])
    with pytest.raises(AppError) as info:
        llm.generate_reply(HISTORY, CID)
    assert info.value.code == "LLM_EMPTY"


def test_clean_reply_removes_markdown():
    assert llm.clean_reply("**Hi** `x`\n- item") == "Hi x\nitem"


# ---------- tool loop ----------


def test_tool_round_then_answer(monkeypatch):
    sizes = script(
        monkeypatch,
        [tool_response("get_available_slots", {"date": "2026-12-07"}), text_response("We have 10 AM free.")],
    )
    seen = []

    def fake_tool(name, args, conversation_id):
        seen.append((name, args, conversation_id))
        return {"ok": True, "slots": []}

    monkeypatch.setattr(llm.tools, "run_tool", fake_tool)
    result = llm.generate_reply(HISTORY, CID)
    assert result.reply == "We have 10 AM free." and result.booking is None
    assert seen == [("get_available_slots", {"date": "2026-12-07"}, CID)]
    assert sizes == [1, 3]  # history, then history + model call + tool result


def test_booking_is_returned_only_when_the_tool_succeeded(monkeypatch):
    script(
        monkeypatch,
        [tool_response("book_appointment", {"slot_id": "x"}), text_response("Done. You are booked.")],
    )
    monkeypatch.setattr(llm.tools, "run_tool", lambda n, a, c: {"ok": True, "booking": BOOKING})
    result = llm.generate_reply(HISTORY, CID)
    assert result.booking == BOOKING


def test_failed_booking_tool_gives_no_booking(monkeypatch):
    script(
        monkeypatch,
        [tool_response("book_appointment", {"slot_id": "x"}), text_response("Sorry, that time was just taken.")],
    )
    monkeypatch.setattr(llm.tools, "run_tool", lambda n, a, c: {"ok": False, "error": "slot_unavailable"})
    result = llm.generate_reply(HISTORY, CID)
    assert result.booking is None and result.reply == "Sorry, that time was just taken."


def test_unbacked_booking_claim_is_replaced(monkeypatch):
    script(monkeypatch, [text_response("Great, you're all booked for 10 AM!")])
    result = llm.generate_reply(HISTORY, CID)
    assert result.reply == llm.SAFE_NO_BOOKING and result.booking is None


def test_curly_apostrophe_claim_is_also_replaced(monkeypatch):
    script(monkeypatch, [text_response("Perfect, I’ve booked your slot.")])
    assert llm.generate_reply(HISTORY, CID).reply == llm.SAFE_NO_BOOKING


def test_claim_is_allowed_when_the_conversation_is_already_booked(monkeypatch):
    script(monkeypatch, [text_response("Yes, you're booked. See you then!")])
    result = llm.generate_reply(HISTORY, CID, already_booked=True)
    assert result.reply == "Yes, you're booked. See you then!"


def test_honest_sentences_are_not_replaced(monkeypatch):
    script(monkeypatch, [text_response("I have not booked anything yet. Which time suits you?")])
    assert llm.generate_reply(HISTORY, CID).reply.startswith("I have not booked")


def test_tool_loop_is_capped(monkeypatch):
    sizes = script(monkeypatch, [tool_response("get_available_slots", {})] * 10)
    monkeypatch.setattr(llm.tools, "run_tool", lambda n, a, c: {"ok": True, "slots": []})
    with pytest.raises(AppError) as info:
        llm.generate_reply(HISTORY, CID)
    assert info.value.code == "LLM_LOOP"
    assert len(sizes) == llm.MAX_TOOL_ROUNDS == 4


def test_loop_cap_after_a_real_booking_still_confirms_from_the_database(monkeypatch):
    script(monkeypatch, [tool_response("book_appointment", {})] * 10)
    monkeypatch.setattr(llm.tools, "run_tool", lambda n, a, c: {"ok": True, "booking": BOOKING})
    result = llm.generate_reply(HISTORY, CID)
    assert result.booking == BOOKING
    assert "Initial Consultation" in result.reply and "10:00 AM" in result.reply

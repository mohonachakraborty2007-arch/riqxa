import pytest

from app.errors import AppError
from app.services import llm


class FakeAPIError(Exception):
    def __init__(self, code):
        super().__init__(f"fake error {code}")
        self.code = code


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    monkeypatch.setattr(llm.time, "sleep", lambda seconds: None)


def test_retries_on_429_then_succeeds(monkeypatch):
    calls = {"n": 0}

    def flaky(history):
        calls["n"] += 1
        if calls["n"] < 3:
            raise FakeAPIError(429)
        return "Hello **there**"

    monkeypatch.setattr(llm, "_call_gemini", flaky)
    assert llm.generate_reply([{"role": "user", "content": "hi"}]) == "Hello there"
    assert calls["n"] == 3


def test_gives_up_after_two_retries(monkeypatch):
    calls = {"n": 0}

    def always_429(history):
        calls["n"] += 1
        raise FakeAPIError(429)

    monkeypatch.setattr(llm, "_call_gemini", always_429)
    with pytest.raises(AppError) as info:
        llm.generate_reply([{"role": "user", "content": "hi"}])
    assert info.value.code == "LLM_QUOTA"
    assert calls["n"] == 3


def test_other_errors_do_not_retry(monkeypatch):
    calls = {"n": 0}

    def broken(history):
        calls["n"] += 1
        raise FakeAPIError(500)

    monkeypatch.setattr(llm, "_call_gemini", broken)
    with pytest.raises(AppError) as info:
        llm.generate_reply([{"role": "user", "content": "hi"}])
    assert info.value.code == "LLM_ERROR"
    assert calls["n"] == 1


def test_empty_reply_is_an_error(monkeypatch):
    monkeypatch.setattr(llm, "_call_gemini", lambda history: "")
    with pytest.raises(AppError) as info:
        llm.generate_reply([{"role": "user", "content": "hi"}])
    assert info.value.code == "LLM_EMPTY"


def test_clean_reply_removes_markdown():
    assert llm.clean_reply("**Hi** `x`\n- item") == "Hi x\nitem"

import pytest

from app.config import settings
from app.errors import AppError
from app.services import llm
from tests.test_llm import HISTORY, CID, FakeAPIError, text_response


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    monkeypatch.setattr(llm.time, "sleep", lambda seconds: None)


def test_uses_fallback_model_when_main_is_overloaded(monkeypatch):
    monkeypatch.setattr(settings, "gemini_fallback_model", "backup-model")
    main_calls = []

    def main(contents):
        main_calls.append(1)
        raise FakeAPIError(503)

    monkeypatch.setattr(llm, "_call_gemini", main)
    monkeypatch.setattr(llm, "_call_fallback", lambda contents: text_response("From the backup"))
    assert llm.generate_reply(HISTORY, CID).reply == "From the backup"
    assert len(main_calls) == 3  # the main model is still retried first


def test_no_fallback_when_not_configured(monkeypatch):
    monkeypatch.setattr(settings, "gemini_fallback_model", "")
    monkeypatch.setattr(llm, "_call_gemini", lambda contents: (_ for _ in ()).throw(FakeAPIError(503)))
    with pytest.raises(AppError) as error:
        llm.generate_reply(HISTORY, CID)
    assert error.value.status_code == 502


def test_fallback_failure_still_gives_friendly_error(monkeypatch):
    monkeypatch.setattr(settings, "gemini_fallback_model", "backup-model")
    monkeypatch.setattr(llm, "_call_gemini", lambda contents: (_ for _ in ()).throw(FakeAPIError(503)))
    monkeypatch.setattr(llm, "_call_fallback", lambda contents: (_ for _ in ()).throw(FakeAPIError(503)))
    with pytest.raises(AppError) as error:
        llm.generate_reply(HISTORY, CID)
    assert error.value.code == "LLM_ERROR"

import logging
import re
import time
from functools import lru_cache
from typing import NamedTuple

from google import genai
from google.genai import types

from app.config import settings
from app.errors import AppError
from app.services import tools
from app.services.prompts import build_system_prompt

logger = logging.getLogger("riqxa")

FRIENDLY_ERROR = "I could not answer that. Please try again or type your question."
RETRY_DELAYS = (1, 2)  # seconds; two retries on quota/overload errors
MAX_TOOL_ROUNDS = 4  # Gemini calls per visitor message; stops endless tool loops

SAFE_NO_BOOKING = (
    "I have not booked anything yet. Tell me which open time you would like and I will check it for you."
)

# Phrases that claim a booking happened. Used only when no tool actually booked anything.
BOOKING_CLAIM = re.compile(
    r"you(?:'re| are) (?:all )?(?:booked|confirmed|set)\b"
    r"|i(?:'ve| have) (?:booked|confirmed|scheduled)\b"
    r"|your (?:appointment|booking|session|slot)\b[^.!?]{0,40}\b(?:is|has been) (?:booked|confirmed|scheduled)\b"
    r"|(?:is|has been) successfully booked\b",
    re.IGNORECASE,
)


class ChatResult(NamedTuple):
    reply: str
    booking: dict | None  # set only when the database really created an appointment


@lru_cache
def _client() -> genai.Client:
    if not settings.gemini_api_key or not settings.gemini_model:
        raise RuntimeError("GEMINI_API_KEY and GEMINI_MODEL must be set in backend/.env")
    return genai.Client(api_key=settings.gemini_api_key)


def clean_reply(text: str) -> str:
    """Remove markdown characters so the reply reads and sounds natural."""
    text = re.sub(r"[*`#>]+", "", text)
    text = re.sub(r"^\s*[-•]\s+", "", text, flags=re.MULTILINE)
    text = re.sub(r"[ \t]+\n", "\n", text)
    return text.strip()


def _to_contents(history: list[dict]) -> list:
    return [
        types.Content(
            role="model" if m["role"] == "assistant" else "user",
            parts=[types.Part(text=m["content"])],
        )
        for m in history
    ]


def _call_model(contents: list, model: str):
    return _client().models.generate_content(
        model=model,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=build_system_prompt(),
            temperature=0.3,
            tools=[tools.TOOLS],
            # We run the tools ourselves so the server stays in control.
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
        ),
    )


def _call_gemini(contents: list):
    return _call_model(contents, settings.gemini_model)


def _call_fallback(contents: list):
    return _call_model(contents, settings.gemini_fallback_model)


def _call_with_retry(contents: list):
    for attempt in range(len(RETRY_DELAYS) + 1):
        try:
            return _call_gemini(contents)
        except AppError:
            raise
        except Exception as exc:
            code = getattr(exc, "code", None)
            if code in (429, 503) and attempt < len(RETRY_DELAYS):
                time.sleep(RETRY_DELAYS[attempt])
                continue
            if code in (429, 503) and settings.gemini_fallback_model:
                # The main model is overloaded or out of quota, so try the backup model once.
                logger.warning("Main model unavailable (%s). Trying %s", code, settings.gemini_fallback_model)
                try:
                    return _call_fallback(contents)
                except Exception:
                    logger.exception("Fallback Gemini call failed")
            else:
                logger.exception("Gemini call failed")
            if code == 429:
                raise AppError(
                    429,
                    "LLM_QUOTA",
                    "I am getting a lot of questions right now. Please wait a minute and try again.",
                )
            raise AppError(502, "LLM_ERROR", FRIENDLY_ERROR)
    raise AppError(502, "LLM_ERROR", FRIENDLY_ERROR)  # not reached; keeps the type checker happy


def _booking_sentence(booking: dict) -> str:
    return f"Your {booking['service']} is booked for {booking['when']}."


def _finish(response, booking: dict | None, already_booked: bool) -> ChatResult:
    text = clean_reply(response.text or "")
    if not text:
        if booking:
            return ChatResult(_booking_sentence(booking), booking)
        raise AppError(502, "LLM_EMPTY", FRIENDLY_ERROR)
    # Safety net: never let the model claim a booking that the database did not make.
    if booking is None and not already_booked and BOOKING_CLAIM.search(text.replace("’", "'")):
        logger.warning("Replaced a booking claim that no tool backed up")
        text = SAFE_NO_BOOKING
    return ChatResult(text, booking)


def generate_reply(history: list[dict], conversation_id: str, already_booked: bool = False) -> ChatResult:
    """history: [{"role": "user" | "assistant", "content": "..."}], oldest first."""
    contents = _to_contents(history)
    booking: dict | None = None

    for _ in range(MAX_TOOL_ROUNDS):
        response = _call_with_retry(contents)
        calls = list(response.function_calls or [])
        if not calls:
            return _finish(response, booking, already_booked)

        contents.append(response.candidates[0].content)
        parts = []
        for call in calls:
            result = tools.run_tool(call.name, dict(call.args or {}), conversation_id)
            if call.name == "book_appointment" and result.get("ok"):
                booking = result["booking"]
            parts.append(types.Part.from_function_response(name=call.name, response=result))
        contents.append(types.Content(role="user", parts=parts))

    logger.warning("Tool loop reached its %s-round cap", MAX_TOOL_ROUNDS)
    if booking:
        return ChatResult(_booking_sentence(booking), booking)
    raise AppError(502, "LLM_LOOP", FRIENDLY_ERROR)

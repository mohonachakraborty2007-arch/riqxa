import logging
import re
import time
from functools import lru_cache

from google import genai
from google.genai import types

from app.config import settings
from app.errors import AppError
from app.services.prompts import build_system_prompt

logger = logging.getLogger("riqxa")

FRIENDLY_ERROR = "I could not answer that. Please try again or type your question."
RETRY_DELAYS = (1, 2)  # seconds; two retries on quota/overload errors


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


def _call_gemini(history: list[dict]) -> str:
    contents = [
        types.Content(
            role="model" if m["role"] == "assistant" else "user",
            parts=[types.Part(text=m["content"])],
        )
        for m in history
    ]
    response = _client().models.generate_content(
        model=settings.gemini_model,
        contents=contents,
        config=types.GenerateContentConfig(
            system_instruction=build_system_prompt(),
            temperature=0.3,
        ),
    )
    return response.text or ""


def generate_reply(history: list[dict]) -> str:
    """history: [{"role": "user" | "assistant", "content": "..."}], oldest first."""
    for attempt in range(len(RETRY_DELAYS) + 1):
        try:
            text = clean_reply(_call_gemini(history))
            if not text:
                raise AppError(502, "LLM_EMPTY", FRIENDLY_ERROR)
            return text
        except AppError:
            raise
        except Exception as exc:
            code = getattr(exc, "code", None)
            if code in (429, 503) and attempt < len(RETRY_DELAYS):
                time.sleep(RETRY_DELAYS[attempt])
                continue
            logger.exception("Gemini call failed")
            if code == 429:
                raise AppError(
                    429,
                    "LLM_QUOTA",
                    "I am getting a lot of questions right now. Please wait a minute and try again.",
                )
            raise AppError(502, "LLM_ERROR", FRIENDLY_ERROR)
    raise AppError(502, "LLM_ERROR", FRIENDLY_ERROR)  # not reached; keeps the type checker happy

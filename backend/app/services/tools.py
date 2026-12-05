"""The two tools Gemini may call. The server validates every argument and the database decides."""

import logging
import re
from datetime import date, datetime, timedelta, timezone
from uuid import UUID

from google.genai import types

from app.db import get_db

logger = logging.getLogger("riqxa")

IST = timezone(timedelta(hours=5, minutes=30))
MAX_SLOTS_RETURNED = 8
MAX_BOOKINGS_PER_CONVERSATION = 1

_EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_CHARS = re.compile(r"^\+?[0-9\s\-()]+$")
_BAD_NAME_CHARS = re.compile(r"[\x00-\x1f<>]")


# ---------- what Gemini is told about the tools ----------

TOOLS = types.Tool(
    function_declarations=[
        types.FunctionDeclaration(
            name="get_available_slots",
            description=(
                "List open future appointment slots from the database, earliest first. "
                "Optionally filter by one day or by service name. Times are India time."
            ),
            parameters=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "date": types.Schema(
                        type=types.Type.STRING,
                        description="Optional day to check, formatted YYYY-MM-DD (India time).",
                    ),
                    "service": types.Schema(
                        type=types.Type.STRING,
                        description="Optional service name, for example Strategy Session.",
                    ),
                },
            ),
        ),
        types.FunctionDeclaration(
            name="book_appointment",
            description=(
                "Book one open slot for the visitor. Call it only after the visitor chose a slot "
                "and gave their full name and a phone number or email."
            ),
            parameters=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "slot_id": types.Schema(
                        type=types.Type.STRING,
                        description="The slot_id exactly as returned by get_available_slots.",
                    ),
                    "customer_name": types.Schema(type=types.Type.STRING, description="Visitor's full name."),
                    "contact": types.Schema(
                        type=types.Type.STRING, description="Visitor's phone number or email address."
                    ),
                },
                required=["slot_id", "customer_name", "contact"],
            ),
        ),
    ]
)


# ---------- helpers ----------


def to_ist(value) -> datetime:
    dt = value if isinstance(value, datetime) else datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    return dt.astimezone(IST)


def human_when(value) -> str:
    """For example: Monday 7 December, 10:00 AM IST."""
    dt = to_ist(value)
    return f"{dt:%A} {dt.day} {dt:%B}, {dt.strftime('%I:%M %p').lstrip('0')} IST"


def _invalid(message: str) -> dict:
    return {"ok": False, "error": "invalid_details", "message": message}


def _valid_contact(value: str) -> bool:
    if len(value) <= 100 and _EMAIL.match(value):
        return True
    if _PHONE_CHARS.match(value):
        digits = re.sub(r"\D", "", value)
        return 10 <= len(digits) <= 15
    return False


# ---------- tool 1: look up slots ----------


def get_available_slots(args: dict) -> dict:
    day = None
    raw_date = args.get("date")
    if raw_date:
        try:
            day = date.fromisoformat(str(raw_date).strip())
        except ValueError:
            return {"ok": False, "error": "invalid_date", "message": "The date must be formatted YYYY-MM-DD."}

    wanted_service = str(args.get("service") or "").strip().lower()

    query = (
        get_db()
        .table("slots")
        .select("id, starts_at, ends_at, services(name)")
        .eq("is_booked", False)
        .gt("starts_at", datetime.now(timezone.utc).isoformat())
        .order("starts_at")
        .limit(50)
    )
    if day is not None:
        start = datetime(day.year, day.month, day.day, tzinfo=IST)
        end = start + timedelta(days=1)
        query = query.gte("starts_at", start.isoformat()).lt("starts_at", end.isoformat())

    rows = query.execute().data
    if wanted_service:
        rows = [r for r in rows if wanted_service in r["services"]["name"].lower()]
    rows = rows[:MAX_SLOTS_RETURNED]

    slots = [
        {
            "slot_id": r["id"],
            "service": r["services"]["name"],
            "when": human_when(r["starts_at"]),
            "starts_at": to_ist(r["starts_at"]).isoformat(),
        }
        for r in rows
    ]
    if not slots:
        return {"ok": True, "slots": [], "message": "There are no open slots that match."}
    return {"ok": True, "slots": slots}


# ---------- tool 2: book a slot ----------


def book_appointment(args: dict, conversation_id: str) -> dict:
    slot_id = str(args.get("slot_id") or "").strip()
    name = str(args.get("customer_name") or "").strip()
    contact = str(args.get("contact") or "").strip()

    try:
        UUID(slot_id)
    except ValueError:
        return _invalid("slot_id must be a slot_id returned by get_available_slots.")
    if not (2 <= len(name) <= 60) or _BAD_NAME_CHARS.search(name) or not any(c.isalpha() for c in name):
        return _invalid("The name must be 2 to 60 characters. Ask the visitor for their full name.")
    if not _valid_contact(contact):
        return _invalid("The contact must be a valid phone number or email address. Ask the visitor again.")

    db = get_db()
    already = (
        db.table("appointments")
        .select("id", count="exact")
        .eq("conversation_id", conversation_id)
        .execute()
        .count
        or 0
    )
    if already >= MAX_BOOKINGS_PER_CONVERSATION:
        return {
            "ok": False,
            "error": "already_booked",
            "message": "This conversation already has an appointment. Only one can be booked here.",
        }

    try:
        data = (
            db.rpc(
                "book_slot",
                {
                    "p_slot_id": slot_id,
                    "p_conversation_id": conversation_id,  # always the server's value, never the model's
                    "p_name": name,
                    "p_contact": contact,
                },
            )
            .execute()
            .data
        )
    except Exception as exc:
        if "SLOT_UNAVAILABLE" in f"{exc} {getattr(exc, 'message', '')}":
            return {
                "ok": False,
                "error": "slot_unavailable",
                "message": "That slot is no longer available. Offer the visitor other open slots.",
            }
        raise

    booking = {
        "appointment_id": data["appointment_id"],
        "service": data["service"],
        "starts_at": data["starts_at"],
        "ends_at": data["ends_at"],
        "customer_name": data["customer_name"],
        "when": human_when(data["starts_at"]),
    }
    return {"ok": True, "booking": booking}


# ---------- entry point used by llm.py ----------


def run_tool(name: str, args: dict, conversation_id: str) -> dict:
    try:
        if name == "get_available_slots":
            return get_available_slots(args)
        if name == "book_appointment":
            return book_appointment(args, conversation_id)
    except Exception:
        logger.exception("Tool %s failed", name)
        return {
            "ok": False,
            "error": "tool_failed",
            "message": "That did not work. Tell the visitor you could not complete it and ask them to try again.",
        }
    return {"ok": False, "error": "unknown_tool", "message": "That tool does not exist."}

import logging
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Query

from app.db import get_db
from app.errors import AppError
from app.schemas import Slot

logger = logging.getLogger("riqxa")

router = APIRouter(prefix="/api", tags=["slots"])

# The business works in India time (no daylight saving), so a fixed offset is enough.
IST = timezone(timedelta(hours=5, minutes=30))


@router.get("/slots", response_model=list[Slot])
def list_slots(day: date | None = Query(default=None, alias="date")):
    """Open future slots, earliest first. Optional ?date=YYYY-MM-DD (India time)."""
    try:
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
    except Exception:
        logger.exception("Could not load slots")
        raise AppError(500, "DATABASE_ERROR", "Could not load slots. Please try again.")

    return [
        Slot(
            id=row["id"],
            starts_at=row["starts_at"],
            ends_at=row["ends_at"],
            service=row["services"]["name"],
        )
        for row in rows
    ]
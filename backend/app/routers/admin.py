"""Admin API. Every route needs a valid Supabase login whose email is in ADMIN_EMAILS."""

from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request

from app.auth import require_admin
from app.db import get_db
from app.errors import AppError
from app.limits import READ_LIMIT, limiter
from app.schemas import (
    AdminAppointment,
    AdminAppointmentList,
    AdminConversationDetail,
    AdminConversationItem,
    AdminConversationList,
    AdminStats,
    ChatMessage,
    DayCount,
    TopicCount,
)

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])

IST = timezone(timedelta(hours=5, minutes=30))
STATS_SAMPLE = 1000  # stats are computed from the latest 1000 conversations
CONTACT_COLUMNS = ("customer_contact", "contact", "customer_phone", "customer_email", "customer_phone_or_email")

Outcome = Literal["active", "booked", "resolved", "unresolved"]


def _parse(value) -> datetime:
    return datetime.fromisoformat(str(value).replace("Z", "+00:00"))


def _item(row: dict) -> dict:
    return {
        "id": row["id"],
        "mode": row.get("mode") or "text",
        "outcome": row.get("outcome") or "active",
        "summary": row.get("summary"),
        "topic": row.get("topic"),
        "customer_name": row.get("customer_name"),
        "duration_seconds": row.get("duration_seconds"),
        "created_at": row["created_at"],
        "ended_at": row.get("ended_at"),
    }


def _appointments(db, rows: list[dict]) -> list[AdminAppointment]:
    """Adds service and time from the slots table (a separate query, so no table link is assumed)."""
    slot_ids = [r["slot_id"] for r in rows if r.get("slot_id")]
    slots: dict[str, dict] = {}
    if slot_ids:
        found = (
            db.table("slots").select("id, starts_at, ends_at, services(name)").in_("id", slot_ids).execute().data
        )
        slots = {s["id"]: s for s in found}

    out = []
    for r in rows:
        slot = slots.get(r.get("slot_id"), {})
        out.append(
            AdminAppointment(
                id=r["id"],
                conversation_id=r.get("conversation_id"),
                customer_name=r.get("customer_name") or "",
                contact=next((r[c] for c in CONTACT_COLUMNS if r.get(c)), None),
                service=(slot.get("services") or {}).get("name"),
                starts_at=slot.get("starts_at"),
                ends_at=slot.get("ends_at"),
                created_at=r.get("created_at"),
            )
        )
    return out


@router.get("/stats", response_model=AdminStats)
@limiter.limit(READ_LIMIT)
def stats(request: Request):
    db = get_db()
    total = db.table("conversations").select("id", count="exact").limit(1).execute().count or 0
    rows = (
        db.table("conversations")
        .select("id, created_at, outcome, duration_seconds, topic")
        .order("created_at", desc=True)
        .limit(STATS_SAMPLE)
        .execute()
        .data
    )
    appointments = db.table("appointments").select("id", count="exact").limit(1).execute().count or 0

    outcomes = Counter((r.get("outcome") or "active") for r in rows)

    durations = [r["duration_seconds"] for r in rows if r.get("duration_seconds") is not None]
    average = round(sum(durations) / len(durations)) if durations else None

    today = datetime.now(IST).date()
    days = [today - timedelta(days=i) for i in range(6, -1, -1)]
    per_day = Counter(_parse(r["created_at"]).astimezone(IST).date() for r in rows)

    topics: Counter = Counter()
    names: dict[str, str] = {}
    for r in rows:
        topic = (r.get("topic") or "").strip()
        if topic:
            topics[topic.lower()] += 1
            names.setdefault(topic.lower(), topic)

    return AdminStats(
        total_conversations=total,
        active=outcomes["active"],
        resolved=outcomes["resolved"],
        unresolved=outcomes["unresolved"],
        booked=outcomes["booked"],
        appointments_booked=appointments,
        average_duration_seconds=average,
        conversations_per_day=[DayCount(date=d.isoformat(), count=per_day.get(d, 0)) for d in days],
        top_topics=[TopicCount(topic=names[k], count=n) for k, n in topics.most_common(5)],
    )


@router.get("/conversations", response_model=AdminConversationList)
@limiter.limit(READ_LIMIT)
def list_conversations(
    request: Request,
    status: Outcome | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    query = (
        get_db()
        .table("conversations")
        .select("id, mode, outcome, summary, topic, customer_name, duration_seconds, created_at, ended_at", count="exact")
    )
    if status:
        query = query.eq("outcome", status)
    result = query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
    return AdminConversationList(
        items=[AdminConversationItem(**_item(r)) for r in result.data],
        total=result.count or 0,
        limit=limit,
        offset=offset,
    )


@router.get("/conversations/{conversation_id}", response_model=AdminConversationDetail)
@limiter.limit(READ_LIMIT)
def conversation_detail(request: Request, conversation_id: UUID):
    db = get_db()
    cid = str(conversation_id)
    found = (
        db.table("conversations")
        .select("id, mode, outcome, summary, topic, customer_name, duration_seconds, created_at, ended_at")
        .eq("id", cid)
        .limit(1)
        .execute()
        .data
    )
    if not found:
        raise AppError(404, "NOT_FOUND", "Conversation not found.")

    messages = (
        db.table("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", cid)
        .order("created_at")
        .execute()
        .data
    )
    appts = db.table("appointments").select("*").eq("conversation_id", cid).execute().data
    return AdminConversationDetail(
        **_item(found[0]),
        messages=[ChatMessage(**m) for m in messages],
        appointments=_appointments(db, appts),
    )


@router.get("/appointments", response_model=AdminAppointmentList)
@limiter.limit(READ_LIMIT)
def list_appointments(
    request: Request,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    db = get_db()
    result = (
        db.table("appointments")
        .select("*", count="exact")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return AdminAppointmentList(
        items=_appointments(db, result.data), total=result.count or 0, limit=limit, offset=offset
    )

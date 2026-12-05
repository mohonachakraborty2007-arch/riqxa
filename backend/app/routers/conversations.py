from fastapi import APIRouter, Depends, Request

from app.auth import hash_token, new_token, require_conversation
from app.db import get_db
from app.errors import AppError
from app.limits import CREATE_LIMIT, MESSAGE_LIMIT, READ_LIMIT, limiter
from app.schemas import (
    ChatMessage,
    ChatReply,
    ConversationCreate,
    ConversationCreated,
    ConversationOut,
    MessageIn,
)
from app.services import llm

router = APIRouter(prefix="/api", tags=["conversations"])

MAX_USER_MESSAGES = 30


@router.post("/conversations", response_model=ConversationCreated, status_code=201)
@limiter.limit(CREATE_LIMIT)
def create_conversation(request: Request, body: ConversationCreate):
    if not body.consent:
        raise AppError(400, "CONSENT_REQUIRED", "Please accept the consent notice to start.")
    token = new_token()
    row = (
        get_db()
        .table("conversations")
        .insert({"mode": body.mode, "session_token_hash": hash_token(token)})
        .execute()
        .data[0]
    )
    # The token is returned only here, never from the GET endpoints.
    return ConversationCreated(id=row["id"], session_token=token)


@router.post("/conversations/{conversation_id}/messages", response_model=ChatReply)
@limiter.limit(MESSAGE_LIMIT)
def send_message(request: Request, body: MessageIn, conversation: dict = Depends(require_conversation)):
    if conversation.get("ended_at"):
        raise AppError(409, "CONVERSATION_ENDED", "This conversation has ended. Please start a new one.")

    db = get_db()
    cid = conversation["id"]

    sent = (
        db.table("messages")
        .select("id", count="exact")
        .eq("conversation_id", cid)
        .eq("role", "user")
        .execute()
        .count
        or 0
    )
    if sent >= MAX_USER_MESSAGES:
        raise AppError(
            429,
            "MESSAGE_LIMIT_REACHED",
            "This conversation has reached its message limit. Please start a new one.",
        )

    db.table("messages").insert({"conversation_id": cid, "role": "user", "content": body.content}).execute()

    history = (
        db.table("messages")
        .select("role, content")
        .eq("conversation_id", cid)
        .order("created_at")
        .execute()
        .data
    )

    result = llm.generate_reply(history, cid, already_booked=conversation.get("outcome") == "booked")

    db.table("messages").insert({"conversation_id": cid, "role": "assistant", "content": result.reply}).execute()
    # booking is not None only when the database function really created the appointment
    return ChatReply(reply=result.reply, booking=result.booking)


@router.get("/conversations/{conversation_id}", response_model=ConversationOut)
@limiter.limit(READ_LIMIT)
def get_conversation(request: Request, conversation: dict = Depends(require_conversation)):
    rows = (
        get_db()
        .table("messages")
        .select("id, role, content, created_at")
        .eq("conversation_id", conversation["id"])
        .order("created_at")
        .execute()
        .data
    )
    return ConversationOut(
        id=conversation["id"],
        mode=conversation["mode"],
        outcome=conversation["outcome"],
        created_at=conversation["created_at"],
        messages=[ChatMessage(**row) for row in rows],
    )

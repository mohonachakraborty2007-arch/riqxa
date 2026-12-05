from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, StrictBool, StringConstraints


class Slot(BaseModel):
    id: str
    starts_at: datetime
    ends_at: datetime
    service: str


class ConversationCreate(BaseModel):
    consent: StrictBool
    mode: Literal["voice", "text"] = "text"


class ConversationCreated(BaseModel):
    id: str
    session_token: str


class MessageIn(BaseModel):
    content: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]


class ChatMessage(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class Booking(BaseModel):
    """Built only from the database's answer, never from the model's text."""

    appointment_id: str
    service: str
    starts_at: datetime
    ends_at: datetime
    customer_name: str
    when: str  # for example: Monday 7 December, 10:00 AM IST


class ChatReply(BaseModel):
    reply: str
    booking: Booking | None = None


class ConversationOut(BaseModel):
    id: str
    mode: str
    outcome: str
    created_at: datetime
    messages: list[ChatMessage]

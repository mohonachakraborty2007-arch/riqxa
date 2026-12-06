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


# ---------- end of conversation ----------


class EndOut(BaseModel):
    outcome: str
    summary: str
    topic: str
    customer_name: str
    duration_seconds: int


# ---------- admin ----------


class AdminConversationItem(BaseModel):
    id: str
    mode: str
    outcome: str
    summary: str | None = None
    topic: str | None = None
    customer_name: str | None = None
    duration_seconds: int | None = None
    created_at: datetime
    ended_at: datetime | None = None


class AdminConversationList(BaseModel):
    items: list[AdminConversationItem]
    total: int
    limit: int
    offset: int


class AdminAppointment(BaseModel):
    id: str
    conversation_id: str | None = None
    customer_name: str
    contact: str | None = None
    service: str | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    created_at: datetime | None = None


class AdminAppointmentList(BaseModel):
    items: list[AdminAppointment]
    total: int
    limit: int
    offset: int


class AdminConversationDetail(AdminConversationItem):
    messages: list[ChatMessage]
    appointments: list[AdminAppointment]


class DayCount(BaseModel):
    date: str  # YYYY-MM-DD, India time
    count: int


class TopicCount(BaseModel):
    topic: str
    count: int


class AdminStats(BaseModel):
    total_conversations: int
    active: int
    resolved: int
    unresolved: int
    booked: int
    appointments_booked: int
    average_duration_seconds: int | None
    conversations_per_day: list[DayCount]
    top_topics: list[TopicCount]

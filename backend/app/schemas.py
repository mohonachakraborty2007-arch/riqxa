from datetime import datetime

from pydantic import BaseModel


class Slot(BaseModel):
    id: str
    starts_at: datetime
    ends_at: datetime
    service: str
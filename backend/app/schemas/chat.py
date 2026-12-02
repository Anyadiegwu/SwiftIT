from datetime import datetime
from uuid import UUID

from pydantic import Field, model_validator

from app.models.chat import ChatRole
from app.schemas.base import CamelModel

MAX_MESSAGE_LENGTH = 4000
MAX_PASTED_TEXT_LENGTH = 60_000


class MessageCreate(CamelModel):
    content: str = Field(default="", max_length=MAX_MESSAGE_LENGTH)
    pasted_text: str | None = Field(default=None, max_length=MAX_PASTED_TEXT_LENGTH)
    document_ids: list[UUID] = Field(default_factory=list, max_length=5)

    @model_validator(mode="after")
    def require_content(self) -> "MessageCreate":
        self.content = self.content.strip()
        if not self.content and not (self.pasted_text or "").strip():
            message = "message content must not be blank"
            raise ValueError(message)
        return self


class ChatDocumentOut(CamelModel):
    id: UUID
    file_name: str
    created_at: datetime


class MessageOut(CamelModel):
    id: UUID
    role: ChatRole
    content: str
    pasted_text: str | None = None
    documents: list[ChatDocumentOut] = Field(default_factory=list)
    created_at: datetime


class SessionSummary(CamelModel):
    id: UUID
    title: str
    updated_at: datetime


class SessionOut(SessionSummary):
    messages: list[MessageOut]
    documents: list[ChatDocumentOut] = Field(default_factory=list)


class ExchangeOut(CamelModel):
    user_message: MessageOut
    assistant_message: MessageOut

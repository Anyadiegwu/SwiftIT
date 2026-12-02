from dataclasses import dataclass
from pathlib import Path

from app.services.resume import (
    MAX_EXTRACTED_CHARACTERS,
    InvalidResumeError,
    ResumeTooLargeError,
    UnreadableResumeError,
    extract_document_text,
)

MAX_CHAT_DOCUMENT_BYTES = 1024 * 1024
MAX_CHAT_DOCUMENTS_PER_SESSION = 5
ALLOWED_CHAT_DOCUMENT_EXTENSIONS = {".pdf", ".docx", ".md", ".txt"}


class InvalidChatDocumentError(Exception):
    pass


class ChatDocumentTooLargeError(Exception):
    pass


class TooManyChatDocumentsError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class ChatDocumentInput:
    file_name: str
    extracted_text: str


async def extract_chat_document(filename: str, data: bytes) -> ChatDocumentInput:
    extension = Path(filename).suffix.lower()
    if extension not in ALLOWED_CHAT_DOCUMENT_EXTENSIONS:
        raise InvalidChatDocumentError
    if len(data) > MAX_CHAT_DOCUMENT_BYTES:
        raise ChatDocumentTooLargeError

    if extension in {".pdf", ".docx"}:
        try:
            text = await extract_document_text(filename, data, MAX_CHAT_DOCUMENT_BYTES)
        except (
            InvalidResumeError,
            ResumeTooLargeError,
            UnreadableResumeError,
        ) as error:
            raise InvalidChatDocumentError from error
    else:
        try:
            text = data.decode("utf-8-sig")
        except UnicodeDecodeError as error:
            raise InvalidChatDocumentError from error
        text = text[:MAX_EXTRACTED_CHARACTERS]

    if not text.strip():
        raise InvalidChatDocumentError
    safe_name = Path(filename.replace("\\", "/")).name[:255]
    return ChatDocumentInput(safe_name, text)

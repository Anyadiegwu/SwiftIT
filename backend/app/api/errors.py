from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.services.auth import (
    AdminRequiredError,
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    NotAuthenticatedError,
)
from app.services.chat import ChatDocumentNotFoundError, ChatSessionNotFoundError
from app.services.chat_documents import (
    ChatDocumentTooLargeError,
    InvalidChatDocumentError,
    TooManyChatDocumentsError,
)
from app.services.llm.base import LLMUnavailableError
from app.services.profile import ProfileRequiredError
from app.services.resume import (
    InvalidResumeError,
    ResumeTooLargeError,
    UnreadableResumeError,
)

ERROR_RESPONSES: dict[type[Exception], tuple[int, str]] = {
    EmailAlreadyRegisteredError: (
        status.HTTP_409_CONFLICT,
        "An account with this email already exists",
    ),
    InvalidCredentialsError: (
        status.HTTP_401_UNAUTHORIZED,
        "Email or password is incorrect",
    ),
    NotAuthenticatedError: (status.HTTP_401_UNAUTHORIZED, "Not authenticated"),
    AdminRequiredError: (status.HTTP_403_FORBIDDEN, "Administrator access required"),
    ChatSessionNotFoundError: (
        status.HTTP_404_NOT_FOUND,
        "Conversation not found",
    ),
    ChatDocumentNotFoundError: (
        status.HTTP_404_NOT_FOUND,
        "One or more attachments were not found in this conversation",
    ),
    InvalidChatDocumentError: (
        status.HTTP_400_BAD_REQUEST,
        "Upload a valid PDF, DOCX, Markdown, or plain text document.",
    ),
    ChatDocumentTooLargeError: (
        status.HTTP_413_CONTENT_TOO_LARGE,
        "Each document must be 1 MB or smaller.",
    ),
    TooManyChatDocumentsError: (
        status.HTTP_409_CONFLICT,
        "A conversation can contain up to 5 documents.",
    ),
    LLMUnavailableError: (
        status.HTTP_502_BAD_GATEWAY,
        "The assistant is unavailable right now. Try again.",
    ),
    InvalidResumeError: (status.HTTP_400_BAD_REQUEST, "Upload a PDF or DOCX file."),
    UnreadableResumeError: (
        status.HTTP_422_UNPROCESSABLE_CONTENT,
        "We could not read enough text from that CV. "
        "Try another file or enter your details manually.",
    ),
    ResumeTooLargeError: (
        status.HTTP_413_CONTENT_TOO_LARGE,
        "Choose a file that is 5 MB or smaller.",
    ),
    ProfileRequiredError: (
        status.HTTP_409_CONFLICT,
        "Complete your profile before uploading a resume",
    ),
}


def register_exception_handlers(app: FastAPI) -> None:
    for exception_type, (status_code, detail) in ERROR_RESPONSES.items():
        app.add_exception_handler(exception_type, _build_handler(status_code, detail))


ExceptionHandler = Callable[[Request, Exception], Awaitable[JSONResponse]]


def _build_handler(status_code: int, detail: str) -> ExceptionHandler:
    async def handler(_: Request, __: Exception) -> JSONResponse:
        return JSONResponse(status_code=status_code, content={"detail": detail})

    return handler

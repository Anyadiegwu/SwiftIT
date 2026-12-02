from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.api.deps import CurrentUserDep, LLMDep, SessionDep
from app.models import ChatSession
from app.schemas.chat import (
    ChatDocumentOut,
    ExchangeOut,
    MessageCreate,
    SessionOut,
    SessionSummary,
)
from app.services import chat as chat_service
from app.services.chat_documents import (
    MAX_CHAT_DOCUMENT_BYTES,
    MAX_CHAT_DOCUMENTS_PER_SESSION,
    ChatDocumentInput,
    TooManyChatDocumentsError,
    extract_chat_document,
)

router = APIRouter(prefix="/chat", tags=["chat"])


@router.get("/sessions", response_model=list[SessionSummary])
async def list_sessions(user: CurrentUserDep, session: SessionDep) -> list[ChatSession]:
    return await chat_service.list_sessions(session, user)


@router.post(
    "/sessions", response_model=SessionOut, status_code=status.HTTP_201_CREATED
)
async def create_session(
    payload: MessageCreate,
    user: CurrentUserDep,
    session: SessionDep,
    llm: LLMDep,
) -> ChatSession:
    return await chat_service.create_session(session, user, llm, payload)


async def parse_documents(files: list[UploadFile]) -> list[ChatDocumentInput]:
    if len(files) > MAX_CHAT_DOCUMENTS_PER_SESSION:
        raise TooManyChatDocumentsError
    documents = []
    for file in files:
        data = await file.read(MAX_CHAT_DOCUMENT_BYTES + 1)
        documents.append(await extract_chat_document(file.filename or "", data))
    return documents


async def parse_message_form(
    content: Annotated[str, Form()],
    pasted_text: Annotated[str | None, Form()] = None,
) -> MessageCreate:
    return MessageCreate(content=content, pasted_text=pasted_text)


@router.post(
    "/sessions/with-documents",
    response_model=SessionOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_session_with_documents(
    payload: Annotated[MessageCreate, Depends(parse_message_form)],
    files: Annotated[list[UploadFile], File()],
    user: CurrentUserDep,
    session: SessionDep,
    llm: LLMDep,
) -> ChatSession:
    documents = await parse_documents(files)
    return await chat_service.create_session(session, user, llm, payload, documents)


@router.get("/sessions/{session_id}", response_model=SessionOut)
async def read_session(
    session_id: UUID, user: CurrentUserDep, session: SessionDep
) -> ChatSession:
    return await chat_service.get_session_for_user(session, user, session_id)


@router.post(
    "/sessions/{session_id}/documents",
    status_code=status.HTTP_201_CREATED,
)
async def upload_session_documents(
    session_id: UUID,
    files: Annotated[list[UploadFile], File()],
    user: CurrentUserDep,
    session: SessionDep,
) -> list[ChatDocumentOut]:
    documents = await parse_documents(files)
    return await chat_service.add_documents(session, user, session_id, documents)


@router.delete(
    "/sessions/{session_id}/documents/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_session_document(
    session_id: UUID,
    document_id: UUID,
    user: CurrentUserDep,
    session: SessionDep,
) -> None:
    await chat_service.remove_document(session, user, session_id, document_id)


@router.post(
    "/sessions/{session_id}/messages",
    response_model=ExchangeOut,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    session_id: UUID,
    payload: MessageCreate,
    user: CurrentUserDep,
    session: SessionDep,
    llm: LLMDep,
) -> dict[str, object]:
    user_message, assistant_message = await chat_service.send_message(
        session, user, llm, session_id, payload
    )
    return {"user_message": user_message, "assistant_message": assistant_message}

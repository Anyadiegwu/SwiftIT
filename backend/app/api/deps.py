from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.models import User
from app.services.auth import (
    ACCESS_COOKIE,
    AdminRequiredError,
    get_user_from_token,
)
from app.services.llm.base import LLMClient
from app.services.llm.factory import get_llm
from app.services.profile import ResumeResources
from app.services.resume_storage import LocalResumeStorage, ResumeStorage

SessionDep = Annotated[AsyncSession, Depends(get_session)]
SettingsDep = Annotated[Settings, Depends(get_settings)]
LLMDep = Annotated[LLMClient, Depends(get_llm)]


def get_resume_resources(settings: SettingsDep) -> ResumeResources:
    return ResumeResources(
        settings.max_resume_bytes,
        LocalResumeStorage(settings.resume_upload_dir),
    )


ResumeResourcesDep = Annotated[ResumeResources, Depends(get_resume_resources)]


async def get_current_user(
    request: Request, session: SessionDep, settings: SettingsDep
) -> User:
    return await get_user_from_token(
        session, settings, request.cookies.get(ACCESS_COOKIE), "access"
    )


CurrentUserDep = Annotated[User, Depends(get_current_user)]


async def get_admin_user(user: CurrentUserDep) -> User:
    if not user.is_admin:
        raise AdminRequiredError
    return user


def get_resume_storage(settings: SettingsDep) -> ResumeStorage:
    return LocalResumeStorage(settings.resume_upload_dir)


AdminUserDep = Annotated[User, Depends(get_admin_user)]
ResumeStorageDep = Annotated[ResumeStorage, Depends(get_resume_storage)]

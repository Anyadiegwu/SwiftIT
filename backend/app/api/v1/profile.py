import json
from typing import Annotated

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from pydantic import ValidationError

from app.api.deps import (
    CurrentUserDep,
    LLMDep,
    ResumeResourcesDep,
    ResumeStorageDep,
    SessionDep,
    SettingsDep,
)
from app.models import Profile
from app.schemas.profile import ProfileIn, ProfileOut, ResumeAnalysis
from app.services.profile import (
    attach_resume,
    complete_onboarding,
    get_profile,
    save_profile,
)
from app.services.resume import ResumeUpload
from app.services.resume_analysis import analyze_resume

router = APIRouter(prefix="/profile", tags=["profile"])


async def read_upload(file: UploadFile, max_bytes: int) -> ResumeUpload:
    data = await file.read(max_bytes + 1)
    return ResumeUpload(file.filename or "resume", data)


@router.get("", response_model=ProfileOut)
async def read_profile(user: CurrentUserDep, session: SessionDep) -> Profile:
    profile = await get_profile(session, user.id)
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return profile


@router.put("", response_model=ProfileOut)
async def update_profile(
    payload: ProfileIn, user: CurrentUserDep, session: SessionDep
) -> Profile:
    return await save_profile(session, user, payload)


@router.post("/resume/analyze")
async def analyze_resume_upload(
    file: UploadFile,
    _: CurrentUserDep,
    settings: SettingsDep,
    llm: LLMDep,
) -> ResumeAnalysis:
    upload = await read_upload(file, settings.max_resume_bytes)
    return await analyze_resume(llm, upload, settings.max_resume_bytes)


@router.post("/onboarding", response_model=ProfileOut)
async def finish_onboarding(
    user: CurrentUserDep,
    session: SessionDep,
    resources: ResumeResourcesDep,
    profile: Annotated[str, Form()],
    file: Annotated[UploadFile | None, File()] = None,
) -> Profile:
    try:
        payload = ProfileIn.model_validate(json.loads(profile))
    except (json.JSONDecodeError, ValidationError) as error:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Some of the profile information is not valid",
        ) from error
    upload = (
        await read_upload(file, resources.settings_max_bytes)
        if file is not None
        else None
    )
    return await complete_onboarding(
        session,
        resources,
        user,
        payload,
        upload,
    )


@router.post("/resume", response_model=ProfileOut)
async def upload_resume(
    file: UploadFile,
    user: CurrentUserDep,
    session: SessionDep,
    settings: SettingsDep,
    storage: ResumeStorageDep,
) -> Profile:
    return await attach_resume(
        session,
        storage,
        user,
        await read_upload(file, settings.max_resume_bytes),
        settings.max_resume_bytes,
    )

from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Profile, User
from app.schemas.profile import ProfileIn
from app.services.resume import ResumeUpload, validate_resume
from app.services.resume_storage import ResumeStorage


@dataclass(frozen=True, slots=True)
class ResumeResources:
    settings_max_bytes: int
    storage: ResumeStorage


class ProfileRequiredError(Exception):
    pass


async def get_profile(session: AsyncSession, user_id: UUID) -> Profile | None:
    result = await session.execute(select(Profile).where(Profile.user_id == user_id))
    return result.scalar_one_or_none()


async def save_profile(session: AsyncSession, user: User, data: ProfileIn) -> Profile:
    values = data.model_dump(mode="json")
    profile = await get_profile(session, user.id)
    if profile is None:
        profile = Profile(user_id=user.id, **values)
        session.add(profile)
    else:
        for field, value in values.items():
            setattr(profile, field, value)
    user.onboarding_completed = True
    session.add(user)
    await session.commit()
    return profile


async def complete_onboarding(
    session: AsyncSession,
    resources: ResumeResources,
    user: User,
    data: ProfileIn,
    upload: ResumeUpload | None,
) -> Profile:
    stored_key: str | None = None
    previous_key: str | None = None
    try:
        values = data.model_dump(mode="json")
        profile = await get_profile(session, user.id)
        if profile is None:
            profile = Profile(user_id=user.id, **values)
            session.add(profile)
        else:
            for field, value in values.items():
                setattr(profile, field, value)

        if upload is not None:
            extension = validate_resume(
                upload.filename, upload.data, resources.settings_max_bytes
            )
            previous_key = profile.resume_storage_key
            stored_key = await resources.storage.save(user.id, extension, upload.data)
            profile.resume_storage_key = stored_key
            profile.resume_file_name = Path(upload.filename).name[:255]

        user.onboarding_completed = True
        session.add(user)
        await session.commit()
    except Exception:
        await session.rollback()
        if stored_key is not None:
            await resources.storage.delete(stored_key)
        raise

    if previous_key is not None:
        await resources.storage.delete(previous_key)
    return profile


async def attach_resume(
    session: AsyncSession,
    storage: ResumeStorage,
    user: User,
    upload: ResumeUpload,
    max_bytes: int,
) -> Profile:
    profile = await get_profile(session, user.id)
    if profile is None:
        raise ProfileRequiredError
    extension = validate_resume(upload.filename, upload.data, max_bytes)
    previous_key = profile.resume_storage_key
    profile.resume_storage_key = await storage.save(user.id, extension, upload.data)
    profile.resume_file_name = Path(upload.filename).name[:255]
    await session.commit()
    if previous_key:
        await storage.delete(previous_key)
    return profile

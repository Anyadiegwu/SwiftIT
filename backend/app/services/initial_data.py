from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password
from app.models import User
from app.services.auth import get_user_by_email, normalize_email


class InitialAdminConflictError(Exception):
    pass


async def ensure_initial_admin(
    session: AsyncSession, email: str, password: str
) -> tuple[User, bool]:
    normalized_email = normalize_email(email)
    existing_user = await get_user_by_email(session, normalized_email)
    if existing_user is not None:
        if not existing_user.is_admin:
            raise InitialAdminConflictError
        return existing_user, False

    admin = User(
        email=normalized_email,
        password_hash=hash_password(password),
        is_admin=True,
    )
    session.add(admin)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        existing_user = await get_user_by_email(session, normalized_email)
        if existing_user is None:
            raise
        if not existing_user.is_admin:
            raise InitialAdminConflictError from error
        return existing_user, False
    return admin, True

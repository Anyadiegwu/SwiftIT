from datetime import timedelta
from uuid import UUID

from fastapi import Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.security import (
    InvalidTokenError,
    TokenType,
    create_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models import User

ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


class NotAuthenticatedError(Exception):
    pass


class AdminRequiredError(Exception):
    pass


def normalize_email(email: str) -> str:
    return email.strip().lower()


async def get_user_by_email(session: AsyncSession, email: str) -> User | None:
    result = await session.execute(
        select(User).where(User.email == normalize_email(email))
    )
    return result.scalar_one_or_none()


async def register_user(session: AsyncSession, email: str, password: str) -> User:
    user = User(email=normalize_email(email), password_hash=hash_password(password))
    session.add(user)
    try:
        await session.commit()
    except IntegrityError as error:
        await session.rollback()
        raise EmailAlreadyRegisteredError from error
    return user


async def authenticate_user(session: AsyncSession, email: str, password: str) -> User:
    user = await get_user_by_email(session, email)
    if user is None or not verify_password(password, user.password_hash):
        raise InvalidCredentialsError
    return user


async def get_user_from_token(
    session: AsyncSession,
    settings: Settings,
    token: str | None,
    token_type: TokenType,
) -> User:
    if not token:
        raise NotAuthenticatedError
    try:
        user_id = UUID(decode_token(token, token_type, settings))
    except (InvalidTokenError, ValueError) as error:
        raise NotAuthenticatedError from error
    user = await session.get(User, user_id)
    if user is None:
        raise NotAuthenticatedError
    return user


def set_auth_cookies(response: Response, user: User, settings: Settings) -> None:
    access_ttl = timedelta(minutes=settings.access_token_ttl_minutes)
    refresh_ttl = timedelta(days=settings.refresh_token_ttl_days)
    tokens = (
        (ACCESS_COOKIE, create_token(str(user.id), "access", access_ttl, settings)),
        (REFRESH_COOKIE, create_token(str(user.id), "refresh", refresh_ttl, settings)),
    )
    max_ages = {ACCESS_COOKIE: access_ttl, REFRESH_COOKIE: refresh_ttl}
    for name, token in tokens:
        response.set_cookie(
            name,
            token,
            max_age=int(max_ages[name].total_seconds()),
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite,
            domain=settings.cookie_domain,
            path="/",
        )


def clear_auth_cookies(response: Response, settings: Settings) -> None:
    for name in (ACCESS_COOKIE, REFRESH_COOKIE):
        response.delete_cookie(
            name,
            httponly=True,
            secure=settings.cookie_secure,
            samesite=settings.cookie_samesite,
            domain=settings.cookie_domain,
            path="/",
        )

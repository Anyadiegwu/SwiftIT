from fastapi import APIRouter, Request, Response, status

from app.api.deps import SessionDep, SettingsDep
from app.models import User
from app.schemas.auth import SignInRequest, SignUpRequest
from app.schemas.user import UserOut
from app.services.auth import (
    REFRESH_COOKIE,
    authenticate_user,
    clear_auth_cookies,
    get_user_from_token,
    register_user,
    set_auth_cookies,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/sign-up", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def sign_up(
    payload: SignUpRequest,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> User:
    user = await register_user(session, payload.email, payload.password)
    set_auth_cookies(response, user, settings)
    return user


@router.post("/sign-in", response_model=UserOut)
async def sign_in(
    payload: SignInRequest,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> User:
    user = await authenticate_user(session, payload.email, payload.password)
    set_auth_cookies(response, user, settings)
    return user


@router.post("/refresh", status_code=status.HTTP_204_NO_CONTENT)
async def refresh(
    request: Request,
    response: Response,
    session: SessionDep,
    settings: SettingsDep,
) -> None:
    user = await get_user_from_token(
        session, settings, request.cookies.get(REFRESH_COOKIE), "refresh"
    )
    set_auth_cookies(response, user, settings)


@router.post("/sign-out", status_code=status.HTTP_204_NO_CONTENT)
async def sign_out(response: Response, settings: SettingsDep) -> None:
    clear_auth_cookies(response, settings)

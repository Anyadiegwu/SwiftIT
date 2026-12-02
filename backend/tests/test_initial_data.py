import logging

import pytest
from app import initial_data
from app.api.deps import get_admin_user
from app.api.errors import ERROR_RESPONSES
from app.core.config import InitialAdminSettings
from app.core.security import verify_password
from app.models import User
from app.services.auth import AdminRequiredError, register_user
from app.services.initial_data import InitialAdminConflictError, ensure_initial_admin
from pydantic import SecretStr, ValidationError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from tests.conftest import TEST_PASSWORD

ADMIN_PASSWORD = "initial-admin-password1"


def initial_admin_settings() -> InitialAdminSettings:
    return InitialAdminSettings(
        _env_file=None,
        initial_admin_email="Admin@Example.com",
        initial_admin_password=SecretStr(ADMIN_PASSWORD),
    )


async def test_ensure_initial_admin_creates_hashed_admin(
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with session_factory() as session:
        admin, created = await ensure_initial_admin(
            session, " Admin@Example.com ", ADMIN_PASSWORD
        )

    assert created is True
    assert admin.email == "admin@example.com"
    assert admin.is_admin is True
    assert admin.onboarding_completed is False
    assert admin.password_hash != ADMIN_PASSWORD
    assert verify_password(ADMIN_PASSWORD, admin.password_hash)


async def test_ensure_initial_admin_is_idempotent_without_rotating_password(
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with session_factory() as session:
        original, created = await ensure_initial_admin(
            session, "admin@example.com", ADMIN_PASSWORD
        )
        original_hash = original.password_hash

    async with session_factory() as session:
        existing, created_again = await ensure_initial_admin(
            session, "ADMIN@example.com", "different-admin-password1"
        )

    assert created is True
    assert created_again is False
    assert existing.id == original.id
    assert existing.password_hash == original_hash
    assert verify_password(ADMIN_PASSWORD, existing.password_hash)
    assert not verify_password("different-admin-password1", existing.password_hash)


async def test_ensure_initial_admin_refuses_to_elevate_existing_user(
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with session_factory() as session:
        user = await register_user(session, "admin@example.com", TEST_PASSWORD)
        assert user.is_admin is False

        with pytest.raises(InitialAdminConflictError):
            await ensure_initial_admin(session, "ADMIN@example.com", ADMIN_PASSWORD)


async def test_initialize_uses_configured_admin_credentials(
    monkeypatch: pytest.MonkeyPatch,
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    monkeypatch.setattr(initial_data, "get_session_factory", lambda: session_factory)

    email, created = await initial_data.initialize(initial_admin_settings())

    assert email == "admin@example.com"
    assert created is True


async def test_initialize_reports_existing_non_admin(
    monkeypatch: pytest.MonkeyPatch,
    session_factory: async_sessionmaker[AsyncSession],
) -> None:
    async with session_factory() as session:
        await register_user(session, "admin@example.com", TEST_PASSWORD)
    monkeypatch.setattr(initial_data, "get_session_factory", lambda: session_factory)

    with pytest.raises(RuntimeError, match="A non-admin user already exists"):
        await initial_data.initialize(initial_admin_settings())


async def test_main_logs_result_and_disposes_engine(
    monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    disposed = False

    class Engine:
        async def dispose(self) -> None:
            nonlocal disposed
            disposed = True

    async def fake_initialize() -> tuple[str, bool]:
        return "admin@example.com", True

    monkeypatch.setattr(initial_data, "initialize", fake_initialize)
    monkeypatch.setattr(initial_data, "get_engine", Engine)

    with caplog.at_level(logging.INFO, logger=initial_data.__name__):
        await initial_data.main()

    assert "Created initial admin: admin@example.com" in caplog.text
    assert disposed is True


def test_initial_admin_settings_validate_credentials() -> None:
    settings = initial_admin_settings()

    assert str(settings.initial_admin_email) == "Admin@example.com"
    assert settings.initial_admin_password.get_secret_value() == ADMIN_PASSWORD

    with pytest.raises(ValidationError):
        InitialAdminSettings(
            _env_file=None,
            initial_admin_email="not-an-email",
            initial_admin_password=SecretStr(ADMIN_PASSWORD),
        )
    with pytest.raises(ValidationError):
        InitialAdminSettings(
            _env_file=None,
            initial_admin_email="admin@example.com",
            initial_admin_password=SecretStr("too-short"),
        )


async def test_admin_dependency_requires_an_admin() -> None:
    ordinary_user = User(email="user@example.com", password_hash="hash", is_admin=False)
    admin = User(email="admin@example.com", password_hash="hash", is_admin=True)

    with pytest.raises(AdminRequiredError):
        await get_admin_user(ordinary_user)
    assert await get_admin_user(admin) is admin
    assert ERROR_RESPONSES[AdminRequiredError] == (
        403,
        "Administrator access required",
    )

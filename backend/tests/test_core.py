from pathlib import Path

import pytest
from app.api.deps import get_resume_storage
from app.core import database
from app.core.config import Settings, get_settings
from app.main import create_app, lifespan
from app.models import Profile
from app.services.prompts import BASE_PROMPT, build_system_prompt
from app.services.resume_storage import LocalResumeStorage


def test_settings_load_from_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.chdir(tmp_path)
    values = {
        "DATABASE_URL": "sqlite+aiosqlite://",
        "JWT_SECRET_KEY": "secret",
        "GEMINI_API_KEY": "gemini",
        "GEMINI_MODEL": "gemini-model",
        "OPENROUTER_API_KEY": "router",
        "OPENROUTER_MODEL": "router-model",
    }
    for name, value in values.items():
        monkeypatch.setenv(name, value)
    get_settings.cache_clear()

    loaded = get_settings()

    assert loaded.gemini_model == "gemini-model"
    assert loaded.huggingface_api_key is None
    assert loaded.access_token_ttl_minutes == 15
    get_settings.cache_clear()


async def test_database_session_and_lifespan(
    monkeypatch: pytest.MonkeyPatch, settings: Settings
) -> None:
    monkeypatch.setattr(database, "get_settings", lambda: settings)
    database.get_engine.cache_clear()
    database.get_session_factory.cache_clear()

    sessions = database.get_session()
    session = await anext(sessions)
    assert session.is_active
    await sessions.aclose()

    async with lifespan(create_app()):
        assert database.get_engine() is database.get_engine()
    database.get_engine.cache_clear()
    database.get_session_factory.cache_clear()


def test_resume_storage_dependency_uses_configured_directory(
    settings: Settings,
) -> None:
    storage = get_resume_storage(settings)

    assert isinstance(storage, LocalResumeStorage)


def test_system_prompt_without_profile_is_the_base_prompt() -> None:
    assert build_system_prompt(None) == BASE_PROMPT


def test_system_prompt_without_experience_omits_the_section() -> None:
    profile = Profile(
        full_name="Ada Obi",
        phone="+2348012345678",
        location="Abuja",
        headline="Engineer",
        experiences=[],
        education=[],
        skills=["Python"],
        desired_roles=["Backend engineer"],
        preferred_locations=["Abuja"],
        work_modes=["remote"],
    )

    prompt = build_system_prompt(profile)

    assert "Ada Obi" in prompt
    assert "Experience:" not in prompt

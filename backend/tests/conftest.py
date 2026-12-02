from collections.abc import AsyncIterator, Sequence
from pathlib import Path

import pytest
from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.main import create_app
from app.models import Base
from app.services.llm.base import LLMMessage, LLMUnavailableError
from app.services.llm.factory import get_llm
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel, SecretStr
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.pool import StaticPool

TEST_PASSWORD = "correct-password1"


class FakeLLM:
    def __init__(self) -> None:
        self.reply = "Start with the roles that match your strongest skills."
        self.structured: dict[str, object] = {
            "fullName": "Ada Obi",
            "phone": "+2348012345678",
            "location": "Abuja, Nigeria",
            "headline": "Backend engineer",
            "linkedinUrl": "",
            "portfolioUrl": "",
            "experiences": [],
            "education": [],
            "skills": ["Python", "FastAPI"],
        }
        self.fail = False
        self.calls: list[tuple[str, list[LLMMessage]]] = []

    async def generate(self, system_prompt: str, messages: Sequence[LLMMessage]) -> str:
        if self.fail:
            message = "all providers failed"
            raise LLMUnavailableError(message)
        self.calls.append((system_prompt, list(messages)))
        return self.reply

    async def generate_structured[Result: BaseModel](
        self,
        system_prompt: str,
        content: str,
        response_model: type[Result],
    ) -> Result:
        if self.fail:
            message = "all providers failed"
            raise LLMUnavailableError(message)
        self.calls.append((system_prompt, [LLMMessage("user", content)]))
        return response_model.model_validate(self.structured)


@pytest.fixture
def settings(tmp_path: Path) -> Settings:
    return Settings(
        _env_file=None,
        environment="test",
        database_url="sqlite+aiosqlite://",
        jwt_secret_key=SecretStr("test-secret-key-with-more-than-thirty-two-bytes"),
        gemini_api_key=SecretStr("gemini-key"),
        gemini_model="gemini-test-model",
        openrouter_api_key=SecretStr("openrouter-key"),
        openrouter_model="openrouter-test-model",
        resume_upload_dir=tmp_path / "resumes",
        max_resume_bytes=100 * 1024,
    )


@pytest.fixture
async def engine() -> AsyncIterator[AsyncEngine]:
    test_engine = create_async_engine(
        "sqlite+aiosqlite://",
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )
    async with test_engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    yield test_engine
    await test_engine.dispose()


@pytest.fixture
def session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False)


@pytest.fixture
def llm() -> FakeLLM:
    return FakeLLM()


@pytest.fixture
async def client(
    settings: Settings,
    session_factory: async_sessionmaker[AsyncSession],
    llm: FakeLLM,
) -> AsyncIterator[AsyncClient]:
    application = create_app()

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            yield session

    application.dependency_overrides[get_session] = override_session
    application.dependency_overrides[get_settings] = lambda: settings
    application.dependency_overrides[get_llm] = lambda: llm
    transport = ASGITransport(app=application)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


@pytest.fixture
async def second_client(
    settings: Settings,
    session_factory: async_sessionmaker[AsyncSession],
    llm: FakeLLM,
) -> AsyncIterator[AsyncClient]:
    application = create_app()

    async def override_session() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            yield session

    application.dependency_overrides[get_session] = override_session
    application.dependency_overrides[get_settings] = lambda: settings
    application.dependency_overrides[get_llm] = lambda: llm
    transport = ASGITransport(app=application)
    async with AsyncClient(transport=transport, base_url="http://test") as test_client:
        yield test_client


async def register(
    client: AsyncClient, email: str = "ada@example.com"
) -> dict[str, object]:
    response = await client.post(
        "/api/v1/auth/sign-up", json={"email": email, "password": TEST_PASSWORD}
    )
    assert response.status_code == 201
    body: dict[str, object] = response.json()
    return body


def profile_payload() -> dict[str, object]:
    return {
        "fullName": "Ada Obi",
        "phone": "+2348012345678",
        "location": "Abuja, Nigeria",
        "headline": "Backend engineer",
        "linkedinUrl": "",
        "portfolioUrl": "https://ada.dev",
        "experiences": [
            {
                "company": "Acme Labs",
                "title": "Software engineer",
                "startDate": "2023-01",
                "endDate": "",
                "isCurrent": True,
                "description": "Built APIs",
            },
            {
                "company": "Beta Works",
                "title": "Intern",
                "startDate": "2022-01",
                "endDate": "2022-12",
                "isCurrent": False,
                "description": "",
            },
        ],
        "education": [
            {
                "institution": "Ahmadu Bello University",
                "degree": "B.Eng.",
                "fieldOfStudy": "Computer engineering",
                "startYear": "2021",
                "endYear": "2026",
            }
        ],
        "skills": ["Python", "python", " FastAPI "],
        "desiredRoles": ["Backend engineer"],
        "preferredLocations": ["Abuja"],
        "workModes": ["remote", "hybrid"],
    }

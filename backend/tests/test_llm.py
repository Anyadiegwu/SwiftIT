from collections.abc import Callable, Sequence
from types import SimpleNamespace
from typing import TYPE_CHECKING, Any, cast

import httpx
import pytest
from app.core.config import Settings
from app.schemas.profile import ResumeAnalysis
from app.services.llm import factory
from app.services.llm.base import LLMMessage, LLMProviderError, LLMUnavailableError
from app.services.llm.fallback import FallbackLLM
from app.services.llm.gemini import GeminiProvider
from app.services.llm.openrouter import OpenRouterProvider
from pydantic import BaseModel

if TYPE_CHECKING:
    from google import genai
from google.genai import errors, types

HISTORY = [LLMMessage("user", "Hi"), LLMMessage("assistant", "Hello")]


class StubProvider:
    def __init__(self, name: str, result: str | None) -> None:
        self.name = name
        self.result = result
        self.calls = 0
        self.last_prompt = ""
        self.last_messages: list[LLMMessage] = []

    async def generate(self, system_prompt: str, messages: Sequence[LLMMessage]) -> str:
        self.calls += 1
        self.last_prompt = system_prompt
        self.last_messages = list(messages)
        if self.result is None:
            message = "boom"
            raise LLMProviderError(message)
        return self.result

    async def generate_structured[Result: BaseModel](
        self,
        system_prompt: str,
        content: str,
        response_model: type[Result],
    ) -> Result:
        self.calls += 1
        self.last_prompt = system_prompt
        self.last_messages = [LLMMessage("user", content)]
        if self.result is None:
            message = "boom"
            raise LLMProviderError(message)
        return response_model.model_validate_json(self.result)


async def test_fallback_uses_the_first_healthy_provider() -> None:
    first = StubProvider("first", "from first")
    second = StubProvider("second", "from second")

    result = await FallbackLLM([first, second]).generate("system", HISTORY)

    assert result == "from first"
    assert second.calls == 0


async def test_fallback_moves_on_after_a_failure() -> None:
    first = StubProvider("first", None)
    second = StubProvider("second", "from second")

    result = await FallbackLLM([first, second]).generate("system", HISTORY)

    assert result == "from second"
    assert first.calls == 1


async def test_fallback_structured_generation_uses_next_provider() -> None:
    first = StubProvider("first", None)
    second = StubProvider("second", '{"fullName":"Ada Obi","skills":["Python"]}')

    result = await FallbackLLM([first, second]).generate_structured(
        "extract facts", "CV text", ResumeAnalysis
    )

    assert result.full_name == "Ada Obi"
    assert second.calls == 1


async def test_fallback_raises_when_every_provider_fails() -> None:
    providers = [StubProvider("first", None), StubProvider("second", None)]

    with pytest.raises(LLMUnavailableError):
        await FallbackLLM(providers).generate("system", HISTORY)


def build_openrouter(
    handler: Callable[[httpx.Request], httpx.Response],
) -> OpenRouterProvider:
    return OpenRouterProvider(
        "router-key", "router-model", 5.0, transport=httpx.MockTransport(handler)
    )


async def test_openrouter_sends_expected_request() -> None:
    captured: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["auth"] = request.headers["authorization"]
        captured["json"] = request.read()
        return httpx.Response(
            200, json={"choices": [{"message": {"content": "Hi there"}}]}
        )

    result = await build_openrouter(handler).generate("be helpful", HISTORY)

    assert result == "Hi there"
    assert captured["auth"] == "Bearer router-key"
    assert b'"role":"system"' in captured["json"].replace(b" ", b"")
    assert b"router-model" in captured["json"]


async def test_openrouter_sends_structured_schema() -> None:
    captured: dict[str, bytes] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["json"] = request.read()
        return httpx.Response(
            200,
            json={
                "choices": [
                    {"message": {"content": '{"fullName":"Ada","skills":["Python"]}'}}
                ]
            },
        )

    result = await build_openrouter(handler).generate_structured(
        "extract", "CV", ResumeAnalysis
    )

    assert result.full_name == "Ada"
    assert b'"type":"json_schema"' in captured["json"].replace(b" ", b"")
    assert b'"desiredRoles"' not in captured["json"]


@pytest.mark.parametrize(
    "response",
    [
        httpx.Response(500, json={"error": "down"}),
        httpx.Response(200, content=b"not json"),
        httpx.Response(200, json={"choices": []}),
        httpx.Response(200, json=["unexpected"]),
        httpx.Response(200, json={"choices": [{"message": {"content": "  "}}]}),
    ],
)
async def test_openrouter_raises_on_bad_responses(response: httpx.Response) -> None:
    provider = build_openrouter(lambda _: response)

    with pytest.raises(LLMProviderError):
        await provider.generate("system", HISTORY)


class StubModels:
    def __init__(self, outcome: object) -> None:
        self.outcome = outcome
        self.model = ""
        self.contents: list[types.Content] = []
        self.config = types.GenerateContentConfig()

    async def generate_content(
        self,
        *,
        model: str,
        contents: list[types.Content],
        config: types.GenerateContentConfig,
    ) -> object:
        self.model = model
        self.contents = contents
        self.config = config
        if isinstance(self.outcome, Exception):
            raise self.outcome
        return self.outcome


def build_gemini(outcome: object) -> tuple[GeminiProvider, StubModels]:
    models = StubModels(outcome)
    client = SimpleNamespace(aio=SimpleNamespace(models=models))
    return GeminiProvider(cast("genai.Client", client), "gemini-model"), models


async def test_gemini_maps_roles_and_returns_text() -> None:
    provider, models = build_gemini(SimpleNamespace(text="Hello from Gemini"))

    result = await provider.generate("be helpful", HISTORY)

    assert result == "Hello from Gemini"
    assert models.model == "gemini-model"
    assert [content.role for content in models.contents] == ["user", "model"]
    assert models.config.system_instruction == "be helpful"


async def test_gemini_generates_structured_data() -> None:
    provider, models = build_gemini(
        SimpleNamespace(text='{"fullName":"Ada","skills":["Python"]}')
    )

    result = await provider.generate_structured("extract", "CV", ResumeAnalysis)

    assert result.full_name == "Ada"
    assert models.config.response_mime_type == "application/json"
    assert models.config.response_json_schema is not None


async def test_gemini_wraps_api_errors() -> None:
    provider, _ = build_gemini(errors.APIError(500, {"error": {"message": "down"}}))

    with pytest.raises(LLMProviderError):
        await provider.generate("system", HISTORY)


async def test_gemini_wraps_transport_errors() -> None:
    provider, _ = build_gemini(ConnectionError("no route to host"))

    with pytest.raises(LLMProviderError):
        await provider.generate("system", HISTORY)


async def test_gemini_rejects_empty_text() -> None:
    provider, _ = build_gemini(SimpleNamespace(text=""))

    with pytest.raises(LLMProviderError):
        await provider.generate("system", HISTORY)


def test_factory_builds_gemini_then_openrouter(
    monkeypatch: pytest.MonkeyPatch, settings: Settings
) -> None:
    monkeypatch.setattr(factory, "get_settings", lambda: settings)
    factory.get_llm.cache_clear()

    llm = factory.get_llm()

    assert [provider.name for provider in llm.providers] == [
        "gemini",
        "openrouter",
    ]
    factory.get_llm.cache_clear()

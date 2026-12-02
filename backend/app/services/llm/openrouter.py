from collections.abc import Sequence
from typing import Any

import httpx
from pydantic import ValidationError

from app.services.llm.base import (
    LLMMessage,
    LLMProviderError,
    StructuredResult,
)

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


class OpenRouterProvider:
    name = "openrouter"

    def __init__(
        self,
        api_key: str,
        model: str,
        timeout_seconds: float,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._api_key = api_key
        self._model = model
        self._timeout_seconds = timeout_seconds
        self._transport = transport

    async def generate(self, system_prompt: str, messages: Sequence[LLMMessage]) -> str:
        payload: dict[str, Any] = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system_prompt},
                *({"role": item.role, "content": item.content} for item in messages),
            ],
        }
        try:
            async with httpx.AsyncClient(
                timeout=self._timeout_seconds, transport=self._transport
            ) as client:
                response = await client.post(
                    OPENROUTER_URL,
                    json=payload,
                    headers={"Authorization": f"Bearer {self._api_key}"},
                )
                response.raise_for_status()
                body = response.json()
        except (httpx.HTTPError, ValueError) as error:
            message = "OpenRouter request failed"
            raise LLMProviderError(message) from error
        return self._extract_text(body)

    async def generate_structured(
        self,
        system_prompt: str,
        content: str,
        response_model: type[StructuredResult],
    ) -> StructuredResult:
        payload: dict[str, Any] = {
            "model": self._model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": content},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": response_model.__name__,
                    "strict": True,
                    "schema": response_model.model_json_schema(by_alias=True),
                },
            },
        }
        try:
            async with httpx.AsyncClient(
                timeout=self._timeout_seconds, transport=self._transport
            ) as client:
                response = await client.post(
                    OPENROUTER_URL,
                    json=payload,
                    headers={"Authorization": f"Bearer {self._api_key}"},
                )
                response.raise_for_status()
                body = response.json()
            return response_model.model_validate_json(self._extract_text(body))
        except LLMProviderError:
            raise
        except (httpx.HTTPError, ValidationError, ValueError, TypeError) as error:
            message = "OpenRouter structured request failed"
            raise LLMProviderError(message) from error

    @staticmethod
    def _extract_text(body: dict[str, Any]) -> str:
        try:
            text = body["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as error:
            message = "OpenRouter returned an unexpected response"
            raise LLMProviderError(message) from error
        if not isinstance(text, str) or not text.strip():
            message = "OpenRouter returned an empty response"
            raise LLMProviderError(message)
        return text

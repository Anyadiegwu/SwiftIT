from collections.abc import Sequence
from typing import Any

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.services.llm.base import (
    LLMMessage,
    LLMProviderError,
    StructuredResult,
)


def _gemini_response_schema(response_model: type[StructuredResult]) -> dict[str, Any]:
    schema = response_model.model_json_schema(by_alias=True)
    constrained_keywords = {
        "maxLength",
        "minLength",
        "maxItems",
        "minItems",
        "pattern",
    }

    def simplify(value: Any) -> Any:
        if isinstance(value, dict):
            return {
                key: simplify(item)
                for key, item in value.items()
                if key not in constrained_keywords
            }
        if isinstance(value, list):
            return [simplify(item) for item in value]
        return value

    return simplify(schema)


class GeminiProvider:
    name = "gemini"

    def __init__(self, client: genai.Client, model: str) -> None:
        self._client = client
        self._model = model

    @classmethod
    def from_api_key(cls, api_key: str, model: str) -> "GeminiProvider":
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta"),
        )
        return cls(client, model)

    async def generate(self, system_prompt: str, messages: Sequence[LLMMessage]) -> str:
        contents: list[Any] = [
            types.Content(
                role="model" if message.role == "assistant" else "user",
                parts=[types.Part.from_text(text=message.content)],
            )
            for message in messages
        ]
        try:
            response = await self._client.aio.models.generate_content(
                model=self._model,
                contents=contents,
                config=types.GenerateContentConfig(system_instruction=system_prompt),
            )
        except Exception as error:
            message = "Gemini request failed"
            raise LLMProviderError(message) from error
        if not response.text:
            message = "Gemini returned an empty response"
            raise LLMProviderError(message)
        return response.text

    async def generate_structured(
        self,
        system_prompt: str,
        content: str,
        response_model: type[StructuredResult],
    ) -> StructuredResult:
        try:
            response = await self._client.aio.models.generate_content(
                model=self._model,
                contents=[types.Part.from_text(text=content)],
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    response_json_schema=_gemini_response_schema(response_model),
                ),
            )
            if not response.text:
                message = "Gemini returned an empty structured response"
                raise LLMProviderError(message)
            return response_model.model_validate_json(response.text)
        except LLMProviderError:
            raise
        except (ValidationError, ValueError, TypeError) as error:
            message = "Gemini returned invalid structured data"
            raise LLMProviderError(message) from error
        except Exception as error:
            message = "Gemini structured request failed"
            raise LLMProviderError(message) from error

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, Protocol, TypeVar

from pydantic import BaseModel

StructuredResult = TypeVar("StructuredResult", bound=BaseModel)


class LLMProviderError(Exception):
    pass


class LLMUnavailableError(Exception):
    pass


@dataclass(frozen=True, slots=True)
class LLMMessage:
    role: Literal["user", "assistant"]
    content: str


class LLMProvider(Protocol):
    name: str

    async def generate(
        self, system_prompt: str, messages: Sequence[LLMMessage]
    ) -> str: ...

    async def generate_structured(
        self,
        system_prompt: str,
        content: str,
        response_model: type[StructuredResult],
    ) -> StructuredResult: ...


class LLMClient(Protocol):
    async def generate(
        self, system_prompt: str, messages: Sequence[LLMMessage]
    ) -> str: ...

    async def generate_structured(
        self,
        system_prompt: str,
        content: str,
        response_model: type[StructuredResult],
    ) -> StructuredResult: ...

import logging
from collections.abc import Sequence

from app.services.llm.base import (
    LLMMessage,
    LLMProvider,
    LLMProviderError,
    LLMUnavailableError,
    StructuredResult,
)

logger = logging.getLogger(__name__)


class FallbackLLM:
    def __init__(self, providers: Sequence[LLMProvider]) -> None:
        self.providers = providers

    async def generate(self, system_prompt: str, messages: Sequence[LLMMessage]) -> str:
        for provider in self.providers:
            try:
                return await provider.generate(system_prompt, messages)
            except LLMProviderError:
                logger.warning("LLM provider %s failed", provider.name, exc_info=True)
        message = "All language model providers failed"
        raise LLMUnavailableError(message)

    async def generate_structured(
        self,
        system_prompt: str,
        content: str,
        response_model: type[StructuredResult],
    ) -> StructuredResult:
        for provider in self.providers:
            try:
                return await provider.generate_structured(
                    system_prompt, content, response_model
                )
            except LLMProviderError:
                logger.warning(
                    "LLM provider %s failed structured generation",
                    provider.name,
                    exc_info=True,
                )
        message = "All language model providers failed"
        raise LLMUnavailableError(message)

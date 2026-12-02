from functools import lru_cache

from app.core.config import get_settings
from app.services.llm.fallback import FallbackLLM
from app.services.llm.gemini import GeminiProvider
from app.services.llm.openrouter import OpenRouterProvider


@lru_cache
def get_llm() -> FallbackLLM:
    settings = get_settings()
    return FallbackLLM(
        [
            GeminiProvider.from_api_key(
                settings.gemini_api_key.get_secret_value(), settings.gemini_model
            ),
            OpenRouterProvider(
                settings.openrouter_api_key.get_secret_value(),
                settings.openrouter_model,
                settings.llm_timeout_seconds,
            ),
        ]
    )

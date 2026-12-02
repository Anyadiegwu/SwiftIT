from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import EmailStr, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "SwiftIT API"
    environment: Literal["local", "test", "production"] = "local"
    database_url: str
    jwt_secret_key: SecretStr
    jwt_algorithm: str = "HS256"
    access_token_ttl_minutes: int = 15
    refresh_token_ttl_days: int = 7
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    cookie_domain: str | None = None
    gemini_api_key: SecretStr
    gemini_model: str
    openrouter_api_key: SecretStr
    openrouter_model: str
    huggingface_api_key: SecretStr | None = None
    llm_timeout_seconds: float = 30.0
    resume_upload_dir: Path = Path("var/resumes")
    max_resume_bytes: int = 5 * 1024 * 1024


class InitialAdminSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    initial_admin_email: EmailStr
    initial_admin_password: SecretStr = Field(min_length=12, max_length=128)


@lru_cache
def get_settings() -> Settings:
    return Settings()


from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central application configuration."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
        validate_default=True,
    )

    app_name: str = "Gold Bot AI"
    app_version: str = "0.1.0"

    environment: Literal[
        "development",
        "testing",
        "production",
    ] = "development"

    debug: bool = False

    api_prefix: str = "/api/v1"

    database_url: SecretStr = Field(
        default=SecretStr("sqlite:///./gold_bot.db")
    )

    market_data_api_key: SecretStr | None = None

    gemini_api_key: SecretStr | None = None

    gemini_model: str = "gemini-2.5-flash"

    request_timeout_seconds: float = Field(
        default=15.0,
        gt=0,
        le=120,
    )

    max_analysis_history: int = Field(
        default=1000,
        ge=1,
        le=100000,
    )

    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached application settings."""
    return Settings()


settings = get_settings()

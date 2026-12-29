from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "MY NOTEBOOK"
    APP_TAGLINE: str = "Your Personal Knowledge Space"

    DATABASE_URL: str = (
        "mysql+pymysql://notebook_user:notebook_dev_password@127.0.0.1:3307/my_notebook"
    )

    JWT_SECRET_KEY: str = "change-me-in-env-secret-key"
    JWT_REFRESH_SECRET_KEY: str = "change-me-in-env-refresh-secret-key"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    REMEMBER_ME_REFRESH_DAYS: int = 30
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES: int = 30

    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    FRONTEND_ORIGIN: str = "http://localhost:5174"
    ALLOWED_ORIGINS: str = "http://localhost:5174,http://127.0.0.1:5174"

    STORAGE_BACKEND: str = "local"
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 25
    STORAGE_LIMIT_GB: int = 5

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    @property
    def upload_root(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        if not p.is_absolute():
            p = BASE_DIR / p
        p.mkdir(parents=True, exist_ok=True)
        return p.resolve()

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    @property
    def storage_limit_bytes(self) -> int:
        return self.STORAGE_LIMIT_GB * 1024 * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

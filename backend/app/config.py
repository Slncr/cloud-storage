from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://cloudstorage:cloudstorage_secret@localhost:5432/cloudstorage"
    secret_key: str = "dev_secret_change_in_production"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    max_upload_size_mb: int = 50
    allowed_extensions: str = "pdf,doc,docx,xls,xlsx,txt,rtf,odt,ods,png,jpg,jpeg"
    cors_origins: str = "http://localhost:5173"
    superadmin_username: str = "admin"
    superadmin_password: str = "Admin123!"
    upload_dir: str = "/app/uploads"
    preview_cache_dir: str = "/app/preview_cache"
    preview_convert_timeout: int = 120
    online_timeout_minutes: int = 5

    @property
    def allowed_extensions_set(self) -> set[str]:
        return {ext.strip().lower() for ext in self.allowed_extensions.split(",") if ext.strip()}

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

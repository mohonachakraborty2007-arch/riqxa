from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    gemini_api_key: str = ""
    gemini_model: str = ""
    gemini_fallback_model: str = ""  # optional: tried once when the main model is overloaded
    supabase_url: str = ""
    supabase_service_key: str = ""
    admin_emails: str = ""
    allowed_origins: str = "http://localhost:3000"
    session_secret: str = ""

    @property
    def admin_emails_list(self) -> list[str]:
        return [e.strip().lower() for e in self.admin_emails.split(",") if e.strip()]

    @property
    def origins_list(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",") if o.strip()]


settings = Settings()

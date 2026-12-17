from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "CampusFix"
    environment: str = "development"

    database_url: str = "sqlite:///./campusfix.db"

    jwt_secret: str = "dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expires_minutes: int = 720

    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # Optional cloud services (AWS Learner Lab)
    s3_bucket: str = ""  # when set, uploaded images go to S3 (presigned URL returned)
    aws_region: str = "us-east-1"
    email_provider: str = ""  # "ses" to send via Amazon SES; anything else = mailto draft

    seed_on_startup: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if raw == "*":
            return ["*"]
        return [o.strip() for o in raw.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()

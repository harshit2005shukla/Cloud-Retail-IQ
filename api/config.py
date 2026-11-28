"""
Configuration settings for FastAPI Cloud Run Microservice.
Loads environment variables with fallback defaults.
"""
import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(case_sensitive=True, extra="ignore")

    PROJECT_NAME: str = "CloudRetail IQ Analytics API"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")
    API_V1_STR: str = "/api/v1"
    
    # JWT Configuration
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "cloudretail_super_secret_jwt_key_2024_secure")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # GCP Configuration
    GCP_PROJECT_ID: str = os.getenv("GCP_PROJECT_ID", "cloudretail-production")
    BIGQUERY_DATASET: str = os.getenv("BIGQUERY_DATASET", "cloudretail_dw")
    GCS_BUCKET: str = os.getenv("GCS_BUCKET_NAME", "cloudretail-raw-landing")
    
    # Database URL for app DB
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/app_db")
    
    # CORS
    CORS_ORIGINS: list = ["*"]

settings = Settings()

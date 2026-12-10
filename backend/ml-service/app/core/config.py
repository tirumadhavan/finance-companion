import os
from pydantic import BaseModel

class Settings(BaseModel):
    service_name: str = "Finance Companion ML Service"
    version: str = "0.1.0"
    environment: str = os.getenv("ENVIRONMENT", "development")
    internal_token: str = os.getenv("ML_INTERNAL_SECRET", "fc-ml-dev-secret-key-2026")
    host: str = os.getenv("ML_HOST", "127.0.0.1")
    port: int = int(os.getenv("ML_PORT", "8000"))

settings = Settings()


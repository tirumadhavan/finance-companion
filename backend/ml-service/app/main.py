from secrets import compare_digest
from app.intelligence import ForecastRequest, infer
from fastapi import FastAPI, Depends, HTTPException, Header, status
from app.core.config import settings

app = FastAPI(
    title=settings.service_name,
    version=settings.version,
    description="Internal Machine Learning & Financial Intelligence Engine for Finance Companion."
)

async def verify_internal_secret(x_internal_secret: str = Header(None)):
    """
    Ensure the ML service can ONLY be invoked internally by the Express Node.js backend.
    Public calls or calls without the pre-shared secret are rejected.
    """
    if not settings.internal_token or not x_internal_secret or not compare_digest(x_internal_secret.encode(), settings.internal_token.encode()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized: Invalid internal service credentials."
        )
    return True


@app.post("/api/v1/inference", dependencies=[Depends(verify_internal_secret)])
def inference(request: ForecastRequest):
    return infer(request)

@app.get("/health", tags=["System"])
def health_check():
    """
    Publicly safe internal health check.
    """
    return {
        "status": "healthy",
        "service": settings.service_name,
        "version": settings.version,
        "environment": settings.environment
    }

@app.get("/api/v1/status", tags=["System"])
def protected_status(authorized: bool = Depends(verify_internal_secret)):
    """
    Verifies service-to-service internal authentication pipe.
    """
    return {
        "status": "active",
        "pipeline_ready": True,
        "models_loaded": {
            "anomaly_detector": False,
            "expense_forecaster": False,  # Statistical baseline available via /api/v1/inference
            "goal_simulator": False
        }
    }

"""
Pytest Suite for FastAPI Scaffolding
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)

def test_health_check():
    """Publicly accessible health endpoint."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == settings.service_name

def test_protected_status_unauthorized():
    """Protected endpoint must reject calls without internal secret."""
    response = client.get("/api/v1/status")
    assert response.status_code == 401
    assert "Unauthorized" in response.json()["detail"]

def test_protected_status_authorized():
    """Protected endpoint succeeds with pre-shared internal secret."""
    headers = {"X-Internal-Secret": settings.internal_token}
    response = client.get("/api/v1/status", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "active"
    assert data["pipeline_ready"] is True


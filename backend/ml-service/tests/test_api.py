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

def test_protected_status_authorized(monkeypatch):
    """Protected endpoint succeeds with pre-shared internal secret."""
    monkeypatch.setattr(settings, "internal_token", "test-only-token")
    headers = {"X-Internal-Secret": settings.internal_token}
    response = client.get("/api/v1/status", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "active"
    assert data["pipeline_ready"] is True


def test_forecast_authorization_and_incomplete_history(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-only-token")
    payload = {"as_of": "2026-05-15", "transactions": []}
    assert client.post("/api/v1/inference", json=payload).status_code == 401
    response = client.post("/api/v1/inference", headers={"X-Internal-Secret": "test-only-token"}, json=payload)
    assert response.status_code == 200
    assert response.json()["forecast"] is None
    assert response.json()["reason"]


def test_forecast_respects_cutoff_and_explains_alerts(monkeypatch):
    monkeypatch.setattr(settings, "internal_token", "test-only-token")
    transactions = [
        {"date": f"2026-{month:02d}-{day:02d}", "amount_paise": 1000,
         "type": "expense", "category": "Food", "merchant": "market"}
        for month in [2, 3, 4] for day in [1, 10, 20]
    ]
    transactions.extend([
        {"date": "2026-05-06", "amount_paise": 5000, "type": "expense", "category": "Food"},
        {"date": "2026-05-20", "amount_paise": 99999, "type": "expense", "category": "Food"},
    ])
    response = client.post("/api/v1/inference", headers={"X-Internal-Secret": "test-only-token"},
                           json={"as_of": "2026-05-15", "transactions": transactions})
    assert response.status_code == 200
    data = response.json()
    assert data["forecast"]["month_end_paise"] == 6000
    assert data["forecast"]["next_month_range_paise"] == [3000, 3000]
    assert data["categories"]["Food"]["next_month_paise"] == 3000
    assert len(data["unusual_spending"]) == 1
    assert data["unusual_spending"][0]["historical_median_paise"] == 1000
    assert data["recurring_merchants"][0]["merchant"] == "market"

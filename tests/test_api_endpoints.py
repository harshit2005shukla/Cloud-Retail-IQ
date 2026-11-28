"""
Unit & Integration Tests for FastAPI Cloud Run Microservice
Tests JWT authentication, RBAC restrictions, KPIs, forecast points, and customer segments.
"""
import pytest
from fastapi.testclient import TestClient
import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "api")))
from main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["database_connected"] is True
    assert data["bigquery_connected"] is True

def test_login_success_admin():
    response = client.post("/auth/login", json={
        "email": "admin@cloudretail.iq",
        "password": "Admin@123456"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["role"] == "admin"
    assert data["token_type"] == "bearer"

def test_login_success_analyst():
    response = client.post("/auth/login", json={
        "email": "analyst@cloudretail.iq",
        "password": "Analyst@123456"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "analyst"

def test_login_invalid_credentials():
    response = client.post("/auth/login", json={
        "email": "admin@cloudretail.iq",
        "password": "WrongPassword123"
    })
    assert response.status_code == 401

def test_kpi_endpoint_requires_auth():
    response = client.get("/kpis")
    assert response.status_code == 401

def test_kpi_endpoint_authenticated():
    # Login first
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.get("/kpis", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert "total_revenue" in data
    assert "average_order_value" in data
    assert len(data["recent_trends"]) > 0

def test_forecast_endpoint():
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.get(
        "/forecast?product_category=beleza_saude&horizon=14",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["product_category"] == "beleza_saude"
    assert data["horizon_days"] == 14
    assert len(data["forecast_points"]) > 0
    assert "r2_score" in data

def test_segments_endpoint():
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.get("/segments", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 4
    segment_names = [s["segment_name"] for s in data]
    assert "Champions" in segment_names
    assert "Loyal" in segment_names

def test_admin_retrain_rbac_analyst_forbidden():
    # Analyst cannot retrain -> HTTP 403 Forbidden
    login_res = client.post("/auth/login", json={"email": "analyst@cloudretail.iq", "password": "Analyst@123456"})
    token = login_res.json()["access_token"]

    response = client.post(
        "/admin/retrain",
        headers={"Authorization": f"Bearer {token}"},
        json={"models": ["xgboost_demand_forecast"]}
    )
    assert response.status_code == 403
    assert "Operation not permitted" in response.json()["detail"]

def test_admin_retrain_rbac_admin_authorized():
    # Admin can retrain -> HTTP 200 OK
    login_res = client.post("/auth/login", json={"email": "admin@cloudretail.iq", "password": "Admin@123456"})
    token = login_res.json()["access_token"]

    response = client.post(
        "/admin/retrain",
        headers={"Authorization": f"Bearer {token}"},
        json={"models": ["xgboost_demand_forecast", "kmeans_customer_segmentation"]}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "COMPLETED"
    assert "task_id" in data

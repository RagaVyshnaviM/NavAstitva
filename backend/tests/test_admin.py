import pytest
from fastapi.testclient import TestClient

def test_admin_dashboard_stats(client: TestClient):
    response = client.get("/api/v1/admin/dashboard-stats")
    assert response.status_code == 200
    data = response.json()
    assert "metrics" in data
    assert "charts" in data
    assert "operational_analytics" in data
    assert "total_workers" in data["metrics"]
    assert "workers_by_skill" in data["charts"]


def test_admin_verifications_queue(client: TestClient):
    response = client.get("/api/v1/admin/verifications")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_admin_contracts_list(client: TestClient):
    response = client.get("/api/v1/admin/contracts")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_admin_payments_list(client: TestClient):
    response = client.get("/api/v1/admin/payments")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    for p in data:
        assert "DEMO PAYMENT" in p["simulation_badge"]


def test_admin_users_list_and_status(client: TestClient):
    response = client.get("/api/v1/admin/users")
    assert response.status_code == 200
    users = response.json()
    assert isinstance(users, list)
    if users:
        first_user = users[0]
        assert "password" not in first_user
        assert "hashed_password" not in first_user

        # Test suspend/reactivate mock auth
        login_res = client.post(
            "/api/v1/auth/login",
            json={"username_or_phone": "9876543210", "password": "Demo@123"}
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        suspend_res = client.post(
            f"/api/v1/admin/users/{first_user['id']}/suspend",
            json={"reason": "Testing suspension"},
            headers=headers
        )
        assert suspend_res.status_code == 200
        assert suspend_res.json()["is_active"] is False

        reactivate_res = client.post(
            f"/api/v1/admin/users/{first_user['id']}/reactivate",
            json={"reason": "Testing reactivation"},
            headers=headers
        )
        assert reactivate_res.status_code == 200
        assert reactivate_res.json()["is_active"] is True


def test_admin_audit_logs(client: TestClient):
    response = client.get("/api/v1/admin/audit-logs")
    assert response.status_code == 200
    logs = response.json()
    assert isinstance(logs, list)

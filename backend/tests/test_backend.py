import pytest
from fastapi.testclient import TestClient

def test_root_endpoint(client: TestClient):
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["platform"] == "NAVASTITVA"
    assert "SIH 2026" in data["project"]

def test_otp_send_and_verify(client: TestClient):
    # 1. Send OTP
    send_resp = client.post("/api/v1/auth/otp/send", json={"phone": "9988776655", "purpose": "LOGIN"})
    assert send_resp.status_code == 200
    send_data = send_resp.json()
    assert send_data["success"] is True
    assert "demo_otp" in send_data

    # 2. Verify OTP
    verify_resp = client.post("/api/v1/auth/otp/verify", json={
        "phone": "9988776655",
        "otp_code": "123456",
        "full_name": "Test Rural Artisan",
        "role": "WORKER"
    })
    assert verify_resp.status_code == 200
    token_data = verify_resp.json()
    assert "access_token" in token_data
    assert token_data["role"] == "WORKER"

def test_password_login_demo_worker(client: TestClient):
    resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["name"] == "Ramesh Kumar"

def test_worker_dashboard_summary(client: TestClient):
    login_resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dash_resp = client.get("/api/v1/workers/dashboard-summary", headers=headers)
    assert dash_resp.status_code == 200
    dash_data = dash_resp.json()
    assert dash_data["worker_name"] == "Ramesh Kumar"
    assert dash_data["trust_score"] > 50
    assert "verification_breakdown" in dash_data

def test_trust_score_breakdown(client: TestClient):
    login_resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    trust_resp = client.get("/api/v1/trust/score", headers=headers)
    assert trust_resp.status_code == 200
    trust_data = trust_resp.json()
    assert "breakdown_json" in trust_data
    assert "strengths_json" in trust_data
    assert trust_data["badge_level"] in ["BRONZE", "SILVER", "GOLD", "PLATINUM"]

def test_digital_trust_card(client: TestClient):
    login_resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    card_resp = client.get("/api/v1/trust/trust-card", headers=headers)
    assert card_resp.status_code == 200
    card_data = card_resp.json()
    assert card_data["worker_name"] == "Ramesh Kumar"
    assert "NAV-" in card_data["worker_id"]
    assert "simulation_notice" in card_data

def test_job_recommendations_and_fair_wage(client: TestClient):
    login_resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    jobs_resp = client.get("/api/v1/jobs/recommendations", headers=headers)
    assert jobs_resp.status_code == 200
    jobs = jobs_resp.json()
    assert len(jobs) > 0
    # Top job has match score & fair wage recommendation
    assert jobs[0]["ai_match_score"] > 0
    assert jobs[0]["recommended_wage_min"] > 0

def test_peer_reference_prevent_self_vouching(client: TestClient):
    login_resp = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    token = login_resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Attempt self-vouching with own phone number
    resp = client.post("/api/v1/peer-references/request", headers=headers, json={
        "referee_name": "Myself",
        "referee_phone": "9876543210", # Own phone
        "referee_relation": "Self",
        "skill_endorsed": "Carpenter"
    })
    assert resp.status_code == 400
    assert "Self-vouching is strictly prohibited" in resp.json()["detail"]

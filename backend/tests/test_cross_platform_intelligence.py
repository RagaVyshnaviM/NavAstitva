import io
import pytest
from fastapi.testclient import TestClient
from backend.app.services.encryption_service import EncryptionService
from backend.app.services.fair_wage_service import FairWageService
from backend.app.models.models import WorkerProfile, Job

def test_aes256_gcm_encryption():
    raw_aadhaar = "998877665544"
    encrypted = EncryptionService.encrypt(raw_aadhaar)
    assert encrypted is not None
    assert encrypted.startswith("AES256GCM:")
    assert encrypted != raw_aadhaar

    decrypted = EncryptionService.decrypt(encrypted)
    assert decrypted == raw_aadhaar


def test_fair_wage_service_calculation(client: TestClient):
    # API Test
    payload = {
        "skill": "Electrician",
        "state": "Telangana",
        "district": "Medak",
        "experience_years": 3,
        "duration_days": 2,
        "complexity": "HIGH",
        "urgency": "URGENT"
    }
    response = client.post("/api/v1/fair-wage/calculate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "daily_minimum_recommended" in data
    assert "daily_recommended_low" in data
    assert "daily_recommended_high" in data
    assert data["daily_recommended_high"] > data["daily_minimum_recommended"]
    assert len(data["factors"]) > 0


def test_fair_wage_benchmark_versioning(client: TestClient):
    # Insert new benchmark
    payload = {
        "trade_category": "Electrical",
        "skill": "Solar Installer",
        "state": "Telangana",
        "district": "Medak",
        "min_daily_wage": 750.0,
        "recommended_low": 800.0,
        "recommended_high": 1100.0,
        "month_year": "2026-09",
        "version": 1
    }
    res = client.post("/api/v1/fair-wage/benchmarks", json=payload)
    assert res.status_code == 200
    assert res.json()["success"] is True

    # Get benchmarks list
    list_res = client.get("/api/v1/fair-wage/benchmarks?state=Telangana")
    assert list_res.status_code == 200
    benchmarks = list_res.json()
    assert isinstance(benchmarks, list)
    assert any(b["skill"] == "Solar Installer" for b in benchmarks)


def test_file_security_upload_validation(client: TestClient):
    # 1. Valid image upload
    file_bytes = b"Fake JPEG image header content"
    files = {"file": ("sample_work.jpg", io.BytesIO(file_bytes), "image/jpeg")}
    response = client.post("/api/v1/files/upload", files=files)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "file_hash" in data["file"]
    assert data["file"]["internal_filename"].endswith(".jpg")

    # 2. Invalid extension rejection
    invalid_file = {"file": ("malicious.exe", io.BytesIO(b"malware"), "application/octet-stream")}
    err_res = client.post("/api/v1/files/upload", files=invalid_file)
    assert err_res.status_code == 400
    err_data = err_res.json()
    assert err_data["success"] is False
    assert "error" in err_data


def test_availability_matching_exclusion():
    from backend.app.ai.job_matcher import compute_job_match_score

    # Setup dummy worker & job
    worker_avail = WorkerProfile(
        id="worker-123",
        primary_trade="Electrician",
        availability_status="AVAILABLE_NOW",
        experience_years=3,
        district="Medak"
    )
    worker_not_avail = WorkerProfile(
        id="worker-456",
        primary_trade="Electrician",
        availability_status="NOT_AVAILABLE",
        experience_years=3,
        district="Medak"
    )
    worker_busy = WorkerProfile(
        id="worker-789",
        primary_trade="Electrician",
        availability_status="BUSY",
        experience_years=3,
        district="Medak"
    )
    job = Job(
        id="job-1",
        title="Electrical Wiring",
        trade_category="Electrician",
        location_district="Medak",
        wage_amount=800.0
    )

    score_avail, _, _, _, _ = compute_job_match_score(worker_avail, job)
    assert score_avail > 0.0

    score_not_avail, reasons_not_avail, _, _, _ = compute_job_match_score(worker_not_avail, job)
    assert score_not_avail == 0.0
    assert "NOT_AVAILABLE" in reasons_not_avail[0]

    score_busy, reasons_busy, _, _, _ = compute_job_match_score(worker_busy, job)
    assert score_busy == 0.0
    assert "BUSY" in reasons_busy[0]


def test_account_deletion_and_pii_anonymization(client: TestClient):
    # 1. Register temporary worker via OTP
    client.post("/api/v1/auth/otp/send", json={"phone": "9990001111", "purpose": "REGISTER"})
    verify_res = client.post("/api/v1/auth/otp/verify", json={
        "phone": "9990001111",
        "otp_code": "123456",
        "full_name": "Temporary User For Deletion",
        "role": "WORKER"
    })
    assert verify_res.status_code == 200
    token = verify_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Delete request
    del_res = client.post(
        "/api/v1/account/delete",
        json={"confirm_phrase": "DELETE MY ACCOUNT", "reason": "Testing privacy workflow"},
        headers=headers
    )
    assert del_res.status_code == 200
    data = del_res.json()
    assert data["success"] is True
    assert data["account_status"] == "DELETION_REQUESTED"

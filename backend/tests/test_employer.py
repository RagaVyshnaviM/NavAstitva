import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_employer_registration_and_login():
    import uuid
    rand_phone = f"99{str(uuid.uuid4().int)[:8]}"
    reg_data = {
        "business_name": "Gramin Nirman Kendra",
        "owner_name": "Suresh Patel",
        "mobile": rand_phone,
        "email": f"suresh_{rand_phone}@nirman.org",
        "business_type": "Construction & Civil Works",
        "state": "Telangana",
        "district": "Warangal",
        "town": "Hanamkonda",
        "address": "Plot 42, Industrial Area, Warangal",
        "password": "Password@123"
    }
    res = client.post("/api/v1/employer/register", json=reg_data)
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["role"] == "EMPLOYER"
    token = data["access_token"]


    headers = {"Authorization": f"Bearer {token}"}

    # Verify Employer Dashboard
    dash_res = client.get("/api/v1/employer/dashboard", headers=headers)
    assert dash_res.status_code == 200
    stats = dash_res.json()["stats"]
    assert "active_jobs" in stats
    assert "shortlisted_workers" in stats
    assert "open_disputes" in stats

    # Verify Fair Wage Recommendation
    wage_res = client.get("/api/v1/employer/wage-recommendation?trade_category=Carpenter&experience_years=3&proposed_wage=400", headers=headers)
    assert wage_res.status_code == 200
    wage_data = wage_res.json()
    assert wage_data["is_below_benchmark"] is True
    assert wage_data["warning"] is not None

    # Create Job
    job_payload = {
        "title": "Heritage Wood Finishing Project",
        "description": "Restoration of wooden doorframes and furniture in community hall.",
        "trade_category": "Carpenter",
        "required_skills": ["wood joint", "polishing"],
        "location_village": "Parkal",
        "location_district": "Warangal",
        "location_state": "Telangana",
        "wage_amount": 750.0,
        "wage_type": "DAILY",
        "vacancies": 2,
        "duration_days": 5,
        "start_date": "2026-09-15T09:00:00Z",
        "status": "OPEN",
        "urgency": "NORMAL",
        "min_experience_years": 2,
        "preferred_availability": "AVAILABLE"
    }
    job_res = client.post("/api/v1/employer/jobs", json=job_payload, headers=headers)
    assert job_res.status_code == 200
    job_id = job_res.json()["job_id"]

    # AI Worker Matches
    matches_res = client.get(f"/api/v1/employer/jobs/{job_id}/matches", headers=headers)
    assert matches_res.status_code == 200
    matches_data = matches_res.json()
    assert "matches" in matches_data
    assert len(matches_data["matches"]) <= 10

    # Translation Test
    trans_res = client.post("/api/v1/employer/translate", json={
        "text": "MCB circuit breaker installation needed",
        "source_lang": "en",
        "target_lang": "te"
    })
    assert trans_res.status_code == 200
    trans_data = trans_res.json()
    assert "MCB" in trans_data["translated_text"]

    # Contracts list
    contract_res = client.get("/api/v1/employer/contracts", headers=headers)
    assert contract_res.status_code == 200

    # Payments list
    payments_res = client.get("/api/v1/employer/payments", headers=headers)
    assert payments_res.status_code == 200

    # Disputes list
    disputes_res = client.get("/api/v1/employer/disputes", headers=headers)
    assert disputes_res.status_code == 200

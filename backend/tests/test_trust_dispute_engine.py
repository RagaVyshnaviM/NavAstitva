import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)

def test_trust_ratings_dispute_engine():
    # 1. Login as Worker
    r_worker = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543210",
        "password": "Demo@123"
    })
    assert r_worker.status_code == 200, f"Worker login failed: {r_worker.text}"
    worker_data = r_worker.json()
    worker_token = worker_data["access_token"]
    worker_id = worker_data["user_id"]
    worker_headers = {"Authorization": f"Bearer {worker_token}"}

    # 2. Login as Admin
    r_admin = client.post("/api/v1/auth/login", json={
        "username_or_phone": "9876543212",
        "password": "Demo@123"
    })
    assert r_admin.status_code == 200, f"Admin login failed: {r_admin.text}"
    admin_token = r_admin.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # 3. Fetch jobs
    r_jobs = client.get("/api/v1/jobs/search", headers=worker_headers)
    jobs = r_jobs.json()
    job_id = jobs[0]["id"] if jobs else "test-job-id"
    agreement_id = None

    # 4. Raise Dispute (Category: WORK_QUALITY)
    dispute_payload = {
        "job_id": job_id,
        "agreement_id": agreement_id,
        "category": "WORK_QUALITY",
        "reason": "Craftsmanship discrepancy on masonry finish",
        "description": "Wall plastering has visible cracks not complying with agreement terms.",
        "evidence_attachments": [
            {
                "type": "PHOTO",
                "title": "Crack on west wall",
                "url": "https://images.unsplash.com/photo-1541888946425-d0fbb18086f6?auto=format&fit=crop&w=800&q=80"
            }
        ]
    }
    r_disp = client.post("/api/v1/disputes/", json=dispute_payload, headers=worker_headers)
    assert r_disp.status_code == 200, f"Raise dispute failed: {r_disp.text}"
    disp_res = r_disp.json()
    dispute_id = disp_res["dispute_id"]
    assert disp_res["status"] == "OPEN"

    # 5. Get Dispute details & Chronological Timeline
    r_detail = client.get(f"/api/v1/disputes/{dispute_id}", headers=worker_headers)
    assert r_detail.status_code == 200
    detail_data = r_detail.json()
    assert detail_data["id"] == dispute_id
    assert "evidence_timeline" in detail_data
    assert len(detail_data["evidence_timeline"]) >= 1

    # 6. Add Evidence to Dispute
    r_evi = client.post(f"/api/v1/disputes/{dispute_id}/evidence", json={
        "evidence_type": "DOCUMENT",
        "title": "Site Inspection Checklist",
        "description": "Signed by field supervisor",
        "media_url": "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=800&q=80"
    }, headers=worker_headers)
    assert r_evi.status_code == 200
    assert r_evi.json()["success"] is True

    # 7. Admin Lifecycle: Assign Review
    r_assign = client.post(f"/api/v1/disputes/{dispute_id}/assign-review", headers=admin_headers)
    assert r_assign.status_code == 200
    assert r_assign.json()["status"] == "UNDER_REVIEW"

    # 8. Admin Lifecycle: Request Evidence
    r_req = client.post(f"/api/v1/disputes/{dispute_id}/request-evidence?notes=Please+provide+original+measurement+sheet", headers=admin_headers)
    assert r_req.status_code == 200
    assert r_req.json()["success"] is True

    # 9. Admin Lifecycle: Resolve Dispute
    r_resolve = client.post(f"/api/v1/disputes/{dispute_id}/resolve", json={
        "action": "SPLIT_ESCROW",
        "split_ratio": "60-40",
        "resolution_notes": "Mediated settlement: 60% released to worker for completed masonry, 40% refunded to employer for repair costs."
    }, headers=admin_headers)
    assert r_resolve.status_code == 200
    assert r_resolve.json()["status"] == "RESOLVED"

    # 10. Ratings Engine: Submit 4-pillar mutual rating
    against_id = detail_data.get("against", {}).get("id")
    if not against_id or against_id == worker_id:
        against_id = r_admin.json()["user_id"]
    r_rate = client.post("/api/v1/ratings/", json={
        "job_id": job_id,
        "ratee_id": against_id,
        "quality_rating": 4.5,
        "punctuality_rating": 5.0,
        "communication_rating": 4.0,
        "professionalism_rating": 4.5,
        "review_text": "Exemplary cooperation and respectful communication throughout the project."
    }, headers=worker_headers)
    assert r_rate.status_code == 200
    assert r_rate.json()["success"] is True
    assert r_rate.json()["score"] == 4.5

    # 11. Ratings Profile (/ratings/my)
    r_my = client.get("/api/v1/ratings/my", headers=worker_headers)
    assert r_my.status_code == 200
    my_ratings = r_my.json()
    assert "average_score" in my_ratings
    assert "category_averages" in my_ratings

    # 12. 6-Pillar Trust Score Explanation (/trust/explain)
    r_trust = client.get("/api/v1/trust/explain", headers=worker_headers)
    assert r_trust.status_code == 200
    trust_data = r_trust.json()
    assert "overall_trust_score" in trust_data
    assert "breakdown" in trust_data
    assert len(trust_data["breakdown"]) == 6
    assert "strengths" in trust_data
    assert "improvement_areas" in trust_data

    # 13. AI Anomaly Engine (/admin/anomalies)
    r_anom = client.get("/api/v1/admin/anomalies", headers=admin_headers)
    assert r_anom.status_code == 200
    anom_data = r_anom.json()
    assert "anomalies" in anom_data
    assert "total_detected" in anom_data


def test_full_contract_payment_state_machine_workflow():
    # 1. Login Worker & Employer
    r_worker = client.post("/api/v1/auth/login", json={"username_or_phone": "9876543210", "password": "Demo@123"})
    w_token = r_worker.json()["access_token"]
    w_headers = {"Authorization": f"Bearer {w_token}"}

    r_emp = client.post("/api/v1/employer/login", json={"phone_or_email": "9876543211", "password": "Demo@123"})
    e_token = r_emp.json()["access_token"]
    e_headers = {"Authorization": f"Bearer {e_token}"}

    # Get worker profile ID
    r_wprof = client.get("/api/v1/workers/profile", headers=w_headers)
    w_prof_id = r_wprof.json()["id"]

    # 2. Employer posts job
    r_job = client.post("/api/v1/employer/jobs", json={
        "title": "Solar Panel Array Wiring",
        "description": "Wiring 5kW rooftop solar panels and grid inverter.",
        "trade_category": "Electrician",
        "required_skills": ["Solar Wiring", "Inverter Setup"],
        "location_district": "Jaipur",
        "location_state": "Rajasthan",
        "wage_amount": 900.0,
        "wage_type": "DAILY",
        "vacancies": 1,
        "duration_days": 2,
        "start_date": "2026-09-15T00:00:00"
    }, headers=e_headers)
    assert r_job.status_code == 200
    job_id = r_job.json()["job_id"]

    # 3. Create agreement for job
    r_ag = client.post(f"/api/v1/agreements/create-for-job/{job_id}?worker_profile_id={w_prof_id}", headers=e_headers)
    assert r_ag.status_code == 200
    ag_id = r_ag.json()["agreement_id"]

    # INVALID TRANSITION TEST: Try release payment before worker confirmation / funding / completion
    r_invalid_rel = client.post(f"/api/v1/agreements/{ag_id}/release-payment", headers=e_headers)
    assert r_invalid_rel.status_code in (409, 404)

    # 4. Worker confirms
    r_wconf = client.post(f"/api/v1/agreements/{ag_id}/worker-confirm", headers=w_headers)
    assert r_wconf.status_code == 200
    assert r_wconf.json()["status"] == "PENDING_EMPLOYER_CONFIRM"

    # 5. Employer confirms -> Job ACTIVE
    r_econf = client.post(f"/api/v1/agreements/{ag_id}/employer-confirm", headers=e_headers)
    assert r_econf.status_code == 200
    assert r_econf.json()["status"] == "ACTIVE"

    # INVALID TRANSITION TEST: Try release payment before escrow funding
    r_invalid_rel2 = client.post(f"/api/v1/agreements/{ag_id}/release-payment", headers=e_headers)
    assert r_invalid_rel2.status_code == 409

    # 6. Employer funds escrow
    r_fund = client.post(f"/api/v1/agreements/{ag_id}/fund", headers=e_headers)
    assert r_fund.status_code == 200
    assert r_fund.json()["status"] == "FUNDED"
    assert "DEMO PAYMENT" in r_fund.json()["simulation_badge"]

    # INVALID TRANSITION TEST: Try release payment before work completion
    r_invalid_rel3 = client.post(f"/api/v1/agreements/{ag_id}/release-payment", headers=e_headers)
    assert r_invalid_rel3.status_code == 409
    assert "completion" in r_invalid_rel3.json()["detail"].lower()

    # 7. Worker completes work via worker route /worker/jobs/{job_id}/complete
    r_comp = client.post(f"/api/v1/worker/jobs/{job_id}/complete", json={
        "completion_notes": "All 5kW panel wiring completed and tested with multimeter.",
        "photo_urls": ["https://images.unsplash.com/photo-1508873696983-2df515122519?auto=format&fit=crop&w=800&q=80"]
    }, headers=w_headers)
    assert r_comp.status_code == 200
    assert r_comp.json()["completion_status"] == "SUBMITTED"

    # INVALID TRANSITION TEST: Try release payment before employer approves completion
    r_invalid_rel4 = client.post(f"/api/v1/agreements/{ag_id}/release-payment", headers=e_headers)
    assert r_invalid_rel4.status_code == 409
    assert "approved" in r_invalid_rel4.json()["detail"].lower()

    # 8. Employer approves completion -> PAYMENT_PENDING
    r_appr = client.post(f"/api/v1/agreements/{ag_id}/approve-completion", headers=e_headers)
    assert r_appr.status_code == 200
    assert r_appr.json()["payment_status"] == "PAYMENT_PENDING"

    # 9. Employer releases payment -> PAYMENT_RELEASED
    r_rel = client.post(f"/api/v1/agreements/{ag_id}/release-payment", headers=e_headers)
    assert r_rel.status_code == 200
    assert r_rel.json()["status"] == "PAYMENT_RELEASED"
    assert r_rel.json()["amount"] == 1800.0  # 900 * 2 days


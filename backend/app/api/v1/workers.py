from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import (
    WorkerProfile, User, Job, JobApplication, Agreement, Payment,
    Evidence, AssessmentAnswer, PeerReference, WorkHistory, AuditLog, Rating
)
from backend.app.schemas.schemas import (
    WorkerProfileUpdate, WorkerProfileResponse, WorkerVoiceOnboarding
)
from backend.app.auth.dependencies import get_current_user, get_current_worker
from backend.app.ai.trust_engine import compute_trust_score, calculate_worker_profile_completion
from backend.app.services.audit_service import create_audit_log
from backend.app.utils.constants import (
    WorkerAvailabilityStatus, JobStatus, ApplicationStatus, AgreementStatus,
    VerificationStatus, PaymentStatus
)

router = APIRouter(prefix="/workers", tags=["Workers"])

@router.get("/profile", response_model=WorkerProfileResponse)
def get_profile(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    # Recalculate completion percentage
    pct = calculate_worker_profile_completion(worker)
    worker.profile_completion_percentage = pct
    db.commit()
    return worker

@router.put("/profile", response_model=WorkerProfileResponse)
def update_profile(
    update_data: WorkerProfileUpdate,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    for field, value in update_data.model_dump(exclude_unset=True).items():
        setattr(worker, field, value)
    
    # Recalculate completion and trust score
    worker.profile_completion_percentage = calculate_worker_profile_completion(worker)
    db.commit()
    db.refresh(worker)

    compute_trust_score(db, worker.id)

    create_audit_log(
        db=db,
        action="UPDATE_PROFILE",
        entity_type="WORKER_PROFILE",
        entity_id=worker.id,
        actor_id=worker.user_id,
        metadata={"fields_updated": list(update_data.model_dump(exclude_unset=True).keys())}
    )

    return worker

@router.post("/onboarding-voice")
def voice_onboarding(
    data: WorkerVoiceOnboarding,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Saves voice-assisted onboarding details, sets trade & initial profile parameters.
    """
    worker.full_name = data.full_name
    if data.village:
        worker.village = data.village
    if data.district:
        worker.district = data.district
    if data.state:
        worker.state = data.state
    worker.primary_trade = data.primary_trade
    worker.experience_years = data.experience_years
    if data.languages:
        worker.languages = data.languages
    if data.daily_wage_expected:
        worker.daily_wage_expected = data.daily_wage_expected
    if data.availability_status:
        worker.availability_status = data.availability_status

    worker.profile_completion_percentage = calculate_worker_profile_completion(worker)
    db.commit()
    db.refresh(worker)

    compute_trust_score(db, worker.id)

    create_audit_log(
        db=db,
        action="VOICE_ONBOARDING_COMPLETED",
        entity_type="WORKER_PROFILE",
        entity_id=worker.id,
        actor_id=worker.user_id,
        metadata={"trade": data.primary_trade, "location": f"{data.district}, {data.state}"}
    )

    return {"success": True, "message": "Voice onboarding saved successfully", "worker_id": worker.id}

@router.put("/availability")
def set_availability(
    status: str,
    available_from: datetime = None,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    if status not in [s.value for s in WorkerAvailabilityStatus]:
        raise HTTPException(status_code=400, detail="Invalid availability status")
    
    worker.availability_status = status
    worker.available_from_date = available_from
    db.commit()

    create_audit_log(
        db=db,
        action="UPDATE_AVAILABILITY",
        entity_type="WORKER_PROFILE",
        entity_id=worker.id,
        actor_id=worker.user_id,
        metadata={"availability": status, "available_from": str(available_from)}
    )

    return {"success": True, "availability_status": status, "available_from_date": available_from}

@router.get("/dashboard-summary")
def get_dashboard_summary(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    trust_rec = compute_trust_score(db, worker.id)

    active_applications = db.query(JobApplication).filter(
        JobApplication.worker_id == worker.id,
        JobApplication.status.in_([ApplicationStatus.ACCEPTED.value, ApplicationStatus.OFFERED.value])
    ).count()

    active_agreements = db.query(Agreement).filter(
        Agreement.worker_id == worker.id,
        Agreement.status == AgreementStatus.ACTIVE.value
    ).count()

    active_jobs = max(active_applications, active_agreements)

    completed_wh = db.query(WorkHistory).filter(
        WorkHistory.worker_id == worker.id,
        WorkHistory.verified == True
    ).all()
    completed_jobs_count = len(completed_wh)

    # Calculate total earnings from released payments + completed work history
    total_payments = db.query(Payment).filter(
        Payment.worker_id == worker.id,
        Payment.status == PaymentStatus.RELEASED.value
    ).all()
    payment_sum = sum(p.amount for p in total_payments)
    wh_sum = sum(w.payment_received for w in completed_wh)
    earnings_sum = max(payment_sum, wh_sum)

    # Calculate escrow held
    escrow_held = db.query(Payment).filter(
        Payment.worker_id == worker.id,
        Payment.status == PaymentStatus.ESCROWED.value
    ).all()
    escrow_agreements = db.query(Agreement).filter(
        Agreement.worker_id == worker.id,
        Agreement.status == AgreementStatus.ACTIVE.value
    ).all()
    escrow_sum = sum(p.amount for p in escrow_held)
    if escrow_sum == 0 and escrow_agreements:
        escrow_sum = sum(ag.agreed_wage * (ag.job.duration_days if ag.job else 7) for ag.agreed_wage in [ag.agreed_wage for ag in escrow_agreements])

    # Verification status breakdown
    verified_evidence_count = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).count()

    pending_evidence_count = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.status.in_([VerificationStatus.PENDING.value, VerificationStatus.UNDER_REVIEW.value])
    ).count()

    assessment_completed = db.query(AssessmentAnswer).filter(
        AssessmentAnswer.worker_id == worker.id,
        AssessmentAnswer.passed == True
    ).first() is not None

    ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
    if ratings:
        avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1)
        ratings_count = len(ratings)
    else:
        wh_scores = [w.rating_score for w in completed_wh if w.rating_score]
        if wh_scores:
            avg_rating = round(sum(wh_scores) / len(wh_scores), 1)
            ratings_count = len(wh_scores)
        else:
            avg_rating = 0.0
            ratings_count = 0

    return {
        "worker_name": worker.full_name,
        "primary_trade": worker.primary_trade or "Craftsman",
        "location": f"{worker.district or 'Regional'}, {worker.state or 'India'}",
        "trust_score": trust_rec.overall_score,
        "trust_badge": trust_rec.badge_level,
        "verification_status": worker.id_proof_status,
        "current_availability": worker.availability_status,
        "available_from_date": worker.available_from_date,
        "active_jobs_count": active_jobs,
        "completed_jobs_count": completed_jobs_count,
        "total_earnings_inr": earnings_sum,
        "escrow_locked_inr": escrow_sum,
        "profile_completion_percentage": worker.profile_completion_percentage,
        "average_rating": avg_rating,
        "ratings_count": ratings_count,
        "verification_breakdown": {
            "identity_status": worker.id_proof_status,
            "verified_evidence_count": verified_evidence_count,
            "pending_evidence_count": pending_evidence_count,
            "assessment_completed": assessment_completed,
            "peer_endorsements_count": len(worker.peer_references or [])
        },
        "simulation_notice": "AI-assisted Trust Engine. Verification simulation demo mode."
    }

@router.get("/privacy/access-logs")
def get_privacy_access_logs(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Returns audit logs of when employers or admins accessed the worker's evidence/profile.
    """
    logs = db.query(AuditLog).filter(
        AuditLog.entity_type.in_(["WORKER_PROFILE", "EVIDENCE", "PORTFOLIO"]),
        AuditLog.entity_id == worker.id
    ).order_by(AuditLog.timestamp.desc()).limit(20).all()

    return [
        {
            "id": l.id,
            "action": l.action,
            "timestamp": l.timestamp,
            "ip_address": l.ip_address,
            "metadata": l.metadata_json
        }
        for l in logs
    ]

@router.post("/privacy/delete-request")
def request_data_deletion(
    reason: str = "User request for GDPR/DPDP data purge",
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Initiates privacy data retention & account deletion workflow.
    """
    create_audit_log(
        db=db,
        action="DATA_DELETION_REQUESTED",
        entity_type="WORKER_PROFILE",
        entity_id=worker.id,
        actor_id=worker.user_id,
        metadata={"reason": reason}
    )
    return {
        "success": True,
        "message": "Your data deletion request has been registered in compliance with Digital Personal Data Protection (DPDP) guidelines.",
        "request_id": f"DPDP-PURGE-{worker.id[:8].upper()}"
    }


# ─── Worker Job Completion ───────────────────────────────────────────────────

from pydantic import BaseModel
from typing import List, Optional
from backend.app.services.contract_engine import worker_submit_completion

class WorkerJobCompletionRequest(BaseModel):
    completion_notes: str = ""
    photo_urls: List[str] = []
    video_url: Optional[str] = None
    completion_date: Optional[str] = None


@router.post("/jobs/{job_id}/complete")
def worker_complete_job(
    job_id: str,
    req: WorkerJobCompletionRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Worker submits job completion (notes, photos, video, completion date) by job_id.
    """
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    agreement = db.query(Agreement).filter(
        Agreement.job_id == job_id,
        Agreement.worker_id == worker.id
    ).first()
    if not agreement:
        raise HTTPException(status_code=404, detail="No active agreement found for this job and worker.")

    c_date = datetime.utcnow()
    if req.completion_date:
        try:
            c_date = datetime.fromisoformat(req.completion_date)
        except ValueError:
            pass

    evidence = worker_submit_completion(
        db=db, job=job, agreement=agreement, worker=worker,
        notes=req.completion_notes,
        photo_urls=req.photo_urls,
        video_url=req.video_url,
        completion_date=c_date
    )
    db.commit()
    return {
        "success": True,
        "message": "Completion submitted. Employer will review and approve.",
        "evidence_id": evidence.id,
        "status": agreement.status,
        "completion_status": job.completion_status
    }


# Standalone singular /worker router for exact route match: /worker/jobs/{job_id}/complete
worker_singular_router = APIRouter(prefix="/worker", tags=["Workers"])

@worker_singular_router.post("/jobs/{job_id}/complete")
def worker_complete_job_singular(
    job_id: str,
    req: WorkerJobCompletionRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    return worker_complete_job(job_id=job_id, req=req, worker=worker, db=db)


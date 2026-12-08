from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from datetime import datetime
from pydantic import BaseModel
from backend.app.models.models import (
    Job, JobApplication, WorkerProfile, EmployerProfile, SavedJob, TrustScore, Agreement
)
from backend.app.schemas.schemas import (
    JobResponse, JobApplicationCreate, JobApplicationResponse
)
from backend.app.auth.dependencies import get_current_worker, get_current_user
from backend.app.ai.job_matcher import compute_job_match_score, get_fair_wage_recommendation
from backend.app.services.audit_service import create_audit_log
from backend.app.services.notification_service import send_notification
from backend.app.services.contract_engine import worker_submit_completion
from backend.app.utils.constants import JobStatus, ApplicationStatus, WorkerAvailabilityStatus

router = APIRouter(prefix="/jobs", tags=["Jobs & Applications"])

@router.get("/recommendations", response_model=List[JobResponse])
def get_recommended_jobs(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Returns AI matched jobs for worker, ranked by match score.
    """
    trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
    trust_score = trust_rec.overall_score if trust_rec else 50.0

    # Query open jobs
    open_jobs = db.query(Job).filter(Job.status == JobStatus.OPEN.value).all()
    results = []

    for j in open_jobs:
        score, reasons, is_below, min_w, max_w = compute_job_match_score(worker, j, trust_score)
        
        job_dict = JobResponse(
            id=j.id,
            employer_id=j.employer_id,
            employer_name=j.employer.organization_name if j.employer else "Employer",
            title=j.title,
            description=j.description,
            trade_category=j.trade_category,
            required_skills=j.required_skills or [],
            location_village=j.location_village,
            location_district=j.location_district,
            location_state=j.location_state,
            wage_amount=j.wage_amount,
            wage_type=j.wage_type,
            vacancies=j.vacancies,
            duration_days=j.duration_days,
            start_date=j.start_date,
            status=j.status,
            escrow_funded=j.escrow_funded,
            escrow_amount=j.escrow_amount,
            recommended_wage_min=min_w,
            recommended_wage_max=max_w,
            is_below_benchmark=is_below,
            ai_match_score=score,
            ai_match_reasons=reasons,
            created_at=j.created_at
        )
        results.append(job_dict)

    # Filter out low-matching jobs (< 40.0) for workers with a specific trade
    w_trade = (worker.primary_trade or "").lower().strip()
    if w_trade and w_trade != "general craftsman":
        results = [r for r in results if (r.ai_match_score or 0.0) >= 40.0]

    # Sort descending by match score
    results.sort(key=lambda x: x.ai_match_score or 0.0, reverse=True)
    return results

@router.get("/search", response_model=List[JobResponse])
def search_jobs(
    q: Optional[str] = Query(None),
    trade: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Job).filter(Job.status == JobStatus.OPEN.value)
    if q:
        query = query.filter((Job.title.ilike(f"%{q}%")) | (Job.description.ilike(f"%{q}%")))
    if trade:
        query = query.filter(Job.trade_category.ilike(f"%{trade}%"))
    if district:
        query = query.filter(Job.location_district.ilike(f"%{district}%"))

    jobs = query.all()
    results = []
    for j in jobs:
        min_w, max_w, _ = get_fair_wage_recommendation(j.trade_category, 1)
        results.append(JobResponse(
            id=j.id,
            employer_id=j.employer_id,
            employer_name=j.employer.organization_name if j.employer else "Employer",
            title=j.title,
            description=j.description,
            trade_category=j.trade_category,
            required_skills=j.required_skills or [],
            location_village=j.location_village,
            location_district=j.location_district,
            location_state=j.location_state,
            wage_amount=j.wage_amount,
            wage_type=j.wage_type,
            vacancies=j.vacancies,
            duration_days=j.duration_days,
            start_date=j.start_date,
            status=j.status,
            escrow_funded=j.escrow_funded,
            escrow_amount=j.escrow_amount,
            recommended_wage_min=min_w,
            recommended_wage_max=max_w,
            is_below_benchmark=j.wage_amount < min_w,
            ai_match_score=85.0,
            ai_match_reasons=["Direct trade relevance"],
            created_at=j.created_at
        ))
    return results

@router.post("/apply", response_model=JobApplicationResponse)
def apply_to_job(
    req: JobApplicationCreate,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == req.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    existing_app = db.query(JobApplication).filter(
        JobApplication.job_id == req.job_id,
        JobApplication.worker_id == worker.id
    ).first()

    if existing_app:
        raise HTTPException(status_code=400, detail="You have already applied for this job.")

    trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
    trust_score = trust_rec.overall_score if trust_rec else 50.0

    score, reasons, _, _, _ = compute_job_match_score(worker, job, trust_score)

    application = JobApplication(
        job_id=job.id,
        worker_id=worker.id,
        proposed_wage=req.proposed_wage or job.wage_amount,
        cover_note=req.cover_note or "I am interested and available for this position.",
        status=ApplicationStatus.APPLIED.value,
        ai_match_score=score,
        ai_match_reasons=reasons
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    # Notify employer
    if job.employer:
        send_notification(
            db=db,
            user_id=job.employer.user_id,
            title="New Application Received",
            message=f"{worker.full_name} ({score:.0f}% AI Match) applied for '{job.title}'.",
            notification_type="JOB_APPLICATION",
            entity_type="JOB",
            entity_id=job.id,
            action_url=f"/employer/applications"
        )

    create_audit_log(
        db=db,
        action="JOB_APPLICATION_SUBMITTED",
        entity_type="JOB_APPLICATION",
        entity_id=application.id,
        actor_id=worker.user_id,
        metadata={"job_id": job.id, "match_score": score}
    )

    return JobApplicationResponse(
        id=application.id,
        job_id=application.job_id,
        worker_id=application.worker_id,
        job_title=job.title,
        employer_name=job.employer.organization_name if job.employer else "Employer",
        proposed_wage=application.proposed_wage,
        cover_note=application.cover_note,
        status=application.status,
        ai_match_score=application.ai_match_score,
        ai_match_reasons=application.ai_match_reasons or [],
        created_at=application.created_at
    )

@router.get("/my-applications", response_model=List[JobApplicationResponse])
def get_my_applications(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    apps = db.query(JobApplication).filter(
        JobApplication.worker_id == worker.id
    ).order_by(JobApplication.created_at.desc()).all()

    results = []
    for a in apps:
        results.append(JobApplicationResponse(
            id=a.id,
            job_id=a.job_id,
            worker_id=a.worker_id,
            job_title=a.job.title if a.job else "Job Post",
            employer_name=a.job.employer.organization_name if a.job and a.job.employer else "Employer",
            proposed_wage=a.proposed_wage,
            cover_note=a.cover_note,
            status=a.status,
            ai_match_score=a.ai_match_score,
            ai_match_reasons=a.ai_match_reasons or [],
            created_at=a.created_at
        ))
    return results


class JobCompletionSubmitRequest(BaseModel):
    completion_notes: str = ""
    photo_urls: List[str] = []
    video_url: Optional[str] = None
    completion_date: Optional[str] = None


@router.post("/{job_id}/complete")
def complete_job_by_id(
    job_id: str,
    req: JobCompletionSubmitRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Worker marks job completed by job_id.
    Locates active agreement and submits completion evidence.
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
        "message": "Work completion submitted successfully. Status is COMPLETION_PENDING.",
        "evidence_id": evidence.id,
        "completion_status": job.completion_status,
        "agreement_status": agreement.status
    }


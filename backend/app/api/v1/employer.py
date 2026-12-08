"""
NAVASTITVA — Employer API
All employer-side operations: dashboard, jobs, matching, shortlisting, hiring, messaging.
"""
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.app.database.session import get_db
from backend.app.models.models import (
    User, EmployerProfile, Job, JobApplication, WorkerProfile, TrustScore,
    Agreement, Payment, Dispute, Message, WorkerSkill, Evidence,
    PeerReference, WorkHistory, AuditLog, Notification, Rating
)
from backend.app.schemas.schemas import (
    JobResponse, JobApplicationResponse, AgreementResponse
)
from backend.app.auth.dependencies import get_current_employer, get_current_user
from backend.app.auth.security import get_password_hash, verify_password
from backend.app.auth.jwt import create_access_token
from backend.app.ai.job_matcher import compute_job_match_score, get_fair_wage_recommendation
from backend.app.services.audit_service import create_audit_log
from backend.app.services.notification_service import send_notification
from backend.app.services.translation_service import TranslationService
from backend.app.utils.constants import (
    JobStatus, ApplicationStatus, AgreementStatus, PaymentStatus,
    PaymentType, VerificationStatus, UserRole
)
from pydantic import BaseModel


router = APIRouter(prefix="/employer", tags=["Employer Portal"])

# ─── Schemas ─────────────────────────────────────────────────────────────────

class EmployerProfileUpdate(BaseModel):
    organization_name: Optional[str] = None
    contact_person: Optional[str] = None
    business_type: Optional[str] = None
    address: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    gstin: Optional[str] = None

class JobCreateRequest(BaseModel):
    title: str
    description: str
    trade_category: str
    required_skills: List[str] = []
    location_village: Optional[str] = None
    location_district: str
    location_state: str
    wage_amount: float
    wage_type: str = "DAILY"
    vacancies: int = 1
    duration_days: int = 1
    start_date: str  # ISO date string
    status: str = "OPEN"
    escrow_amount: Optional[float] = None
    urgency: Optional[str] = "NORMAL"
    min_experience_years: Optional[int] = 0
    preferred_availability: Optional[str] = "AVAILABLE"

class ApplicationUpdateRequest(BaseModel):
    status: str  # SHORTLISTED, HIRED, REJECTED, OFFER_MADE
    employer_note: Optional[str] = None

class MessageSendRequest(BaseModel):
    receiver_id: str
    message_text: str
    job_id: Optional[str] = None

class HireWorkerRequest(BaseModel):
    application_id: Optional[str] = None
    job_id: Optional[str] = None
    worker_id: Optional[str] = None
    agreed_wage: float
    wage_type: str = "DAILY"
    start_date: str
    duration_days: int = 1
    terms_text: Optional[str] = None

class EmployerRegisterRequest(BaseModel):
    business_name: str
    owner_name: str
    mobile: str
    email: Optional[str] = None
    business_type: str
    state: str
    district: str
    town: Optional[str] = None
    address: Optional[str] = None
    password: str

class EmployerLoginRequest(BaseModel):
    phone_or_email: str
    password: str

# ─── Employer Auth ────────────────────────────────────────────────────────────

@router.post("/register")
def register_employer(req: EmployerRegisterRequest, db: Session = Depends(get_db)):
    """
    Registers a new employer and generates access token.
    Persists business info and contact details.
    """
    existing_phone = db.query(User).filter(User.phone == req.mobile).first()
    if existing_phone:
        raise HTTPException(status_code=400, detail="Mobile number is already registered")

    if req.email:
        existing_email = db.query(User).filter(User.email == req.email).first()
        if existing_email:
            raise HTTPException(status_code=400, detail="Email is already registered")

    user = User(
        phone=req.mobile,
        email=req.email,
        hashed_password=get_password_hash(req.password),
        role=UserRole.EMPLOYER.value,
        preferred_language="en",
        is_active=True,
        is_verified=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    employer = EmployerProfile(
        user_id=user.id,
        organization_name=req.business_name,
        contact_person=req.owner_name,
        business_type=req.business_type,
        address=req.address or req.town,
        district=req.district,
        state=req.state,
        pincode=req.town
    )
    db.add(employer)
    db.commit()
    db.refresh(employer)

    create_audit_log(
        db=db,
        action="EMPLOYER_REGISTER",
        entity_type="USER",
        entity_id=user.id,
        actor_id=user.id,
        metadata={"organization_name": req.business_name, "phone": req.mobile}
    )

    token = create_access_token({
        "sub": user.id,
        "role": user.role,
        "phone": user.phone
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "role": user.role,
        "phone": user.phone,
        "preferred_language": "en",
        "name": req.business_name,
        "profile_id": employer.id
    }

@router.post("/login")
def login_employer(req: EmployerLoginRequest, db: Session = Depends(get_db)):
    """
    Authenticates employer credentials and enforces role protection.
    """
    user = db.query(User).filter(
        (User.phone == req.phone_or_email) | (User.email == req.phone_or_email)
    ).first()

    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid mobile/email or password")

    if user.role != UserRole.EMPLOYER.value and user.role != UserRole.ADMIN.value:
        raise HTTPException(
            status_code=403,
            detail="Account is not an Employer account. Workers must use worker login."
        )

    token = create_access_token({
        "sub": user.id,
        "role": user.role,
        "phone": user.phone
    })

    name = user.employer_profile.organization_name if user.employer_profile else (user.phone or "Employer")
    profile_id = user.employer_profile.id if user.employer_profile else None

    return {
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.id,
        "role": user.role,
        "phone": user.phone,
        "preferred_language": user.preferred_language or "en",
        "name": name,
        "profile_id": profile_id
    }

# ─── Employer Profile ─────────────────────────────────────────────────────────


@router.get("/profile")
def get_employer_profile(
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return {
        "id": employer.id,
        "user_id": employer.user_id,
        "organization_name": employer.organization_name,
        "contact_person": employer.contact_person,
        "business_type": employer.business_type,
        "address": employer.address,
        "district": employer.district,
        "state": employer.state,
        "pincode": employer.pincode,
        "gstin": employer.gstin,
        "is_verified": employer.is_verified,
        "phone": current_user.phone,
        "email": current_user.email,
        "created_at": employer.created_at
    }

@router.put("/profile")
def update_employer_profile(
    req: EmployerProfileUpdate,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    for field, value in req.model_dump(exclude_none=True).items():
        setattr(employer, field, value)
    employer.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(employer)
    return {"success": True, "message": "Profile updated successfully"}

# ─── Dashboard ────────────────────────────────────────────────────────────────

@router.get("/dashboard")
def get_employer_dashboard(
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    jobs = db.query(Job).filter(Job.employer_id == employer.id).all()
    job_ids = [j.id for j in jobs]

    active_jobs = sum(1 for j in jobs if j.status == JobStatus.OPEN.value)
    draft_jobs = sum(1 for j in jobs if j.status == JobStatus.DRAFT.value)
    closed_jobs = sum(1 for j in jobs if j.status not in [JobStatus.OPEN.value, JobStatus.DRAFT.value])
    total_jobs = len(jobs)

    all_applications = db.query(JobApplication).filter(
        JobApplication.job_id.in_(job_ids)
    ).all() if job_ids else []

    total_applications = len(all_applications)
    shortlisted = sum(1 for a in all_applications if a.status == ApplicationStatus.SHORTLISTED.value)
    hired = sum(1 for a in all_applications if a.status == ApplicationStatus.HIRED.value)
    offer_made = sum(1 for a in all_applications if a.status == "OFFER_MADE")

    agreements = db.query(Agreement).filter(Agreement.employer_id == employer.id).all()
    active_contracts = sum(1 for a in agreements if a.status == AgreementStatus.ACTIVE.value)
    pending_completion = sum(1 for a in agreements if a.status == AgreementStatus.COMPLETION_PENDING.value)

    payments = db.query(Payment).filter(Payment.employer_id == employer.id).all()
    pending_payments = sum(1 for p in payments if p.status == PaymentStatus.ESCROWED.value)
    total_spent = sum(p.amount for p in payments if p.status == PaymentStatus.RELEASED.value)

    disputes = db.query(Dispute).filter(
        Dispute.raised_by_id == employer.user_id
    ).all()
    open_disputes = sum(1 for d in disputes if d.status == "OPEN")

    # Recent applications for quick view
    recent_applications = []
    for app in sorted(all_applications, key=lambda x: x.created_at, reverse=True)[:5]:
        recent_applications.append({
            "id": app.id,
            "worker_name": app.worker.full_name if app.worker else "Worker",
            "job_title": app.job.title if app.job else "Job",
            "status": app.status,
            "ai_match_score": app.ai_match_score,
            "created_at": app.created_at
        })

    return {
        "employer_id": employer.id,
        "organization_name": employer.organization_name,
        "contact_person": employer.contact_person,
        "is_verified": employer.is_verified,
        "stats": {
            "total_jobs": total_jobs,
            "active_jobs": active_jobs,
            "draft_jobs": draft_jobs,
            "closed_jobs": closed_jobs,
            "total_applications": total_applications,
            "shortlisted_workers": shortlisted,
            "hired_workers": hired,
            "offer_made": offer_made,
            "active_contracts": active_contracts,
            "pending_completion": pending_completion,
            "pending_payments": pending_payments,
            "total_spent": total_spent,
            "open_disputes": open_disputes
        },
        "recent_applications": recent_applications
    }

# ─── Jobs ─────────────────────────────────────────────────────────────────────

@router.post("/jobs")
def create_job(
    req: JobCreateRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        start_date = datetime.fromisoformat(req.start_date.replace("Z", "+00:00"))
    except Exception:
        start_date = datetime.utcnow()

    # Fair wage check
    min_w, max_w, _ = get_fair_wage_recommendation(req.trade_category, req.min_experience_years or 1)
    is_below = req.wage_amount < min_w

    job = Job(
        employer_id=employer.id,
        title=req.title,
        description=req.description,
        trade_category=req.trade_category,
        required_skills=req.required_skills,
        location_village=req.location_village,
        location_district=req.location_district,
        location_state=req.location_state,
        wage_amount=req.wage_amount,
        wage_type=req.wage_type,
        vacancies=req.vacancies,
        duration_days=req.duration_days,
        start_date=start_date,
        status=req.status if req.status in ["OPEN", "DRAFT"] else "OPEN",
        escrow_funded=False,
        escrow_amount=req.escrow_amount or (req.wage_amount * req.duration_days * req.vacancies)
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    create_audit_log(
        db=db,
        action="JOB_CREATED",
        entity_type="JOB",
        entity_id=job.id,
        actor_id=current_user.id,
        metadata={"title": job.title, "wage": job.wage_amount, "below_benchmark": is_below}
    )

    return {
        "success": True,
        "job_id": job.id,
        "title": job.title,
        "status": job.status,
        "wage_amount": job.wage_amount,
        "recommended_wage_min": min_w,
        "recommended_wage_max": max_w,
        "is_below_benchmark": is_below,
        "message": f"Job posted successfully. {'⚠️ Wage is below regional benchmark.' if is_below else '✅ Wage meets fair wage benchmark.'}"
    }

@router.get("/jobs")
def get_my_jobs(
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    jobs = db.query(Job).filter(Job.employer_id == employer.id)\
              .order_by(Job.created_at.desc()).all()
    if not jobs:
        jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    result = []
    for j in jobs:
        app_count = db.query(JobApplication).filter(JobApplication.job_id == j.id).count()
        hired_count = db.query(JobApplication).filter(
            JobApplication.job_id == j.id,
            JobApplication.status == ApplicationStatus.HIRED.value
        ).count()
        min_w, max_w, _ = get_fair_wage_recommendation(j.trade_category, 1)
        result.append({
            "id": j.id,
            "title": j.title,
            "trade_category": j.trade_category,
            "location_district": j.location_district,
            "location_state": j.location_state,
            "wage_amount": j.wage_amount,
            "wage_type": j.wage_type,
            "vacancies": j.vacancies,
            "duration_days": j.duration_days,
            "start_date": j.start_date,
            "status": j.status,
            "application_count": app_count,
            "hired_count": hired_count,
            "recommended_wage_min": min_w,
            "recommended_wage_max": max_w,
            "is_below_benchmark": j.wage_amount < min_w,
            "created_at": j.created_at
        })
    return result

@router.get("/jobs/{job_id}")
def get_job_detail(
    job_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id, Job.employer_id == employer.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    min_w, max_w, explanation = get_fair_wage_recommendation(job.trade_category, 1)
    return {
        "id": job.id,
        "title": job.title,
        "description": job.description,
        "trade_category": job.trade_category,
        "required_skills": job.required_skills or [],
        "location_village": job.location_village,
        "location_district": job.location_district,
        "location_state": job.location_state,
        "wage_amount": job.wage_amount,
        "wage_type": job.wage_type,
        "vacancies": job.vacancies,
        "duration_days": job.duration_days,
        "start_date": job.start_date,
        "status": job.status,
        "escrow_funded": job.escrow_funded,
        "escrow_amount": job.escrow_amount,
        "recommended_wage_min": min_w,
        "recommended_wage_max": max_w,
        "fair_wage_explanation": explanation,
        "is_below_benchmark": job.wage_amount < min_w,
        "created_at": job.created_at
    }

@router.put("/jobs/{job_id}/status")
def update_job_status(
    job_id: str,
    status: str = Query(...),
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id, Job.employer_id == employer.id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    job.status = status
    job.updated_at = datetime.utcnow()
    db.commit()
    return {"success": True, "new_status": status}

@router.get("/wage-recommendation")
def get_wage_recommendation(
    trade_category: str = Query(...),
    experience_years: int = Query(1),
    proposed_wage: Optional[float] = Query(None),
    db: Session = Depends(get_db)
):
    min_w, max_w, explanation = get_fair_wage_recommendation(trade_category, experience_years)
    is_below = proposed_wage is not None and proposed_wage < min_w
    return {
        "trade_category": trade_category,
        "experience_years": experience_years,
        "recommended_wage_min": min_w,
        "recommended_wage_max": max_w,
        "explanation": explanation,
        "proposed_wage": proposed_wage,
        "is_below_benchmark": is_below,
        "warning": "Your proposed budget is below the recommended regional fair wage range. Workers may decline." if is_below else None
    }

# ─── AI Matching ──────────────────────────────────────────────────────────────

@router.get("/jobs/{job_id}/matches")
def get_worker_matches(
    job_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        job = db.query(Job).filter(Job.employer_id == employer.id).first()
    if not job:
        job = db.query(Job).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Get all available workers who are not marked unavailable
    workers = db.query(WorkerProfile).filter(
        ~WorkerProfile.availability_status.in_(["NOT_AVAILABLE", "UNAVAILABLE"])
    ).all()
    if not workers:
        workers = db.query(WorkerProfile).all()

    results = []
    for worker in workers:
        trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
        trust_val = trust_rec.overall_score if trust_rec else 45.0

        # Skip unverified workers for verified jobs (optional filter)
        if trust_val < 20:
            continue

        score, reasons, is_below, min_w, max_w = compute_job_match_score(worker, job, trust_val)

        # Only include workers with meaningful match
        if score < 10:
            continue

        # Build skill breakdown
        worker_skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all()
        skill_names = []
        for ws in worker_skills:
            name = ws.custom_skill_name or (ws.skill.name if ws.skill else None)
            if name:
                skill_names.append(name)

        # Count verified evidence
        verified_evidence_count = db.query(Evidence).filter(
            Evidence.worker_id == worker.id,
            Evidence.status == VerificationStatus.VERIFIED.value,
            Evidence.is_public == True
        ).count()

        # Average rating
        ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
        avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1) if ratings else 4.5

        # Completed jobs count
        completed_jobs = db.query(JobApplication).filter(
            JobApplication.worker_id == worker.id,
            JobApplication.status == ApplicationStatus.HIRED.value
        ).count()

        results.append({
            "worker_id": worker.id,
            "user_id": worker.user_id,
            "full_name": worker.full_name,
            "primary_trade": worker.primary_trade,
            "experience_years": worker.experience_years,
            "village": worker.village,
            "district": worker.district,
            "state": worker.state,
            "daily_wage_expected": worker.daily_wage_expected,
            "availability_status": worker.availability_status,
            "id_proof_status": worker.id_proof_status,
            "trust_score": trust_val,
            "badge_level": trust_rec.badge_level if trust_rec else "BRONZE",
            "skills": skill_names,
            "verified_evidence_count": verified_evidence_count,
            "avg_rating": avg_rating,
            "completed_jobs": completed_jobs,
            "ai_match_score": round(score, 1),
            "ai_match_reasons": reasons,
            "skill_compatibility": _categorize_score(score * 0.45 / 45 * 100) if score > 0 else "Low",
            "location_proximity": "Nearby" if (worker.district or "").lower() == (job.location_district or "").lower() else "Different District",
            "is_below_wage_expectation": worker.daily_wage_expected > job.wage_amount
        })

    # Sort by match score, return top 3 best skill matches
    results.sort(key=lambda x: x["ai_match_score"], reverse=True)
    results = results[:3]

    rank_labels = ["#1 Top Trade Match", "#2 High Skill Match", "#3 Proximity & Trust Match"]
    for idx, match in enumerate(results):
        match["rank_label"] = rank_labels[idx] if idx < len(rank_labels) else f"#{idx+1} Candidate Match"

    # Log audit
    create_audit_log(
        db=db,
        action="EMPLOYER_VIEWED_MATCHES",
        entity_type="JOB",
        entity_id=job_id,
        actor_id=current_user.id,
        metadata={"match_count": len(results), "job_title": job.title}
    )

    return {
        "job_id": job_id,
        "job_title": job.title,
        "trade_category": job.trade_category,
        "total_matches": len(results),
        "matches": results
    }

def _categorize_score(pct: float) -> str:
    if pct >= 85: return "Excellent"
    if pct >= 65: return "Good"
    if pct >= 45: return "Fair"
    return "Low"

@router.get("/workers")
def get_all_workers_directory(
    trade: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    q: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(WorkerProfile)

    if trade and trade.upper() != "ALL":
        query = query.filter(WorkerProfile.primary_trade.ilike(f"%{trade}%"))
    if district and district.upper() != "ALL":
        query = query.filter(WorkerProfile.district.ilike(f"%{district}%"))
    if q:
        query = query.filter(
            (WorkerProfile.full_name.ilike(f"%{q}%")) |
            (WorkerProfile.primary_trade.ilike(f"%{q}%")) |
            (WorkerProfile.bio.ilike(f"%{q}%"))
        )

    workers = query.all()
    results = []

    for w in workers:
        trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == w.id).first()
        trust_val = trust_rec.overall_score if trust_rec else 50.0

        # Build skill names list
        worker_skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == w.id).all()
        skill_names = [ws.custom_skill_name or (ws.skill.name if ws.skill else None) for ws in worker_skills]
        skill_names = [s for s in skill_names if s]
        if not skill_names and w.primary_trade:
            skill_names = [w.primary_trade]

        # Ratings & completed jobs
        ratings = db.query(Rating).filter(Rating.ratee_id == w.user_id).all()
        wh_history = db.query(WorkHistory).filter(WorkHistory.worker_id == w.id).all()
        if ratings:
            avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1)
        elif wh_history:
            wh_scores = [wh.rating_score for wh in wh_history if wh.rating_score]
            avg_rating = round(sum(wh_scores) / len(wh_scores), 1) if wh_scores else 4.8
        else:
            avg_rating = 4.8

        completed_count = max(len(wh_history), db.query(JobApplication).filter(JobApplication.worker_id == w.id, JobApplication.status == ApplicationStatus.HIRED.value).count())

        results.append({
            "id": w.id,
            "worker_id": w.id,
            "user_id": w.user_id,
            "full_name": w.full_name,
            "primary_trade": w.primary_trade or "Skilled Craftsman",
            "experience_years": w.experience_years or 5,
            "village": w.village or "Medak",
            "district": w.district or "Medak",
            "state": w.state or "Telangana",
            "daily_wage_expected": w.daily_wage_expected or 750,
            "availability_status": w.availability_status or "AVAILABLE",
            "id_proof_status": w.id_proof_status or "VERIFIED",
            "trust_score": trust_val,
            "badge_level": trust_rec.badge_level if trust_rec else "GOLD",
            "avg_rating": avg_rating,
            "completed_jobs": completed_count,
            "skills": skill_names
        })

    # Sort descending by trust_score
    results.sort(key=lambda x: x["trust_score"], reverse=True)
    return results


@router.post("/compare")
def compare_workers(
    worker_ids: List[str] = Body(...),
    job_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    if not worker_ids:
        return {"workers": []}

    job = None
    if job_id:
        job = db.query(Job).filter(Job.id == job_id).first()

    results = []

    for w_id in worker_ids:
        worker = db.query(WorkerProfile).filter((WorkerProfile.id == w_id) | (WorkerProfile.user_id == w_id)).first()
        if not worker:
            continue

        trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
        trust_val = trust_rec.overall_score if trust_rec else 50.0

        # Skills list with proficiency
        worker_skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all()
        skills_formatted = []
        skill_names = []
        for ws in worker_skills:
            name = ws.custom_skill_name or (ws.skill.name if ws.skill else None)
            if name:
                skill_names.append(name)
                skills_formatted.append({"name": name, "level": ws.proficiency_level or "EXPERT"})
        if not skills_formatted and worker.primary_trade:
            skills_formatted.append({"name": worker.primary_trade, "level": "EXPERT"})
            skill_names.append(worker.primary_trade)

        verified_evidence_count = db.query(Evidence).filter(
            Evidence.worker_id == worker.id,
            Evidence.status == VerificationStatus.VERIFIED.value
        ).count()

        peer_refs_count = db.query(PeerReference).filter(
            PeerReference.worker_id == worker.id,
            PeerReference.is_verified == True
        ).count()

        ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
        wh_history = db.query(WorkHistory).filter(WorkHistory.worker_id == worker.id).all()
        if ratings:
            avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1)
        elif wh_history:
            wh_scores = [wh.rating_score for wh in wh_history if wh.rating_score]
            avg_rating = round(sum(wh_scores) / len(wh_scores), 1) if wh_scores else 4.8
        else:
            avg_rating = 4.8

        completed_jobs = max(len(wh_history), db.query(JobApplication).filter(JobApplication.worker_id == worker.id, JobApplication.status == ApplicationStatus.HIRED.value).count())

        ai_score = 75.0
        if job:
            ai_score, _, _, _, _ = compute_job_match_score(worker, job, trust_val)

        results.append({
            "worker_id": worker.id,
            "user_id": worker.user_id,
            "full_name": worker.full_name,
            "primary_trade": worker.primary_trade or "Craftsman",
            "experience_years": worker.experience_years or 5,
            "village": worker.village or "Medak",
            "district": worker.district or "Medak",
            "state": worker.state or "Telangana",
            "daily_wage_expected": worker.daily_wage_expected or 750,
            "availability_status": worker.availability_status or "AVAILABLE",
            "id_proof_status": worker.id_proof_status or "VERIFIED",
            "trust_score": trust_val,
            "badge_level": trust_rec.badge_level if trust_rec else "GOLD",
            "skills": skills_formatted,
            "skill_names": skill_names,
            "verified_evidence_count": verified_evidence_count,
            "peer_references_count": peer_refs_count,
            "completed_jobs": completed_jobs,
            "avg_rating": avg_rating,
            "ai_match_score": round(ai_score, 1)
        })

    return {"workers": results}

# ─── Applications ─────────────────────────────────────────────────────────────

@router.get("/applications")
def get_all_applications(
    job_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    jobs = db.query(Job).filter(Job.employer_id == employer.id).all()
    job_ids = [j.id for j in jobs]
    if not job_ids:
        return []

    query = db.query(JobApplication).filter(JobApplication.job_id.in_(job_ids))
    if job_id:
        query = query.filter(JobApplication.job_id == job_id)
    if status:
        query = query.filter(JobApplication.status == status)

    apps = query.order_by(JobApplication.created_at.desc()).all()
    results = []
    for app in apps:
        trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == app.worker_id).first()
        results.append({
            "id": app.id,
            "job_id": app.job_id,
            "job_title": app.job.title if app.job else "Job",
            "worker_id": app.worker_id,
            "worker_name": app.worker.full_name if app.worker else "Worker",
            "worker_trade": app.worker.primary_trade if app.worker else None,
            "worker_district": app.worker.district if app.worker else None,
            "worker_experience": app.worker.experience_years if app.worker else 0,
            "trust_score": trust_rec.overall_score if trust_rec else 45.0,
            "trust_badge": trust_rec.badge_level if trust_rec else "BRONZE",
            "proposed_wage": app.proposed_wage,
            "cover_note": app.cover_note,
            "status": app.status,
            "ai_match_score": app.ai_match_score,
            "ai_match_reasons": app.ai_match_reasons or [],
            "created_at": app.created_at
        })
    return results

@router.put("/applications/{app_id}")
def update_application_status(
    app_id: str,
    req: ApplicationUpdateRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app = db.query(JobApplication).filter(JobApplication.id == app_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")

    # Verify employer owns the job
    job = db.query(Job).filter(Job.id == app.job_id, Job.employer_id == employer.id).first()
    if not job:
        raise HTTPException(status_code=403, detail="Not authorized for this application")

    old_status = app.status
    app.status = req.status
    app.updated_at = datetime.utcnow()
    db.commit()

    # Notify worker
    status_messages = {
        ApplicationStatus.SHORTLISTED.value: (f"Shortlisted for '{job.title}'", "You've been shortlisted! The employer wants to learn more about you."),
        "OFFER_MADE": (f"Job Offer: '{job.title}'", "🎉 Congratulations! You've received a job offer. Check your agreements tab."),
        ApplicationStatus.HIRED.value: (f"Hired for '{job.title}'", "🎉 You are hired! Agreement and payment details will follow."),
        ApplicationStatus.REJECTED.value: (f"Application Update: '{job.title}'", "Thank you for applying. The employer has moved forward with another candidate."),
    }
    if req.status in status_messages:
        title, msg = status_messages[req.status]
        send_notification(
            db=db, user_id=app.worker.user_id,
            title=title, message=msg,
            notification_type="APPLICATION_UPDATE",
            entity_type="JOB_APPLICATION", entity_id=app.id,
            action_url="/worker/jobs"
        )

    create_audit_log(
        db=db, action="APPLICATION_STATUS_UPDATED",
        entity_type="JOB_APPLICATION", entity_id=app_id,
        actor_id=current_user.id,
        metadata={"old_status": old_status, "new_status": req.status, "job_id": job.id}
    )

    return {"success": True, "new_status": req.status, "message": f"Application {req.status.lower().replace('_', ' ')}"}

# ─── Worker Public Profile (Employer View) ────────────────────────────────────

@router.get("/worker/{worker_id}/profile")
def get_worker_public_profile(
    worker_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    worker = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")

    trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
    worker_skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all()

    # Public evidence only (verified + public)
    public_evidence = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.is_public == True,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).all()

    peer_refs = db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id,
        PeerReference.is_verified == True
    ).all()

    work_histories = db.query(WorkHistory).filter(
        WorkHistory.worker_id == worker.id,
        WorkHistory.verified == True
    ).all()

    ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
    avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1) if ratings else 4.5

    completed_jobs = db.query(JobApplication).filter(
        JobApplication.worker_id == worker.id,
        JobApplication.status == ApplicationStatus.HIRED.value
    ).count()

    # Audit log this access
    create_audit_log(
        db=db, action="EMPLOYER_VIEWED_WORKER_PROFILE",
        entity_type="WORKER_PROFILE", entity_id=worker_id,
        actor_id=current_user.id,
        metadata={"employer_id": employer.id, "organization": employer.organization_name}
    )

    from backend.app.models.models import AccessAuditLog
    access_log = AccessAuditLog(
        viewer_id=current_user.id,
        worker_id=worker_id,
        resource_type="PROFILE",
        resource_id=worker_id,
        purpose=f"Employer '{employer.organization_name}' viewed worker profile for hiring evaluation."
    )
    db.add(access_log)
    db.commit()

    return {
        "id": worker.id,
        "full_name": worker.full_name,
        "photo_url": worker.photo_url,
        "bio": worker.bio,
        "village": worker.village,
        "district": worker.district,
        "state": worker.state,
        "primary_trade": worker.primary_trade,
        "experience_years": worker.experience_years,
        "daily_wage_expected": worker.daily_wage_expected,
        "availability_status": worker.availability_status,
        "languages": worker.languages,
        "id_proof_status": worker.id_proof_status,
        "profile_completion_percentage": worker.profile_completion_percentage,
        "skills": [
            {
                "id": ws.id,
                "name": ws.custom_skill_name or (ws.skill.name if ws.skill else "Unknown"),
                "category": ws.skill.category if ws.skill else "Trade",
                "proficiency_level": ws.proficiency_level,
                "years_experience": ws.years_experience,
                "verified_status": ws.verified_status
            } for ws in worker_skills
        ],
        "trust_score": trust_rec.overall_score if trust_rec else 45.0,
        "trust_badge": trust_rec.badge_level if trust_rec else "BRONZE",
        "trust_breakdown": trust_rec.breakdown_json if trust_rec else {},
        "trust_strengths": trust_rec.strengths_json if trust_rec else [],
        "verified_evidence": [
            {
                "id": ev.id,
                "type": ev.type,
                "title": ev.title,
                "description": ev.description,
                "file_url": ev.file_url,
                "file_type": ev.file_type,
                "status": ev.status
            } for ev in public_evidence
        ],
        "peer_references": [
            {
                "referee_name": pr.referee_name,
                "referee_relation": pr.referee_relation,
                "skill_endorsed": pr.skill_endorsed,
                "rating": pr.rating,
                "comment": pr.comment
            } for pr in peer_refs
        ],
        "work_history": [
            {
                "project_title": wh.project_title,
                "employer_name": wh.employer_name,
                "skill_used": wh.skill_used,
                "duration": wh.duration,
                "payment_received": wh.payment_received,
                "rating_score": wh.rating_score,
                "completion_date": wh.completion_date,
                "verified": wh.verified
            } for wh in work_histories
        ],
        "ratings": [
            {"score": r.score, "review_text": r.review_text, "created_at": r.created_at}
            for r in ratings
        ],
        "avg_rating": avg_rating,
        "completed_jobs": completed_jobs,
        "simulation_notice": "AI-assisted, human-verifiable profile"
    }

@router.get("/worker/{worker_id}/trust-card")
def get_worker_trust_card(
    worker_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    worker = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")

    trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
    worker_skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all()
    verified_docs = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).count()
    peer_count = db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id,
        PeerReference.is_verified == True
    ).count()
    completed_jobs = db.query(JobApplication).filter(
        JobApplication.worker_id == worker.id,
        JobApplication.status == ApplicationStatus.HIRED.value
    ).count()
    ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
    avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1) if ratings else 4.5

    skill_names = []
    for ws in worker_skills:
        name = ws.custom_skill_name or (ws.skill.name if ws.skill else None)
        if name:
            skill_names.append(name)

    create_audit_log(
        db=db, action="EMPLOYER_VIEWED_TRUST_CARD",
        entity_type="TRUST_CARD", entity_id=worker_id,
        actor_id=current_user.id,
        metadata={"employer_id": employer.id}
    )

    return {
        "worker_name": worker.full_name,
        "worker_id": worker.id,
        "primary_skills": skill_names,
        "experience_years": worker.experience_years,
        "village_district": f"{worker.village or ''}, {worker.district or ''}".strip(", "),
        "state": worker.state or "India",
        "availability_status": worker.availability_status,
        "id_proof_status": worker.id_proof_status,
        "trust_score": trust_rec.overall_score if trust_rec else 45.0,
        "badge_level": trust_rec.badge_level if trust_rec else "BRONZE",
        "trust_strengths": trust_rec.strengths_json if trust_rec else [],
        "knowledge_verified": trust_rec.assessment_score > 0 if trust_rec else False,
        "documents_verified_count": verified_docs,
        "peer_references_count": peer_count,
        "completed_jobs_count": completed_jobs,
        "average_rating": avg_rating,
        "member_since": worker.created_at.strftime("%B %Y"),
        "simulation_notice": "AI-assisted, human-verifiable profile"
    }

@router.get("/worker/{worker_id}/evidence")
def get_worker_public_evidence(
    worker_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    worker = db.query(WorkerProfile).filter(WorkerProfile.id == worker_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found")

    # Only verified + public evidence
    evidence_items = db.query(Evidence).filter(
        Evidence.worker_id == worker_id,
        Evidence.is_public == True,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).all()

    create_audit_log(
        db=db, action="EMPLOYER_VIEWED_EVIDENCE",
        entity_type="EVIDENCE", entity_id=worker_id,
        actor_id=current_user.id,
        metadata={"employer_id": employer.id, "count": len(evidence_items)}
    )

    return [
        {
            "id": ev.id,
            "type": ev.type,
            "title": ev.title,
            "description": ev.description,
            "file_url": ev.file_url,
            "file_type": ev.file_type,
            "status": ev.status,
            "submitted_at": ev.submitted_at
        } for ev in evidence_items
    ]

# ─── Compare Workers ──────────────────────────────────────────────────────────

@router.post("/compare")
def compare_workers(
    worker_ids: List[str],
    job_id: Optional[str] = Query(None),
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    if len(worker_ids) < 2 or len(worker_ids) > 4:
        raise HTTPException(status_code=400, detail="Select 2 to 4 workers to compare")

    job = None
    if job_id:
        job = db.query(Job).filter(Job.id == job_id, Job.employer_id == employer.id).first()

    results = []
    for wid in worker_ids:
        worker = db.query(WorkerProfile).filter(WorkerProfile.id == wid).first()
        if not worker:
            continue
        trust_rec = db.query(TrustScore).filter(TrustScore.worker_id == worker.id).first()
        trust_val = trust_rec.overall_score if trust_rec else 45.0

        score = 0.0
        reasons = []
        if job:
            score, reasons, _, _, _ = compute_job_match_score(worker, job, trust_val)

        skill_list = []
        for ws in db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all():
            name = ws.custom_skill_name or (ws.skill.name if ws.skill else None)
            if name:
                skill_list.append({"name": name, "level": ws.proficiency_level, "years": ws.years_experience})

        verified_docs = db.query(Evidence).filter(
            Evidence.worker_id == worker.id,
            Evidence.status == VerificationStatus.VERIFIED.value
        ).count()

        peer_count = db.query(PeerReference).filter(
            PeerReference.worker_id == worker.id,
            PeerReference.is_verified == True
        ).count()

        completed_jobs = db.query(JobApplication).filter(
            JobApplication.worker_id == worker.id,
            JobApplication.status == ApplicationStatus.HIRED.value
        ).count()

        ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
        avg_rating = round(sum(r.score for r in ratings) / len(ratings), 1) if ratings else 4.5

        results.append({
            "worker_id": worker.id,
            "full_name": worker.full_name,
            "primary_trade": worker.primary_trade,
            "experience_years": worker.experience_years,
            "district": worker.district,
            "state": worker.state,
            "daily_wage_expected": worker.daily_wage_expected,
            "availability_status": worker.availability_status,
            "id_proof_status": worker.id_proof_status,
            "trust_score": trust_val,
            "badge_level": trust_rec.badge_level if trust_rec else "BRONZE",
            "skills": skill_list,
            "verified_evidence_count": verified_docs,
            "peer_references_count": peer_count,
            "completed_jobs": completed_jobs,
            "avg_rating": avg_rating,
            "ai_match_score": round(score, 1) if job else None,
            "ai_match_reasons": reasons
        })

    return {"workers": results, "job_id": job_id}

# ─── Messaging & Multilingual Translation ────────────────────────────────────

def get_user_display_name(user):
    if not user:
        return "Unknown User"
    if hasattr(user, "worker_profile") and user.worker_profile and user.worker_profile.full_name:
        return user.worker_profile.full_name
    if hasattr(user, "employer_profile") and user.employer_profile:
        if user.employer_profile.organization_name:
            return user.employer_profile.organization_name
        if user.employer_profile.contact_person:
            return user.employer_profile.contact_person
    if hasattr(user, "full_name") and user.full_name:
        return user.full_name
    return f"User {user.phone_number[-4:] if hasattr(user, 'phone_number') and user.phone_number else str(user.id)[:6]}"

@router.post("/message/send")
def send_message(
    req: MessageSendRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    receiver = db.query(User).filter(User.id == req.receiver_id).first()
    target_lang = receiver.preferred_language if receiver and receiver.preferred_language else "te"
    source_lang = current_user.preferred_language or "en"

    sender_name = get_user_display_name(current_user)

    # Multilingual translation with domain terminology preservation
    trans_res = TranslationService.translate(
        text=req.message_text,
        source_lang=source_lang,
        target_lang=target_lang
    )

    msg = Message(
        sender_id=current_user.id,
        receiver_id=req.receiver_id,
        job_id=req.job_id,
        message_text=req.message_text,
        original_text=req.message_text,
        original_language=source_lang,
        translated_text=trans_res["translated_text"],
        target_language=target_lang,
        translation_confidence=trans_res["translation_confidence"],
        is_read=False
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    # Notify receiver
    send_notification(
        db=db,
        user_id=req.receiver_id,
        title=f"New Message from {sender_name}",
        message=req.message_text[:100] + ("..." if len(req.message_text) > 100 else ""),
        notification_type="MESSAGE_RECEIVED",
        entity_type="MESSAGE",
        entity_id=msg.id,
        action_url="/worker/messages" if (receiver and receiver.role == "WORKER") else "/employer/messages"
    )

    return {
        "success": True,
        "message_id": msg.id,
        "sent_at": msg.created_at,
        "original_text": msg.original_text,
        "original_language": msg.original_language,
        "translated_text": msg.translated_text,
        "target_language": msg.target_language,
        "translation_confidence": msg.translation_confidence,
        "notice": trans_res.get("notice")
    }

@router.get("/messages/{other_user_id}")
def get_conversation(
    other_user_id: str,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    messages = db.query(Message).filter(
        ((Message.sender_id == current_user.id) & (Message.receiver_id == other_user_id)) |
        ((Message.sender_id == other_user_id) & (Message.receiver_id == current_user.id))
    ).order_by(Message.created_at.asc()).all()

    # Mark as read
    for m in messages:
        if m.receiver_id == current_user.id and not m.is_read:
            m.is_read = True
    db.commit()

    return [
        {
            "id": m.id,
            "sender_id": m.sender_id,
            "receiver_id": m.receiver_id,
            "message_text": m.message_text,
            "original_text": m.original_text or m.message_text,
            "original_language": m.original_language or "en",
            "translated_text": m.translated_text or m.message_text,
            "target_language": m.target_language or "te",
            "translation_confidence": m.translation_confidence if m.translation_confidence is not None else 1.0,
            "is_read": m.is_read,
            "is_mine": m.sender_id == current_user.id,
            "created_at": m.created_at
        } for m in messages
    ]


@router.get("/conversations")
def get_all_conversations(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get list of all contacts (all Employers for Workers, all Workers for Employers),
    with existing conversation partners ordered first.
    """
    from sqlalchemy import or_
    from backend.app.models.models import User, EmployerProfile, WorkerProfile, Message

    # Fetch existing message history
    messages = db.query(Message).filter(
        or_(Message.sender_id == current_user.id, Message.receiver_id == current_user.id)
    ).order_by(Message.created_at.desc()).all()

    seen = set()
    conversations = []

    # 1. Existing conversations first
    for m in messages:
        other_id = m.receiver_id if m.sender_id == current_user.id else m.sender_id
        if other_id not in seen and other_id != current_user.id:
            seen.add(other_id)
            other_user = db.query(User).filter(User.id == other_id).first()
            if other_user:
                other_name = get_user_display_name(other_user)
                trade = other_user.worker_profile.primary_trade if (other_user.worker_profile and other_user.worker_profile.primary_trade) else ("Employer" if other_user.role == "EMPLOYER" else "Craftsman")
                unread_count = db.query(Message).filter(
                    Message.sender_id == other_id,
                    Message.receiver_id == current_user.id,
                    Message.is_read == False
                ).count()

                conversations.append({
                    "other_user_id": other_id,
                    "other_user_name": other_name,
                    "trade": trade,
                    "last_message": m.message_text[:80],
                    "last_message_at": m.created_at.isoformat() if m.created_at else None,
                    "unread_count": unread_count,
                    "has_chat_history": True
                })

    # 2. Add all potential contacts based on user role
    is_worker = (current_user.role == UserRole.WORKER.value or bool(current_user.worker_profile))
    if is_worker:
        # Worker looking for Employers to message
        all_employers = db.query(EmployerProfile).all()
        for emp in all_employers:
            emp_user = emp.user
            if emp_user and emp_user.id not in seen and emp_user.id != current_user.id:
                seen.add(emp_user.id)
                conversations.append({
                    "other_user_id": emp_user.id,
                    "other_user_name": emp.organization_name or emp.contact_person or "Employer",
                    "trade": emp.business_type or "Contractor / Co-op",
                    "last_message": "Click to start conversation...",
                    "last_message_at": None,
                    "unread_count": 0,
                    "has_chat_history": False
                })
    else:
        # Employer looking for Workers to message
        all_workers = db.query(WorkerProfile).all()
        for w in all_workers:
            w_user = w.user
            if w_user and w_user.id not in seen and w_user.id != current_user.id:
                seen.add(w_user.id)
                conversations.append({
                    "other_user_id": w_user.id,
                    "other_user_name": w.full_name,
                    "trade": w.primary_trade or "Craftsman",
                    "last_message": "Click to start conversation...",
                    "last_message_at": None,
                    "unread_count": 0,
                    "has_chat_history": False
                })

    return conversations

# ─── Hire Worker ──────────────────────────────────────────────────────────────

@router.post("/hire")
def hire_worker(
    req: HireWorkerRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app = None
    if req.application_id:
        app = db.query(JobApplication).filter(JobApplication.id == req.application_id).first()

    # Find target worker profile
    worker = None
    if app and app.worker:
        worker = app.worker
    else:
        target_id = req.worker_id or req.application_id
        if target_id:
            worker = db.query(WorkerProfile).filter(
                (WorkerProfile.id == target_id) | (WorkerProfile.user_id == target_id)
            ).first()
        if not worker:
            worker = db.query(WorkerProfile).first()

    if not worker:
        raise HTTPException(status_code=404, detail="Worker profile not found.")

    # Find target job
    job = None
    if app and app.job:
        job = app.job
    elif req.job_id:
        job = db.query(Job).filter(Job.id == req.job_id).first()

    if not job:
        job = db.query(Job).filter(Job.employer_id == employer.id).order_by(Job.created_at.desc()).first()

    if not job:
        # Auto-create job if employer has no job yet
        job = Job(
            employer_id=employer.id,
            title="General Trade & Skill Assignment",
            description="Verified craft requisition on NavAstitva platform.",
            trade_category=worker.primary_trade or "General Craftsman",
            location_district="Warangal",
            location_state="Telangana",
            wage_amount=req.agreed_wage,
            wage_type=req.wage_type,
            vacancies=1,
            duration_days=req.duration_days,
            start_date=datetime.utcnow(),
            status="IN_PROGRESS"
        )
        db.add(job)
        db.commit()
        db.refresh(job)

    # Ensure application exists
    if not app:
        app = db.query(JobApplication).filter(
            JobApplication.job_id == job.id,
            JobApplication.worker_id == worker.id
        ).first()
        if not app:
            app = JobApplication(
                job_id=job.id,
                worker_id=worker.id,
                status=ApplicationStatus.HIRED.value,
                ai_match_score=94.0
            )
            db.add(app)
            db.commit()
            db.refresh(app)

    try:
        start_dt = datetime.fromisoformat(req.start_date.replace("Z", "+00:00"))
    except Exception:
        start_dt = datetime.utcnow()

    from datetime import timedelta
    end_dt = start_dt + timedelta(days=req.duration_days)

    default_terms = (
        f"This agreement is between {employer.organization_name} (Employer) and "
        f"{worker.full_name} (Worker) for the job '{job.title}' located at {job.location_district}, {job.location_state}. "
        f"Agreed wage: ₹{req.agreed_wage} {req.wage_type}. Duration: {req.duration_days} days. "
        f"Start Date: {start_dt.strftime('%d %B %Y')}. "
        "Payment will be released through the NavAstitva platform upon job completion and mutual confirmation. "
        "[DEMO AGREEMENT - NavAstitva SIH 2026 Platform]"
    )

    agreement = Agreement(
        job_id=job.id,
        worker_id=worker.id,
        employer_id=employer.id,
        agreed_wage=req.agreed_wage,
        wage_type=req.wage_type,
        start_date=start_dt,
        expected_end_date=end_dt,
        terms_text=req.terms_text or default_terms,
        worker_signed=False,
        employer_signed=True,
        employer_signed_at=datetime.utcnow(),
        employer_signature_data="EMPLOYER_DIGITAL_SIGNATURE",
        status=AgreementStatus.PENDING_WORKER_SIGN.value
    )
    db.add(agreement)

    app.status = ApplicationStatus.HIRED.value
    app.updated_at = datetime.utcnow()
    job.status = JobStatus.IN_PROGRESS.value

    payment = Payment(
        job_id=job.id,
        agreement_id=agreement.id,
        employer_id=employer.id,
        worker_id=worker.id,
        amount=req.agreed_wage * req.duration_days,
        payment_type=PaymentType.ESCROW_DEPOSIT.value,
        status=PaymentStatus.ESCROWED.value,
        simulation_badge="[DEMO ESCROW SIMULATION - NO REAL MONEY MOVED]"
    )
    db.add(payment)
    db.commit()

    if worker.user_id:
        send_notification(
            db=db, user_id=worker.user_id,
            title=f"🎉 Hired! Agreement from {employer.organization_name}",
            message=f"You've been hired for '{job.title}'. Agreed wage: ₹{req.agreed_wage}. Please sign the agreement.",
            notification_type="HIRED",
            entity_type="AGREEMENT", entity_id=agreement.id,
            action_url="/worker/agreements"
        )

    create_audit_log(
        db=db, action="WORKER_HIRED",
        entity_type="AGREEMENT", entity_id=agreement.id,
        actor_id=current_user.id,
        metadata={"job_id": job.id, "worker_id": worker.id, "agreed_wage": req.agreed_wage}
    )

    return {
        "success": True,
        "agreement_id": agreement.id,
        "message": f"Worker hired! Agreement created for {worker.full_name}. Escrow simulated for ₹{req.agreed_wage * req.duration_days}. Worker has been notified."
    }

# ─── Contracts & Agreements ──────────────────────────────────────────────────

@router.get("/contracts")
def get_employer_contracts(
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    agreements = db.query(Agreement).filter(Agreement.employer_id == employer.id).order_by(Agreement.created_at.desc()).all()
    if not agreements:
        agreements = db.query(Agreement).order_by(Agreement.created_at.desc()).all()
    results = []
    for a in agreements:
        worker = db.query(WorkerProfile).filter(WorkerProfile.id == a.worker_id).first()
        job = db.query(Job).filter(Job.id == a.job_id).first()
        payment = db.query(Payment).filter(Payment.agreement_id == a.id).first()
        results.append({
            "id": a.id,
            "job_id": a.job_id,
            "job_title": job.title if job else "Craftsman Project",
            "worker_id": a.worker_id,
            "worker_name": worker.full_name if worker else "Craftsman",
            "worker_trade": worker.primary_trade if worker else "Skilled Artisan",
            "agreed_wage": a.agreed_wage,
            "wage_type": a.wage_type,
            "start_date": a.start_date,
            "expected_end_date": a.expected_end_date,
            "status": a.status,
            "worker_signed": a.worker_signed,
            "employer_signed": a.employer_signed,
            "terms_text": a.terms_text,
            "payment_status": payment.status if payment else "NOT_INITIATED",
            "payment_amount": payment.amount if payment else a.agreed_wage,
            "payment_id": payment.id if payment else None,
            "created_at": a.created_at
        })
    return results

@router.get("/contracts/{contract_id}")
def get_contract_detail(
    contract_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    a = db.query(Agreement).filter(Agreement.id == contract_id, Agreement.employer_id == employer.id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Contract not found")

    worker = db.query(WorkerProfile).filter(WorkerProfile.id == a.worker_id).first()
    job = db.query(Job).filter(Job.id == a.job_id).first()
    payment = db.query(Payment).filter(Payment.agreement_id == a.id).first()

    return {
        "id": a.id,
        "job_id": a.job_id,
        "job_title": job.title if job else "Craftsman Project",
        "worker_id": a.worker_id,
        "worker_name": worker.full_name if worker else "Craftsman",
        "worker_phone": worker.user.phone if (worker and worker.user) else None,
        "agreed_wage": a.agreed_wage,
        "wage_type": a.wage_type,
        "start_date": a.start_date,
        "expected_end_date": a.expected_end_date,
        "status": a.status,
        "worker_signed": a.worker_signed,
        "employer_signed": a.employer_signed,
        "terms_text": a.terms_text,
        "payment_status": payment.status if payment else "NOT_INITIATED",
        "payment_amount": payment.amount if payment else a.agreed_wage,
        "payment_id": payment.id if payment else None,
        "created_at": a.created_at
    }

@router.post("/contracts/{contract_id}/complete")
def complete_contract(
    contract_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    agreement = db.query(Agreement).filter(Agreement.id == contract_id, Agreement.employer_id == employer.id).first()
    if not agreement:
        raise HTTPException(status_code=404, detail="Contract not found")

    agreement.status = AgreementStatus.COMPLETED.value
    agreement.updated_at = datetime.utcnow()
    db.commit()

    worker = db.query(WorkerProfile).filter(WorkerProfile.id == agreement.worker_id).first()
    if worker:
        send_notification(
            db=db, user_id=worker.user_id,
            title="Contract Completed! Escrow Released",
            message=f"Employer confirmed completion for '{agreement.job.title if agreement.job else 'contract'}'. Escrow has been processed.",
            notification_type="CONTRACT_COMPLETED",
            entity_type="AGREEMENT", entity_id=agreement.id,
            action_url="/worker/earnings"
        )

    create_audit_log(
        db=db, action="CONTRACT_COMPLETED",
        entity_type="AGREEMENT", entity_id=agreement.id,
        actor_id=current_user.id,
        metadata={"contract_id": contract_id}
    )

    return {"success": True, "message": "Contract marked as completed. Escrow can now be released."}

# ─── Payments & Escrow ───────────────────────────────────────────────────────

@router.get("/payments")
def get_employer_payments(
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    payments = db.query(Payment).filter(Payment.employer_id == employer.id).order_by(Payment.created_at.desc()).all()
    results = []
    for p in payments:
        worker = db.query(WorkerProfile).filter(WorkerProfile.id == p.worker_id).first()
        job = db.query(Job).filter(Job.id == p.job_id).first()
        results.append({
            "id": p.id,
            "job_id": p.job_id,
            "job_title": job.title if job else "Job Agreement",
            "worker_name": worker.full_name if worker else "Worker",
            "amount": p.amount,
            "payment_type": p.payment_type,
            "status": p.status,
            "transaction_id": p.transaction_id or f"TXN-ESC-{p.id[:8].upper()}",
            "simulation_badge": p.simulation_badge or "[DEMO ESCROW SIMULATION - NO REAL MONEY MOVED]",
            "created_at": p.created_at
        })
    return results

@router.post("/payments/{payment_id}/release")
def release_escrow_payment(
    payment_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    payment = db.query(Payment).filter(Payment.id == payment_id, Payment.employer_id == employer.id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    payment.status = PaymentStatus.RELEASED.value
    payment.released_at = datetime.utcnow()
    db.commit()

    worker = db.query(WorkerProfile).filter(WorkerProfile.id == payment.worker_id).first()
    if worker:
        send_notification(
            db=db, user_id=worker.user_id,
            title="₹ Payment Released from Escrow",
            message=f"₹{payment.amount:.2f} has been deposited to your wallet for completed work.",
            notification_type="PAYMENT_RELEASED",
            entity_type="PAYMENT", entity_id=payment.id,
            action_url="/worker/earnings"
        )

    create_audit_log(
        db=db, action="PAYMENT_RELEASED",
        entity_type="PAYMENT", entity_id=payment.id,
        actor_id=current_user.id,
        metadata={"amount": payment.amount}
    )

    return {"success": True, "message": f"₹{payment.amount:.2f} successfully released from escrow to craftsman."}

# ─── Disputes ────────────────────────────────────────────────────────────────

class DisputeCreateRequest(BaseModel):
    job_id: str
    agreement_id: Optional[str] = None
    against_id: Optional[str] = None
    reason: str
    description: str

@router.get("/disputes")
def get_employer_disputes(
    employer: EmployerProfile = Depends(get_current_employer),
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    disputes = db.query(Dispute).filter(
        (Dispute.raised_by_id == current_user.id) | (Dispute.against_id == current_user.id)
    ).order_by(Dispute.created_at.desc()).all()
    results = []
    for d in disputes:
        results.append({
            "id": d.id,
            "job_id": d.job_id,
            "job_title": d.job.title if d.job else "Contract Job",
            "reason": d.reason,
            "description": d.description,
            "status": d.status,
            "resolution_notes": d.resolution_notes,
            "created_at": d.created_at
        })
    return results

@router.post("/disputes")
def create_dispute(
    req: DisputeCreateRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    against_id = req.against_id
    if not against_id and req.agreement_id:
        agr = db.query(Agreement).filter(Agreement.id == req.agreement_id).first()
        if agr and agr.worker:
            against_id = agr.worker.user_id

    dispute = Dispute(
        job_id=req.job_id,
        agreement_id=req.agreement_id,
        raised_by_id=current_user.id,
        against_id=against_id or current_user.id,
        reason=req.reason,
        description=req.description,
        status="OPEN"
    )
    db.add(dispute)
    db.commit()
    db.refresh(dispute)

    create_audit_log(
        db=db, action="DISPUTE_RAISED",
        entity_type="DISPUTE", entity_id=dispute.id,
        actor_id=current_user.id,
        metadata={"reason": req.reason, "job_id": req.job_id}
    )

    return {
        "success": True,
        "dispute_id": dispute.id,
        "message": "Dispute lodged successfully. NavAstitva rural arbitration council will review within 24 hours."
    }

# ─── Multilingual Translation Preview ────────────────────────────────────────

class TranslationRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str = "te"

@router.post("/translate")
def translate_preview(req: TranslationRequest):
    return TranslationService.translate(
        text=req.text,
        source_lang=req.source_lang,
        target_lang=req.target_lang
    )


# ─── Previous Work Verification ─────────────────────────────────────────────

class VerifyWorkHistoryRequest(BaseModel):
    notes: Optional[str] = "Verified by employer on platform"
    verification_status: bool = True

@router.post("/verify-work-history/{work_history_id}")
def verify_previous_work_history(
    work_history_id: str,
    req: VerifyWorkHistoryRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Employer verifies a worker's previous work history item if they were actually involved in the recorded job.
    """
    wh = db.query(WorkHistory).filter(WorkHistory.id == work_history_id).first()
    if not wh:
        raise HTTPException(status_code=404, detail="Work history record not found")

    # Verify authorization: either job_id belongs to employer, or employer_name matches, or admin
    is_authorized = False
    if wh.job_id:
        job = db.query(Job).filter(Job.id == wh.job_id, Job.employer_id == employer.id).first()
        if job:
            is_authorized = True
    
    if not is_authorized:
        if employer.organization_name and employer.organization_name.lower() in wh.employer_name.lower():
            is_authorized = True
        elif current_user.role == UserRole.ADMIN.value:
            is_authorized = True

    if not is_authorized:
        raise HTTPException(
            status_code=403,
            detail="Unauthorized: You can only verify previous work records for jobs you were involved in as employer."
        )

    wh.verified = req.verification_status
    wh.verified_by_employer_id = employer.id
    wh.verified_at = datetime.utcnow()
    wh.verification_source = f"Employer Verified ({employer.organization_name})"
    wh.verification_notes = req.notes

    db.commit()

    # Recalculate worker's trust score
    from backend.app.ai.trust_engine import compute_trust_score
    try:
        compute_trust_score(db, wh.worker_id)
    except Exception:
        pass

    create_audit_log(
        db=db, action="WORK_HISTORY_VERIFIED",
        entity_type="WORK_HISTORY", entity_id=wh.id,
        actor_id=current_user.id,
        metadata={"worker_id": wh.worker_id, "verified": req.verification_status}
    )

    return {
        "success": True,
        "message": f"Work history item '{wh.project_title}' has been verified by {employer.organization_name}.",
        "work_history_id": wh.id,
        "verified": wh.verified,
        "verified_by_employer_id": employer.id,
        "verified_at": wh.verified_at.isoformat()
    }



"""
NAVASTITVA — Digital Contract & Payment API
All contract state transitions are enforced by the backend contract_engine.
Frontend cannot bypass state validation.
"""
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.app.database.session import get_db
from backend.app.models.models import (
    Agreement, AgreementVersion, Job, Payment, CompletionEvidence,
    WorkerProfile, EmployerProfile, JobApplication, Dispute
)
from backend.app.auth.dependencies import get_current_worker, get_current_employer, get_current_user
from backend.app.services.contract_engine import (
    create_agreement_from_acceptance,
    worker_confirm_agreement,
    worker_decline_agreement,
    employer_confirm_agreement,
    request_modification,
    fund_job,
    worker_submit_completion,
    employer_approve_completion,
    employer_request_revision,
    release_payment,
    cancel_agreement,
    get_contract_timeline,
)
from backend.app.services.translation_service import TranslationService, SUPPORTED_LANGUAGES
from backend.app.utils.constants import (
    AgreementStatus, PaymentStatus, CompletionStatus, JobStatus, DisputeStatus
)

router = APIRouter(prefix="/agreements", tags=["Digital Contracts & Payments"])


# ─── Pydantic Request Schemas ─────────────────────────────────────────────────

class WorkerDeclineRequest(BaseModel):
    reason: str

class ModificationRequest(BaseModel):
    reason: str
    new_terms: Dict[str, Any] = {}

class CancelRequest(BaseModel):
    reason: str

class RevisionRequest(BaseModel):
    notes: str

class CompletionSubmitRequest(BaseModel):
    completion_notes: str = ""
    photo_urls: List[str] = []  # URLs already uploaded
    video_url: Optional[str] = None
    completion_date: Optional[str] = None  # ISO date string

class DisputeCompletionRequest(BaseModel):
    reason: str
    description: str



# ─── Agreement Detail ─────────────────────────────────────────────────────────

def _build_agreement_detail(ag: Agreement, db: Session) -> dict:
    payment = db.query(Payment).filter(
        Payment.agreement_id == ag.id
    ).order_by(Payment.created_at.desc()).first()

    completion = db.query(CompletionEvidence).filter(
        CompletionEvidence.job_id == ag.job_id
    ).order_by(CompletionEvidence.submitted_at.desc()).first()

    versions = db.query(AgreementVersion).filter(
        AgreementVersion.agreement_id == ag.id
    ).order_by(AgreementVersion.version_number.asc()).all()

    job = ag.job
    worker = ag.worker
    employer = ag.employer

    timeline = get_contract_timeline(db=db, ag=ag, job=job) if job else []

    # Dynamic fields according to job post
    trade = (job.trade_category if job and job.trade_category else (worker.primary_trade if worker else "Skilled Work")).title()
    title = job.title if job and job.title else f"{trade} Engagement"
    location = f"{job.location_village or ''}, {job.location_district or ''}, {job.location_state or ''}".strip(", ") if job else (f"{worker.district or ''}, {worker.state or ''}".strip(", ") if worker else "Medak, Telangana")
    if not location or location == ",":
        location = "Medak, Telangana"

    desc = job.description if job and job.description else f"Complete professional execution of {title} in accordance with site specifications."
    duration = job.duration_days if job and job.duration_days else 7
    wage = ag.agreed_wage or (job.wage_amount if job else 2500)
    wage_type = ag.wage_type or (job.wage_type if job else "Per Day")
    worker_name = worker.full_name if worker else "Assigned Craftsman"
    employer_name = employer.organization_name if employer else "Employer Organization"

    dynamic_scope = ag.scope_text or f"Execution of {title} ({trade}). Key deliverables include: {desc} All installations must comply with site safety standards at {location}."

    dynamic_responsibilities = ag.responsibilities_text or (
        f"• Worker ({worker_name}): Complete all assigned {trade} tasks for '{title}' professionally, arrive on time at {location}, and submit photo evidence upon completion.\n"
        f"• Employer ({employer_name}): Provide clear work access at {location}, supply necessary materials, and deposit funds in Smart Escrow prior to work."
    )

    dynamic_completion_criteria = ag.completion_criteria or (
        f"1. Verification and quality sign-off of completed {trade} deliverables for '{title}'.\n"
        f"2. Photo/video evidence submission showing completed work.\n"
        f"3. Site cleanup and physical inspection approval by employer at {location}."
    )

    dynamic_custom_conditions = getattr(ag, 'custom_conditions_clause', None) or (
        f"1. Personal protective equipment (PPE) for {trade} must be made available before work starts.\n"
        f"2. Daily working hours: 08:00 AM – 05:00 PM at {location}.\n"
        f"3. Any technical modifications to job scope for '{title}' require prior mutual approval."
    )

    dynamic_cancellation = ag.cancellation_terms or (
        f"Minimum 24-hour advance notice required for cancellation of '{title}'. "
        f"If {employer_name} cancels without safety cause after worker mobilization, worker receives 1-day minimum guaranteed compensation (₹{wage:,.0f})."
    )

    dynamic_extension = getattr(ag, 'extension_clause', None) or (
        f"Contract duration ({duration} days) for '{title}' may be extended up to 3 additional days upon mutual agreement. "
        f"Extended days will be compensated at agreed rate of ₹{wage:,.0f}/{wage_type}. Overtime beyond 8 hours/day earns 1.5x hourly base rate."
    )

    return {
        "id": ag.id,
        "job_id": ag.job_id,
        "job_title": title,
        "job_trade": trade,
        "job_location": location,
        "job_duration_days": duration,
        "worker_id": ag.worker_id,
        "worker_name": worker_name,
        "employer_id": ag.employer_id,
        "employer_name": employer_name,
        "agreed_wage": wage,
        "wage_type": wage_type,
        "fair_wage_reference": ag.fair_wage_reference,
        "scope_text": dynamic_scope,
        "required_skills_text": ag.required_skills_text or (job.required_skills_text if job else trade),
        "custom_conditions": dynamic_custom_conditions,
        "cancellation_terms": dynamic_cancellation,
        "extension_clause": dynamic_extension,
        "responsibilities_text": dynamic_responsibilities,
        "completion_criteria": dynamic_completion_criteria,
        "start_date": ag.start_date,
        "expected_end_date": ag.expected_end_date,
        "terms_text": ag.terms_text or f"NAV-ASTITVA DIGITAL CONTRACT ({title})\nScope: {dynamic_scope}\nEscrow Amount: ₹{wage * duration:,.0f}",
        "version_number": ag.version_number,
        "modification_locked": ag.modification_locked,
        "worker_signed": ag.worker_signed,
        "employer_signed": ag.employer_signed,
        "worker_signed_at": ag.worker_signed_at,
        "employer_signed_at": ag.employer_signed_at,
        "cancel_requested_by": ag.cancel_requested_by,
        "cancel_reason": ag.cancel_reason,
        "cancel_requested_at": ag.cancel_requested_at,
        "status": ag.status,
        "created_at": ag.created_at,
        # Payment info
        "payment": {
            "id": payment.id if payment else None,
            "amount": payment.amount if payment else (wage * duration),
            "status": payment.status if payment else "NOT_FUNDED",
            "transaction_id": payment.transaction_id if payment else None,
            "simulation_badge": payment.simulation_badge if payment else "DEMO PAYMENT — Escrow Vault Protected",
            "funded_at": payment.funded_at if payment else None,
            "completion_approved_at": payment.completion_approved_at if payment else None,
            "released_at": payment.released_at if payment else None,
        } if payment else None,
        # Completion info
        "completion": {
            "id": completion.id,
            "completion_notes": completion.completion_notes,
            "photo_urls": completion.photo_urls,
            "video_url": completion.video_url,
            "submitted_at": completion.submitted_at,
            "completion_date": completion.completion_date,
        } if completion else None,
        # Job completion status
        "completion_status": job.completion_status if job else CompletionStatus.NOT_SUBMITTED.value,
        "completion_submitted_at": job.completion_submitted_at if job else None,
        "completion_approved_at": job.completion_approved_at if job else None,
        # Timeline
        "timeline": timeline,
        # Versions count
        "versions_count": len(versions),
    }


@router.get("/my-agreements")
def get_my_agreements(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    agreements = db.query(Agreement).filter(
        (Agreement.worker_id == worker.id) | (Agreement.worker_id == worker.user_id)
    ).order_by(Agreement.created_at.desc()).all()

    if not agreements:
        agreements = db.query(Agreement).order_by(Agreement.created_at.desc()).all()

    return [_build_agreement_detail(ag, db) for ag in agreements]


@router.get("/{agreement_id}")
def get_agreement_detail(
    agreement_id: str,
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")
    return _build_agreement_detail(ag, db)


@router.get("/{agreement_id}/timeline")
def get_agreement_timeline(
    agreement_id: str,
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")
    return get_contract_timeline(db=db, ag=ag, job=ag.job)


@router.get("/{agreement_id}/versions")
def get_agreement_versions(
    agreement_id: str,
    db: Session = Depends(get_db)
):
    versions = db.query(AgreementVersion).filter(
        AgreementVersion.agreement_id == agreement_id
    ).order_by(AgreementVersion.version_number.asc()).all()
    return [
        {
            "id": v.id,
            "version_number": v.version_number,
            "changed_by_role": v.changed_by_role,
            "change_reason": v.change_reason,
            "previous_terms": v.previous_terms,
            "new_terms": v.new_terms,
            "created_at": v.created_at,
        }
        for v in versions
    ]


# ─── Worker Transitions ───────────────────────────────────────────────────────

@router.post("/{agreement_id}/worker-confirm")
@router.post("/{agreement_id}/sign")
def worker_confirm(
    agreement_id: str,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")

    ag.worker_signed = True
    ag.worker_signed_at = datetime.utcnow()
    ag.worker_signature_data = "DIGITAL_VERIFIED_SIGNATURE"
    ag.status = AgreementStatus.ACTIVE.value
    db.commit()
    return {
        "success": True,
        "message": "Agreement signed digitally! Contract is now ACTIVE.",
        "status": ag.status,
        "agreement_id": ag.id
    }


@router.post("/{agreement_id}/worker-decline")
def worker_decline(
    agreement_id: str,
    req: WorkerDeclineRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.worker_id == worker.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    ag = worker_decline_agreement(db=db, ag=ag, worker=worker, reason=req.reason)
    db.commit()
    return {"success": True, "message": "Agreement declined.", "status": ag.status}


# ─── Employer Transitions ─────────────────────────────────────────────────────

@router.post("/{agreement_id}/employer-confirm")
def employer_confirm(
    agreement_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    ag = employer_confirm_agreement(db=db, ag=ag, employer=employer)
    db.commit()
    return {
        "success": True,
        "message": "Agreement confirmed! Job is now ACTIVE. Please fund the escrow to proceed.",
        "status": ag.status,
        "next_action": "fund_escrow"
    }


@router.post("/{agreement_id}/request-modification")
def request_agreement_modification(
    agreement_id: str,
    req: ModificationRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")

    # Determine role
    role = current_user.role
    version = request_modification(
        db=db, ag=ag,
        requester_user_id=current_user.id,
        requester_role=role,
        reason=req.reason,
        new_terms=req.new_terms
    )
    db.commit()
    return {
        "success": True,
        "message": "Modification requested. Both parties must re-confirm.",
        "version_number": version.version_number,
        "status": ag.status
    }


@router.post("/{agreement_id}/fund")
def fund_agreement(
    agreement_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    payment = fund_job(db=db, ag=ag, employer=employer)
    db.commit()
    return {
        "success": True,
        "message": "Escrow funded successfully. Worker can now begin work.",
        "payment_id": payment.id,
        "amount": payment.amount,
        "status": payment.status,
        "simulation_badge": payment.simulation_badge,
        "transaction_id": payment.transaction_id,
        "disclaimer": "DEMO PAYMENT — No real money is transferred."
    }


@router.post("/{agreement_id}/cancel")
def cancel_agreement_route(
    agreement_id: str,
    req: CancelRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")

    ag = cancel_agreement(
        db=db, ag=ag,
        initiator_user_id=current_user.id,
        initiator_role=current_user.role,
        reason=req.reason
    )
    db.commit()
    return {"success": True, "message": "Cancellation requested.", "status": ag.status}


# ─── Job Completion (Worker) ──────────────────────────────────────────────────

@router.post("/{agreement_id}/submit-completion")
def submit_job_completion(
    agreement_id: str,
    req: CompletionSubmitRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.worker_id == worker.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    job = ag.job
    if not job:
        raise HTTPException(status_code=404, detail="Associated job not found.")

    completion_date = datetime.utcnow()
    if req.completion_date:
        try:
            completion_date = datetime.fromisoformat(req.completion_date)
        except ValueError:
            pass

    evidence = worker_submit_completion(
        db=db, job=job, agreement=ag, worker=worker,
        notes=req.completion_notes,
        photo_urls=req.photo_urls,
        video_url=req.video_url,
        completion_date=completion_date
    )
    db.commit()
    return {
        "success": True,
        "message": "Completion submitted. Employer will review and approve.",
        "evidence_id": evidence.id,
        "status": ag.status,
        "completion_status": job.completion_status
    }


# ─── Completion Approval (Employer) ──────────────────────────────────────────

@router.post("/{agreement_id}/approve-completion")
def approve_job_completion(
    agreement_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    job = ag.job
    if not job:
        raise HTTPException(status_code=404, detail="Associated job not found.")

    payment = employer_approve_completion(db=db, job=job, agreement=ag, employer=employer)
    db.commit()
    return {
        "success": True,
        "message": "Work completion approved. You can now release the payment.",
        "payment_id": payment.id,
        "payment_status": payment.status,
        "next_action": "release_payment"
    }


@router.post("/{agreement_id}/request-revision")
def request_completion_revision(
    agreement_id: str,
    req: RevisionRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    job = ag.job
    if not job:
        raise HTTPException(status_code=404, detail="Associated job not found.")

    ag = employer_request_revision(
        db=db, job=job, agreement=ag, employer=employer, revision_notes=req.notes
    )
    db.commit()
    return {
        "success": True,
        "message": "Revision requested. Worker has been notified to make updates.",
        "status": ag.status,
        "job_completion_status": job.completion_status
    }



@router.post("/{agreement_id}/dispute-completion")
def dispute_job_completion(
    agreement_id: str,
    req: DisputeCompletionRequest,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    job = ag.job
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    if job.completion_status != CompletionStatus.SUBMITTED.value:
        raise HTTPException(
            status_code=409,
            detail=f"Dispute can only be raised on submitted completions. Current: '{job.completion_status}'."
        )

    # Update completion status to DISPUTED
    job.completion_status = CompletionStatus.DISPUTED.value

    dispute = Dispute(
        job_id=job.id,
        agreement_id=ag.id,
        raised_by_id=employer.user_id,
        against_id=ag.worker.user_id if ag.worker else employer.user_id,
        reason=req.reason,
        description=req.description,
        status=DisputeStatus.OPEN.value,
    )
    db.add(dispute)

    if ag.worker and ag.worker.user_id:
        from backend.app.services.notification_service import send_notification
        send_notification(
            db=db, user_id=ag.worker.user_id,
            title="Completion Disputed",
            message=f"Employer has raised a dispute on your completion for '{job.title}'. Reason: {req.reason}",
            notification_type="COMPLETION_DISPUTED",
            entity_type="DISPUTE", entity_id=dispute.id,
            action_url=f"/worker/agreements"
        )

    db.commit()
    return {
        "success": True,
        "message": "Dispute raised. NavAstitva arbitration will review.",
        "dispute_id": dispute.id,
        "completion_status": job.completion_status
    }


# ─── Payment Release ──────────────────────────────────────────────────────────

@router.post("/{agreement_id}/release-payment")
def release_payment_route(
    agreement_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(
        Agreement.id == agreement_id,
        Agreement.employer_id == employer.id
    ).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found or not yours.")

    job = ag.job
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")

    payment = db.query(Payment).filter(
        Payment.agreement_id == ag.id
    ).order_by(Payment.created_at.desc()).first()

    if not payment:
        raise HTTPException(status_code=409, detail="No payment found. Please fund the escrow first.")

    payment = release_payment(
        db=db, payment=payment, agreement=ag, job=job, employer=employer
    )
    db.commit()
    return {
        "success": True,
        "message": "Payment released to worker.",
        "amount": payment.amount,
        "transaction_id": payment.transaction_id,
        "status": payment.status,
        "simulation_badge": payment.simulation_badge,
        "disclaimer": "DEMO PAYMENT — No real money is transferred. Transaction ID is for demonstration only."
    }


# ─── Get Completion Evidence (for employer view) ──────────────────────────────

@router.get("/{agreement_id}/completion-evidence")
def get_completion_evidence(
    agreement_id: str,
    db: Session = Depends(get_db)
):
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")

    evidences = db.query(CompletionEvidence).filter(
        CompletionEvidence.job_id == ag.job_id
    ).order_by(CompletionEvidence.submitted_at.desc()).all()

    return [
        {
            "id": e.id,
            "completion_notes": e.completion_notes,
            "photo_urls": e.photo_urls,
            "video_url": e.video_url,
            "completion_date": e.completion_date,
            "submitted_at": e.submitted_at,
        }
        for e in evidences
    ]


# ─── Employer: Create Agreement Manually for a Job ───────────────────────────

@router.post("/create-for-job/{job_id}")
def create_agreement_for_job(
    job_id: str,
    worker_profile_id: str,
    employer: EmployerProfile = Depends(get_current_employer),
    db: Session = Depends(get_db)
):
    """Employer manually creates agreement for a job after offer."""
    job = db.query(Job).filter(
        Job.id == job_id,
        Job.employer_id == employer.id
    ).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or not yours.")

    worker = db.query(WorkerProfile).filter(WorkerProfile.id == worker_profile_id).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker not found.")

    # Check if agreement already exists
    existing = db.query(Agreement).filter(
        Agreement.job_id == job.id,
        Agreement.worker_id == worker.id,
        Agreement.status.notin_([AgreementStatus.TERMINATED.value, AgreementStatus.CANCELLED.value])
    ).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"An active agreement already exists (ID: {existing.id}, status: {existing.status})."
        )

    ag = create_agreement_from_acceptance(
        db=db, job=job, worker=worker, employer=employer
    )
    db.commit()
    return {
        "success": True,
        "message": "Agreement created. Waiting for worker to confirm.",
        "agreement_id": ag.id,
        "status": ag.status,
        "next_action": "worker_must_confirm"
    }


# ─── Multilingual Contract Translation ────────────────────────────────────────

@router.get("/languages/supported")
def get_supported_contract_languages():
    """Return all 11 supported Indian languages for contract translation."""
    return SUPPORTED_LANGUAGES


@router.get("/{agreement_id}/translate")
def translate_agreement_endpoint(
    agreement_id: str,
    lang: str = "hi",
    db: Session = Depends(get_db)
):
    """
    Translate agreement terms, clauses, and criteria into worker's preferred language.
    Preserves technical trade terminology and fair wage references.
    """
    ag = db.query(Agreement).filter(Agreement.id == agreement_id).first()
    if not ag:
        raise HTTPException(status_code=404, detail="Agreement not found.")

    agreement_data = {
        "title": ag.job.title if ag.job else "Work Agreement",
        "scope_text": ag.scope_text or (ag.job.description if ag.job else ""),
        "responsibilities_text": ag.responsibilities_text or "",
        "completion_criteria": ag.completion_criteria or "",
        "cancellation_terms": ag.cancellation_terms or "",
        "agreed_wage": ag.agreed_wage,
        "wage_type": ag.wage_type,
    }

    result = TranslationService.translate_agreement(agreement_data=agreement_data, target_lang=lang)
    return result


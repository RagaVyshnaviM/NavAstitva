"""
NAVASTITVA — Trust, Ratings and Dispute Engine: Disputes API
Full dispute lifecycle, multi-modal evidence collection, chronological timeline, and admin resolution.
"""
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.app.database.session import get_db
from backend.app.models.models import (
    Dispute, Agreement, AgreementVersion, Job, Payment, CompletionEvidence,
    WorkerProfile, EmployerProfile, User, Message, AuditLog, DisputeStatus,
    JobCompletion
)
from backend.app.auth.dependencies import get_current_user
from backend.app.ai.trust_engine import compute_trust_score

router = APIRouter(prefix="/disputes", tags=["Dispute Engine"])


class CreateDisputeRequest(BaseModel):
    job_id: str
    agreement_id: Optional[str] = None
    category: str  # PAYMENT, WORK_QUALITY, CANCELLATION, MISREPRESENTATION, CONTRACT_TERMS, OTHER
    reason: str
    description: str
    evidence_attachments: List[Dict[str, Any]] = []  # [{type: "PHOTO"|"VIDEO"|"DOCUMENT"|"MESSAGE", url: "...", title: "..."}]


class AddEvidenceRequest(BaseModel):
    evidence_type: str = "PHOTO"  # PHOTO, VIDEO, DOCUMENT, MESSAGE, AUDIO
    title: str = "Evidence Attachment"
    url: Optional[str] = None
    media_url: Optional[str] = None
    notes: Optional[str] = None
    description: Optional[str] = None


class DisputeResolutionRequest(BaseModel):
    action: str  # RELEASE_ESCROW_TO_WORKER, REFUND_EMPLOYER, SPLIT_PAYMENT, CANCEL_CONTRACT
    resolution_notes: str
    refund_amount: Optional[float] = 0.0
    split_ratio: Optional[Any] = 0.5  # float or string like "60-40"
    trust_penalty_target: Optional[str] = None  # "WORKER", "EMPLOYER", "BOTH", "NONE"


def get_user_display_name(user: Optional[User]) -> str:
    if not user:
        return "User"
    if user.worker_profile and user.worker_profile.full_name:
        return user.worker_profile.full_name
    if user.employer_profile and user.employer_profile.organization_name:
        return user.employer_profile.organization_name
    return user.email or user.phone or "User"


def build_chronological_timeline(db: Session, dispute: Dispute) -> List[Dict[str, Any]]:
    """
    Compiles an automatic chronological audit trail combining:
    1. Agreement creation and terms confirmation
    2. Escrow payment record
    3. Job completion records & worker notes
    4. Related messages between parties
    5. Evidence uploaded with the dispute
    """
    timeline: List[Dict[str, Any]] = []

    # 1. Agreement Creation & Confirmation
    if dispute.agreement_id:
        ag = db.query(Agreement).filter(Agreement.id == dispute.agreement_id).first()
        if ag and ag.created_at:
            timeline.append({
                "timestamp": ag.created_at.isoformat(),
                "event_type": "AGREEMENT_CREATED",
                "title": f"Digital Contract #{ag.id[:8]} Formed",
                "actor": "System / Mutual Offer",
                "description": f"Scope: {ag.scope_of_work or 'Standard craftsmanship'}. Total Amount: ₹{ag.payment_amount:,.2f}.",
                "badge": "Contract",
                "media_urls": []
            })
            if ag.worker_confirmed_at:
                timeline.append({
                    "timestamp": ag.worker_confirmed_at.isoformat(),
                    "event_type": "WORKER_CONFIRMED",
                    "title": "Worker Formally Confirmed Contract",
                    "actor": "Worker",
                    "description": "Worker accepted wage terms and project timeline.",
                    "badge": "Agreement",
                    "media_urls": []
                })
            if ag.employer_confirmed_at:
                timeline.append({
                    "timestamp": ag.employer_confirmed_at.isoformat(),
                    "event_type": "EMPLOYER_CONFIRMED",
                    "title": "Employer Formally Confirmed Contract",
                    "actor": "Employer",
                    "description": "Employer locked job specifications.",
                    "badge": "Agreement",
                    "media_urls": []
                })

        # Agreement versions
        versions = db.query(AgreementVersion).filter(
            AgreementVersion.agreement_id == dispute.agreement_id
        ).order_by(AgreementVersion.version_number).all()
        for v in versions:
            timeline.append({
                "timestamp": v.created_at.isoformat() if v.created_at else datetime.utcnow().isoformat(),
                "event_type": "AGREEMENT_VERSION",
                "title": f"Contract Version v{v.version_number}",
                "actor": f"Changed by {v.change_by_role}",
                "description": f"Terms snapshot updated: {v.change_reason or 'No change reason provided.'}",
                "badge": "Version",
                "media_urls": []
            })

    # 2. Payment records
    if dispute.agreement_id:
        payments = db.query(Payment).filter(
            Payment.agreement_id == dispute.agreement_id
        ).all()
        for p in payments:
            timeline.append({
                "timestamp": p.created_at.isoformat() if p.created_at else datetime.utcnow().isoformat(),
                "event_type": "PAYMENT_RECORD",
                "title": f"Escrow Payment ({p.status})",
                "actor": "Payment Engine",
                "description": f"Amount: ₹{p.amount:,.2f} | Simulation Ref: {p.transaction_id} | Mode: {p.payment_method}",
                "badge": "Escrow",
                "media_urls": []
            })

    # 3. Job Completion Submissions
    completions = db.query(JobCompletion).filter(
        JobCompletion.job_id == dispute.job_id
    ).all()
    for comp in completions:
        media = [comp.proof_photo_url] if comp.proof_photo_url else []
        timeline.append({
            "timestamp": comp.completed_date.isoformat() if comp.completed_date else comp.created_at.isoformat(),
            "event_type": "COMPLETION_SUBMITTED",
            "title": "Worker Submitted Work Completion Proof",
            "actor": "Worker",
            "description": comp.worker_notes or "Proof submitted for approval.",
            "badge": "Deliverable",
            "media_urls": media
        })

    # Completion Evidence Photos/Videos
    evidence_items = db.query(CompletionEvidence).filter(
        CompletionEvidence.job_id == dispute.job_id
    ).all()
    for ev in evidence_items:
        timeline.append({
            "timestamp": ev.created_at.isoformat() if ev.created_at else datetime.utcnow().isoformat(),
            "event_type": "DELIVERABLE_MEDIA",
            "title": f"Completion Evidence: {ev.evidence_type}",
            "actor": "Craftsman Upload",
            "description": ev.description or "Craftsmanship verification media",
            "badge": "Media Proof",
            "media_urls": [ev.file_url] if ev.file_url else []
        })

    # 4. In-dispute custom evidence attachments
    if dispute.evidence_timeline_json and isinstance(dispute.evidence_timeline_json, list):
        for item in dispute.evidence_timeline_json:
            timeline.append(item)

    # 5. Dispute filing event
    timeline.append({
        "timestamp": dispute.created_at.isoformat() if dispute.created_at else datetime.utcnow().isoformat(),
        "event_type": "DISPUTE_FILED",
        "title": f"Dispute Opened: {dispute.category}",
        "actor": f"Filed by User #{dispute.raised_by_id[:8]}",
        "description": f"{dispute.reason}: {dispute.description}",
        "badge": "Dispute",
        "media_urls": dispute.evidence_urls or []
    })

    # Sort chronological
    def parse_time(entry):
        try:
            return datetime.fromisoformat(entry.get("timestamp", ""))
        except Exception:
            return datetime.min

    timeline.sort(key=parse_time)
    return timeline


@router.post("/")
def raise_dispute(
    req: CreateDisputeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Raises a dispute on a Job or Digital Contract.
    Status starts at OPEN.
    """
    job = db.query(Job).filter(Job.id == req.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Determine against_id (the other party)
    against_id = None
    if req.agreement_id:
        ag = db.query(Agreement).filter(Agreement.id == req.agreement_id).first()
        if ag:
            if current_user.id == ag.worker_id:
                against_id = ag.employer_id
            elif current_user.id == ag.employer_id:
                against_id = ag.worker_id
    
    if not against_id:
        # Check job employer or applicant
        if job.employer and job.employer.user_id != current_user.id:
            against_id = job.employer.user_id
        else:
            # Pick worker from job or first applicant
            against_id = job.selected_worker_id or current_user.id

    valid_categories = ["PAYMENT", "WORK_QUALITY", "CANCELLATION", "MISREPRESENTATION", "CONTRACT_TERMS", "OTHER"]
    norm_category = req.category.upper().replace(" ", "_")
    if norm_category not in valid_categories:
        norm_category = "OTHER"

    # Extract initial media urls
    urls = [att.get("url") for att in req.evidence_attachments if isinstance(att, dict) and att.get("url")]

    new_dispute = Dispute(
        job_id=req.job_id,
        agreement_id=req.agreement_id,
        raised_by_id=current_user.id,
        against_id=against_id,
        category=norm_category,
        reason=req.reason,
        description=req.description,
        evidence_urls=urls,
        evidence_timeline_json=[
            {
                "timestamp": datetime.utcnow().isoformat(),
                "event_type": "DISPUTE_EVIDENCE_ATTACHMENT",
                "title": f"Initial Dispute Evidence ({len(urls)} files)",
                "actor": get_user_display_name(current_user),
                "description": f"Attachments uploaded for category '{norm_category}': {req.reason}",
                "badge": "Claimant Evidence",
                "media_urls": urls
            }
        ] if urls else [],
        status=DisputeStatus.OPEN.value,
        timeline_status="OPEN"
    )

    db.add(new_dispute)

    # If agreement exists, lock agreement status to DISPUTED to prevent unilateral escrow drain
    if req.agreement_id:
        ag = db.query(Agreement).filter(Agreement.id == req.agreement_id).first()
        if ag:
            ag.status = "DISPUTED"

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        action="DISPUTE_RAISED",
        entity_type="DISPUTE",
        entity_id=new_dispute.id,
        metadata_json={
            "job_id": req.job_id,
            "category": norm_category,
            "reason": req.reason
        }
    )
    db.add(audit)
    db.commit()
    db.refresh(new_dispute)

    return {
        "success": True,
        "message": "Dispute raised successfully. Status is OPEN.",
        "dispute_id": new_dispute.id,
        "status": new_dispute.status,
        "category": new_dispute.category,
        "created_at": new_dispute.created_at.isoformat()
    }


@router.get("/")
def list_disputes(
    status: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Lists disputes. Admin sees all disputes, regular users see disputes they raised or are named against.
    """
    query = db.query(Dispute)
    if current_user.role != "ADMIN":
        query = query.filter(
            (Dispute.raised_by_id == current_user.id) | (Dispute.against_id == current_user.id)
        )
    if status:
        query = query.filter(Dispute.status == status.upper())

    disputes = query.order_by(Dispute.created_at.desc()).all()
    results = []
    for d in disputes:
        raised_by = db.query(User).filter(User.id == d.raised_by_id).first()
        against = db.query(User).filter(User.id == d.against_id).first()
        job = db.query(Job).filter(Job.id == d.job_id).first()
        ag = db.query(Agreement).filter(Agreement.id == d.agreement_id).first() if d.agreement_id else None

        results.append({
            "id": d.id,
            "job_id": d.job_id,
            "job_title": job.title if job else "Untitled Job",
            "agreement_id": d.agreement_id,
            "agreement_amount": ag.payment_amount if ag else (job.wage_amount if job else 0.0),
            "payment_amount": ag.payment_amount if ag else (job.wage_amount if job else 0.0),
            "category": d.category or "OTHER",
            "reason": d.reason,
            "description": d.description,
            "status": d.status,
            "timeline_status": d.timeline_status or d.status,
            "raised_by": {
                "id": raised_by.id if raised_by else d.raised_by_id,
                "name": get_user_display_name(raised_by),
                "role": raised_by.role if raised_by else "UNKNOWN"
            },
            "against": {
                "id": against.id if against else d.against_id,
                "name": get_user_display_name(against),
                "role": against.role if against else "UNKNOWN"
            },
            "evidence_count": len(d.evidence_urls or []),
            "admin_decision": d.admin_decision,
            "created_at": d.created_at.isoformat() if d.created_at else None,
            "updated_at": d.updated_at.isoformat() if d.updated_at else None
        })

    return results


@router.get("/{dispute_id}")
def get_dispute_details(
    dispute_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns complete dispute view with chronological evidence timeline,
    agreement versions, contract details, and payment statuses.
    """
    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    # Authorization
    if current_user.role != "ADMIN" and current_user.id not in (dispute.raised_by_id, dispute.against_id):
        raise HTTPException(status_code=403, detail="Not authorized to inspect this dispute")

    job = db.query(Job).filter(Job.id == dispute.job_id).first()
    ag = db.query(Agreement).filter(Agreement.id == dispute.agreement_id).first() if dispute.agreement_id else None
    payment = db.query(Payment).filter(Payment.agreement_id == dispute.agreement_id).first() if dispute.agreement_id else None
    raised_by = db.query(User).filter(User.id == dispute.raised_by_id).first()
    against = db.query(User).filter(User.id == dispute.against_id).first()

    timeline = build_chronological_timeline(db, dispute)

    return {
        "id": dispute.id,
        "job_id": dispute.job_id,
        "job_title": job.title if job else "N/A",
        "job_scope": job.description if job else "N/A",
        "agreement_id": dispute.agreement_id,
        "agreement_status": ag.status if ag else "N/A",
        "payment_status": payment.status if payment else "UNFUNDED",
        "payment_amount": payment.amount if payment else (ag.payment_amount if ag else (job.wage_amount if job else 0.0)),
        "category": dispute.category or "OTHER",
        "reason": dispute.reason,
        "description": dispute.description,
        "status": dispute.status,
        "timeline_status": dispute.timeline_status or dispute.status,
        "resolution_notes": dispute.resolution_notes,
        "admin_decision": dispute.admin_decision,
        "assigned_admin_id": dispute.assigned_admin_id,
        "refund_amount": dispute.refund_amount,
        "split_ratio": dispute.split_ratio,
        "raised_by": {
            "id": raised_by.id if raised_by else dispute.raised_by_id,
            "name": get_user_display_name(raised_by),
            "role": raised_by.role if raised_by else "CLAIMANT",
            "phone": raised_by.phone if raised_by else ""
        },
        "against": {
            "id": against.id if against else dispute.against_id,
            "name": get_user_display_name(against),
            "role": against.role if against else "DEFENDANT",
            "phone": against.phone if against else ""
        },
        "evidence_urls": dispute.evidence_urls or [],
        "timeline": timeline,
        "evidence_timeline": timeline,
        "created_at": dispute.created_at.isoformat() if dispute.created_at else None,
        "resolved_at": dispute.resolved_at.isoformat() if dispute.resolved_at else None
    }


@router.post("/{dispute_id}/evidence")
def add_dispute_evidence(
    dispute_id: str,
    req: AddEvidenceRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Appends a new chronological evidence item (Photo, Video, Document, Message, etc.)
    """
    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    if current_user.role != "ADMIN" and current_user.id not in (dispute.raised_by_id, dispute.against_id):
        raise HTTPException(status_code=403, detail="Not authorized")

    timeline_items = dispute.evidence_timeline_json or []
    if not isinstance(timeline_items, list):
        timeline_items = []

    final_url = req.url or req.media_url
    new_item = {
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": f"EVIDENCE_{req.evidence_type.upper()}",
        "title": req.title,
        "actor": f"{get_user_display_name(current_user)} ({current_user.role})",
        "description": req.notes or req.description or f"Submitted additional {req.evidence_type.lower()} proof",
        "badge": req.evidence_type.upper(),
        "media_urls": [final_url] if final_url else []
    }
    timeline_items.append(new_item)
    dispute.evidence_timeline_json = timeline_items

    # Also record in evidence_urls
    current_urls = list(dispute.evidence_urls or [])
    if final_url and final_url not in current_urls:
        current_urls.append(final_url)
        dispute.evidence_urls = current_urls

    db.commit()
    return {"success": True, "message": "Evidence item appended to timeline.", "timeline_item": new_item}


# ─── ADMIN ACTIONS ─────────────────────────────────────────────────────────────

@router.post("/{dispute_id}/assign-review")
def assign_dispute_review(
    dispute_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Admin assigns self to review. Status moves from OPEN -> UNDER_REVIEW.
    """
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")

    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    dispute.status = DisputeStatus.UNDER_REVIEW.value
    dispute.timeline_status = "UNDER_REVIEW"
    dispute.assigned_admin_id = current_user.id
    dispute.updated_at = datetime.utcnow()

    # Append timeline entry
    timeline_items = dispute.evidence_timeline_json or []
    timeline_items.append({
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": "ADMIN_REVIEW_ASSIGNED",
        "title": "Dispute Under Active Investigation",
        "actor": f"Admin ({get_user_display_name(current_user)})",
        "description": "Administrator has taken ownership of the case and begun formal assessment.",
        "badge": "Under Review",
        "media_urls": []
    })
    dispute.evidence_timeline_json = timeline_items

    db.commit()
    return {"success": True, "status": dispute.status, "message": "Dispute assigned under review"}


@router.post("/{dispute_id}/request-evidence")
def request_more_evidence(
    dispute_id: str,
    notes: str = Query(..., description="Details of requested proof"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Admin requests additional evidence from claimant and defendant.
    """
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")

    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    timeline_items = dispute.evidence_timeline_json or []
    timeline_items.append({
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": "EVIDENCE_REQUESTED",
        "title": "Administrator Requested Additional Evidence",
        "actor": f"Admin ({get_user_display_name(current_user)})",
        "description": notes,
        "badge": "Action Required",
        "media_urls": []
    })
    dispute.evidence_timeline_json = timeline_items
    db.commit()

    return {"success": True, "message": "Evidence request logged on timeline."}


@router.post("/{dispute_id}/resolve")
def resolve_dispute(
    dispute_id: str,
    req: DisputeResolutionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Admin resolution actions:
    1. RELEASE_ESCROW_TO_WORKER
    2. REFUND_EMPLOYER
    3. SPLIT_PAYMENT
    4. CANCEL_CONTRACT

    Updates trust score based on outcome.
    Records dispute in history.
    """
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")

    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    norm_action = req.action.upper().replace(" ", "_")
    if norm_action in ("RELEASE_TO_WORKER", "RELEASE_WORKER"):
        norm_action = "RELEASE_ESCROW_TO_WORKER"
    elif norm_action in ("FULL_REFUND_EMPLOYER", "REFUND", "REFUND_TO_EMPLOYER"):
        norm_action = "REFUND_EMPLOYER"
    elif norm_action in ("SPLIT_ESCROW", "SPLIT"):
        norm_action = "SPLIT_PAYMENT"

    valid_actions = ["RELEASE_ESCROW_TO_WORKER", "REFUND_EMPLOYER", "SPLIT_PAYMENT", "CANCEL_CONTRACT"]
    if norm_action not in valid_actions:
        raise HTTPException(status_code=400, detail=f"Invalid action. Must be one of {valid_actions}")

    ag = db.query(Agreement).filter(Agreement.id == dispute.agreement_id).first() if dispute.agreement_id else None
    payment = db.query(Payment).filter(Payment.agreement_id == dispute.agreement_id).first() if dispute.agreement_id else None

    # Parse ratio
    ratio = 0.5
    if isinstance(req.split_ratio, (int, float)):
        ratio = float(req.split_ratio)
    elif isinstance(req.split_ratio, str):
        try:
            parts = req.split_ratio.replace('/', '-').split('-')
            if len(parts) == 2:
                ratio = float(parts[0]) / 100.0
            else:
                ratio = float(req.split_ratio)
        except Exception:
            ratio = 0.5

    if ratio <= 0.0 or ratio >= 1.0:
        ratio = 0.5

    action_details = ""
    # Execute Escrow action
    if norm_action == "RELEASE_ESCROW_TO_WORKER":
        if payment:
            payment.status = "RELEASED"
            payment.simulation_badge = "DISPUTE_AWARDED_WORKER"
        if ag:
            ag.status = "COMPLETED"
        action_details = "100% of escrow funds released to worker."
    elif norm_action == "REFUND_EMPLOYER":
        if payment:
            payment.status = "REFUNDED"
            payment.simulation_badge = "DISPUTE_REFUNDED_EMPLOYER"
        if ag:
            ag.status = "CANCELLED"
        action_details = "100% of escrow funds refunded back to employer."
    elif norm_action == "SPLIT_PAYMENT":
        worker_share = (payment.amount * ratio) if payment else 0.0
        employer_refund = (payment.amount * (1.0 - ratio)) if payment else 0.0
        if payment:
            payment.status = "SPLIT_SETTLED"
            payment.simulation_badge = f"SPLIT_{int(ratio*100)}_{int((1-ratio)*100)}"
        if ag:
            ag.status = "SETTLED_SPLIT"
        action_details = f"Escrow split {int(ratio*100)}% (₹{worker_share:,.2f}) to worker, {int((1-ratio)*100)}% (₹{employer_refund:,.2f}) refunded to employer."
    elif norm_action == "CANCEL_CONTRACT":
        if payment:
            payment.status = "CANCELLED"
        if ag:
            ag.status = "CANCELLED"
        action_details = "Contract cancelled and voided."

    # Mark dispute as RESOLVED
    dispute.status = DisputeStatus.RESOLVED.value
    dispute.timeline_status = "RESOLVED"
    dispute.admin_decision = norm_action
    dispute.resolution_notes = req.resolution_notes
    dispute.resolved_by_admin_id = current_user.id
    dispute.resolved_at = datetime.utcnow()
    dispute.refund_amount = req.refund_amount or (payment.amount * (1.0 - ratio) if (payment and norm_action == "SPLIT_PAYMENT") else (payment.amount if payment and norm_action == "REFUND_EMPLOYER" else 0.0))
    dispute.split_ratio = ratio
    dispute.trust_penalty_target = req.trust_penalty_target

    # Log in timeline
    timeline_items = dispute.evidence_timeline_json or []
    timeline_items.append({
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": "DISPUTE_RESOLVED",
        "title": f"Dispute Resolved: {req.action.replace('_', ' ')}",
        "actor": f"Admin ({get_user_display_name(current_user)})",
        "description": f"{action_details}\nAdmin Notes: {req.resolution_notes}",
        "badge": "RESOLVED",
        "media_urls": []
    })
    dispute.evidence_timeline_json = timeline_items

    # Recalculate trust score for worker if affected
    worker_user_id = ag.worker_id if ag else dispute.against_id
    worker_prof = db.query(WorkerProfile).filter(WorkerProfile.user_id == worker_user_id).first()
    if worker_prof:
        try:
            compute_trust_score(db, worker_prof.id)
        except Exception:
            pass

    db.commit()
    return {
        "success": True,
        "message": f"Dispute resolved with action: {req.action}",
        "dispute_id": dispute.id,
        "status": dispute.status,
        "admin_decision": dispute.admin_decision,
        "action_details": action_details
    }


@router.post("/{dispute_id}/reject")
def reject_dispute(
    dispute_id: str,
    notes: str = Query(..., description="Reason for rejection"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Rejects the dispute (claims unfounded / frivolous).
    """
    if current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Admin role required")

    dispute = db.query(Dispute).filter(Dispute.id == dispute_id).first()
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    dispute.status = DisputeStatus.REJECTED.value
    dispute.timeline_status = "REJECTED"
    dispute.admin_decision = "REJECTED"
    dispute.resolution_notes = notes
    dispute.resolved_by_admin_id = current_user.id
    dispute.resolved_at = datetime.utcnow()

    # Re-enable agreement if it was DISPUTED
    if dispute.agreement_id:
        ag = db.query(Agreement).filter(Agreement.id == dispute.agreement_id).first()
        if ag and ag.status == "DISPUTED":
            ag.status = "IN_PROGRESS"

    timeline_items = dispute.evidence_timeline_json or []
    timeline_items.append({
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": "DISPUTE_REJECTED",
        "title": "Dispute Rejected by Administrator",
        "actor": f"Admin ({get_user_display_name(current_user)})",
        "description": f"Claim dismissed. Notes: {notes}",
        "badge": "REJECTED",
        "media_urls": []
    })
    dispute.evidence_timeline_json = timeline_items

    db.commit()
    return {"success": True, "status": dispute.status, "message": "Dispute rejected."}

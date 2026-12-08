from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Evidence, WorkerProfile, AssessmentAnswer
from backend.app.schemas.schemas import EvidenceResponse
from backend.app.auth.dependencies import get_current_worker
from backend.app.services.storage import storage_service
from backend.app.services.audit_service import create_audit_log
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import VerificationStatus, EvidenceType

router = APIRouter(prefix="/evidence", tags=["Evidence & Portfolios"])

@router.post("/upload", response_model=EvidenceResponse)
async def upload_evidence(
    file: UploadFile = File(...),
    type: str = Form(EvidenceType.WORK_PHOTO.value),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    skill_id: Optional[str] = Form(None),
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    # Save file and calculate SHA256 hash
    folder = "evidence" if type != EvidenceType.ID_PROOF.value else "identity"
    file_url, file_path, file_hash, file_size = await storage_service.save_file(file, folder=folder)

    # Anomaly signal check: check if file_hash exists across multiple workers
    existing_duplicate = db.query(Evidence).filter(
        Evidence.file_hash == file_hash,
        Evidence.worker_id != worker.id
    ).first()

    ai_flagged = False
    ai_note = None
    if existing_duplicate:
        ai_flagged = True
        ai_note = "AI flagged this submission for human review: Identical digital fingerprint/hash detected from another profile."

    evidence = Evidence(
        worker_id=worker.id,
        skill_id=skill_id,
        type=type,
        title=title,
        description=description,
        file_path=file_path,
        file_url=file_url,
        file_type=file.content_type or "application/octet-stream",
        file_size_bytes=file_size,
        file_hash=file_hash,
        status=VerificationStatus.PENDING.value if not ai_flagged else VerificationStatus.REQUIRES_REVIEW.value,
        ai_flagged_for_review=ai_flagged,
        ai_anomaly_note=ai_note,
        submitted_at=datetime.utcnow()
    )
    db.add(evidence)

    # If identity proof uploaded, update worker profile status
    if type == EvidenceType.ID_PROOF.value or type == EvidenceType.GOVERNMENT_ID.value:
        worker.id_proof_status = VerificationStatus.UNDER_REVIEW.value
        worker.id_proof_type = "Simulated Government ID"
        worker.id_proof_number_masked = f"XXXX-XXXX-{file_hash[:4].upper()}"

    db.commit()
    db.refresh(evidence)

    # Recalculate trust score
    compute_trust_score(db, worker.id)

    create_audit_log(
        db=db,
        action="UPLOAD_EVIDENCE",
        entity_type="EVIDENCE",
        entity_id=evidence.id,
        actor_id=worker.user_id,
        metadata={"title": title, "type": type, "ai_flagged": ai_flagged}
    )

    return evidence

@router.get("/list", response_model=List[EvidenceResponse])
def list_worker_evidence(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    return db.query(Evidence).filter(
        Evidence.worker_id == worker.id
    ).order_by(Evidence.submitted_at.desc()).all()

@router.get("/status-breakdown")
def get_verification_status_breakdown(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Returns visual status overview:
    IDENTITY, DOCUMENTS, WORK EVIDENCE, ASSESSMENT, HUMAN VERIFICATION
    """
    all_evidence = db.query(Evidence).filter(Evidence.worker_id == worker.id).all()
    verified_docs = [e for e in all_evidence if e.type == EvidenceType.CERTIFICATE.value and e.status == VerificationStatus.VERIFIED.value]
    total_docs = [e for e in all_evidence if e.type == EvidenceType.CERTIFICATE.value]

    work_photos = [e for e in all_evidence if e.type in [EvidenceType.WORK_PHOTO.value, EvidenceType.WORK_VIDEO.value, EvidenceType.PORTFOLIO.value]]
    verified_work = [e for e in work_photos if e.status == VerificationStatus.VERIFIED.value]
    under_review_work = [e for e in work_photos if e.status in [VerificationStatus.PENDING.value, VerificationStatus.UNDER_REVIEW.value]]

    assessment_answer = db.query(AssessmentAnswer).filter(
        AssessmentAnswer.worker_id == worker.id,
        AssessmentAnswer.passed == True
    ).first()

    human_verified = all(e.status == VerificationStatus.VERIFIED.value for e in all_evidence if all_evidence) and len(all_evidence) > 0

    return {
        "identity": {
            "title": "Identity Verification",
            "status": worker.id_proof_status,
            "badge": "Simulation" if worker.id_proof_status == VerificationStatus.VERIFIED.value else "Submitted",
            "detail": f"{worker.id_proof_type}: {worker.id_proof_number_masked or 'Pending'}",
            "simulation_notice": "Identity document submitted (Verification simulation demo)"
        },
        "documents": {
            "title": "Trade Certificates",
            "status": "VERIFIED" if len(verified_docs) > 0 else ("SUBMITTED" if len(total_docs) > 0 else "NOT_SUBMITTED"),
            "verified_count": len(verified_docs),
            "total_count": len(total_docs),
            "detail": f"{len(verified_docs)} of {len(total_docs)} certificates verified"
        },
        "work_evidence": {
            "title": "Work Evidence & Photos",
            "status": "VERIFIED" if len(verified_work) >= 2 else ("UNDER_REVIEW" if len(under_review_work) > 0 else "PENDING"),
            "verified_count": len(verified_work),
            "under_review_count": len(under_review_work),
            "total_count": len(work_photos),
            "detail": f"{len(verified_work)} verified, {len(under_review_work)} under review"
        },
        "assessment": {
            "title": "AI-Assisted Assessment",
            "status": "COMPLETED" if assessment_answer else "PENDING",
            "score": assessment_answer.score if assessment_answer else None,
            "detail": f"Score: {assessment_answer.score:.0f}%" if assessment_answer else "Trade quiz not taken yet"
        },
        "human_verification": {
            "title": "Admin Field Verification",
            "status": "VERIFIED" if human_verified else "PENDING",
            "detail": "Verified by NavAstitva Field Coordinator" if human_verified else "Pending human reviewer queue"
        }
    }

@router.delete("/{evidence_id}")
async def delete_evidence(
    evidence_id: str,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    ev = db.query(Evidence).filter(
        Evidence.id == evidence_id,
        Evidence.worker_id == worker.id
    ).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence item not found")

    await storage_service.delete_file(ev.file_path)
    db.delete(ev)
    db.commit()

    compute_trust_score(db, worker.id)

    return {"success": True, "message": "Evidence removed"}


@router.get("/access-history")
def get_worker_access_history(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    """
    Returns an audited history of employers or admins who accessed the worker's sensitive evidence or profile.
    """
    from backend.app.models.models import AccessAuditLog, User
    logs = db.query(AccessAuditLog).filter(
        AccessAuditLog.worker_id == worker.id
    ).order_by(AccessAuditLog.timestamp.desc()).limit(50).all()

    results = []
    for l in logs:
        viewer = db.query(User).filter(User.id == l.viewer_id).first() if l.viewer_id else None
        viewer_name = "System Administrator"
        if viewer:
            if viewer.employer_profile:
                viewer_name = viewer.employer_profile.organization_name
            elif viewer.worker_profile:
                viewer_name = viewer.worker_profile.full_name
            else:
                viewer_name = viewer.email or viewer.phone or "Platform User"

        results.append({
            "id": l.id,
            "viewer_id": l.viewer_id,
            "viewer_name": viewer_name,
            "viewer_role": viewer.role if viewer else "ADMIN",
            "resource_type": l.resource_type,
            "resource_id": l.resource_id,
            "purpose": l.purpose or "Profile / Evidence Verification",
            "timestamp": l.timestamp.isoformat() if l.timestamp else None
        })

    return results

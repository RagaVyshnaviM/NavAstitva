from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import PeerReference, WorkerProfile, User
from backend.app.schemas.schemas import PeerReferenceRequest, PeerReferenceResponse
from backend.app.auth.dependencies import get_current_worker, get_current_user
from backend.app.services.audit_service import create_audit_log
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import PeerReferenceStatus

router = APIRouter(prefix="/peer-references", tags=["Peer References & Endorsements"])

@router.post("/request", response_model=PeerReferenceResponse)
def request_peer_reference(
    req: PeerReferenceRequest,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    # Prevent self-vouching by phone check
    user = db.query(User).filter(User.id == worker.user_id).first()
    if user and user.phone == req.referee_phone:
        raise HTTPException(status_code=400, detail="Self-vouching is strictly prohibited.")

    # Check for duplicate active endorsement request
    duplicate = db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id,
        PeerReference.referee_phone == req.referee_phone,
        PeerReference.skill_endorsed == req.skill_endorsed,
        PeerReference.status.in_([PeerReferenceStatus.REQUESTED.value, PeerReferenceStatus.VERIFIED.value])
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=400,
            detail=f"An active endorsement request already exists for this referee and skill."
        )

    peer_ref = PeerReference(
        worker_id=worker.id,
        referee_name=req.referee_name,
        referee_phone=req.referee_phone,
        referee_relation=req.referee_relation,
        referee_village=req.referee_village or worker.village,
        skill_endorsed=req.skill_endorsed,
        rating=5,
        comment=req.comment or "Verified community craftsman",
        status=PeerReferenceStatus.REQUESTED.value,
        is_verified=False
    )
    db.add(peer_ref)
    db.commit()
    db.refresh(peer_ref)

    create_audit_log(
        db=db,
        action="REQUEST_PEER_REFERENCE",
        entity_type="PEER_REFERENCE",
        entity_id=peer_ref.id,
        actor_id=worker.user_id,
        metadata={"referee_name": req.referee_name, "skill": req.skill_endorsed}
    )

    return peer_ref

@router.get("/list", response_model=List[PeerReferenceResponse])
def list_peer_references(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    return db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id
    ).order_by(PeerReference.created_at.desc()).all()

@router.put("/{reference_id}/simulate-verify")
def simulate_verify_peer_reference(
    reference_id: str,
    comment: str = "I confirm this craftsman has excellent technical skills and integrity.",
    rating: int = 5,
    db: Session = Depends(get_db)
):
    """
    Demo simulation for verifying a peer endorsement (e.g. Village Sarpanch / Master Craftsman confirmation).
    """
    ref = db.query(PeerReference).filter(PeerReference.id == reference_id).first()
    if not ref:
        raise HTTPException(status_code=404, detail="Peer reference not found")

    ref.status = PeerReferenceStatus.VERIFIED.value
    ref.is_verified = True
    ref.comment = comment
    ref.rating = min(max(rating, 1), 5)
    db.commit()

    # Recalculate worker trust score
    compute_trust_score(db, ref.worker_id)

    create_audit_log(
        db=db,
        action="VERIFY_PEER_REFERENCE",
        entity_type="PEER_REFERENCE",
        entity_id=ref.id,
        actor_id=None,
        metadata={"referee": ref.referee_name, "status": "VERIFIED"}
    )

    return {"success": True, "message": "Peer endorsement verified and Trust Score updated."}

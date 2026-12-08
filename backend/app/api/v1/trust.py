from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import (
    User, WorkerProfile, TrustScore, WorkHistory, Evidence, PeerReference, AssessmentAnswer, Rating
)
from backend.app.schemas.schemas import TrustScoreResponse, TrustCardResponse
from backend.app.auth.dependencies import get_current_worker, get_current_user
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import VerificationStatus, PeerReferenceStatus

router = APIRouter(prefix="/trust", tags=["Trust Score & Digital Card"])

@router.get("/score", response_model=TrustScoreResponse)
def get_trust_score(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    trust_rec = compute_trust_score(db, worker.id)
    return trust_rec

@router.post("/recalculate", response_model=TrustScoreResponse)
def recalculate_trust_score(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    trust_rec = compute_trust_score(db, worker.id)
    return trust_rec

@router.get("/trust-card", response_model=TrustCardResponse)
def get_trust_card(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    trust_rec = compute_trust_score(db, worker.id)

    completed_jobs = db.query(WorkHistory).filter(
        WorkHistory.worker_id == worker.id,
        WorkHistory.verified == True
    ).count()

    ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
    avg_rating = sum(r.score for r in ratings) / len(ratings) if ratings else 0.0

    verified_docs_count = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).count()

    verified_peers_count = db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id,
        PeerReference.status == PeerReferenceStatus.VERIFIED.value
    ).count()

    assessment_passed = db.query(AssessmentAnswer).filter(
        AssessmentAnswer.worker_id == worker.id,
        AssessmentAnswer.passed == True
    ).first() is not None

    # Get skills
    skills_list = [ws.skill.name if ws.skill else ws.custom_skill_name for ws in worker.skills] if worker.skills else []
    if worker.primary_trade and worker.primary_trade not in skills_list:
        skills_list.insert(0, worker.primary_trade)

    return TrustCardResponse(
        worker_name=worker.full_name,
        worker_id=f"NAV-{worker.id[:8].upper()}",
        primary_skills=skills_list or ["General Technical Craftsman"],
        experience_years=worker.experience_years or 2,
        village_district=f"{worker.village or 'Rural'}, {worker.district or 'District'}",
        state=worker.state or "India",
        verification_status=worker.id_proof_status,
        trust_score=trust_rec.overall_score,
        badge_level=trust_rec.badge_level,
        completed_jobs_count=completed_jobs,
        average_rating=round(avg_rating, 1),
        knowledge_verified=assessment_passed,
        documents_verified_count=verified_docs_count,
        peer_references_count=verified_peers_count,
        work_history_verified_count=completed_jobs,
        member_since=worker.created_at.strftime("%B %Y"),
        simulation_notice="AI-assisted, human-verifiable profile"
    )

@router.get("/card/{worker_id}", response_model=TrustCardResponse)
def get_public_trust_card(
    worker_id: str,
    db: Session = Depends(get_db)
):
    """
    Public / Employer view of a worker's Trust Card (strictly sanitized, zero Aadhaar/bank data).
    """
    worker = db.query(WorkerProfile).filter(
        (WorkerProfile.id == worker_id) | (WorkerProfile.user_id == worker_id)
    ).first()
    if not worker:
        raise HTTPException(status_code=404, detail="Worker profile not found")

    trust_rec = compute_trust_score(db, worker.id)
    completed_jobs = db.query(WorkHistory).filter(
        WorkHistory.worker_id == worker.id,
        WorkHistory.verified == True
    ).count()

    ratings = db.query(Rating).filter(Rating.ratee_id == worker.user_id).all()
    avg_rating = sum(r.score for r in ratings) / len(ratings) if ratings else 0.0

    verified_docs_count = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.status == VerificationStatus.VERIFIED.value
    ).count()

    verified_peers_count = db.query(PeerReference).filter(
        PeerReference.worker_id == worker.id,
        PeerReference.status == PeerReferenceStatus.VERIFIED.value
    ).count()

    assessment_passed = db.query(AssessmentAnswer).filter(
        AssessmentAnswer.worker_id == worker.id,
        AssessmentAnswer.passed == True
    ).first() is not None

    skills_list = [ws.skill.name if ws.skill else ws.custom_skill_name for ws in worker.skills] if worker.skills else []
    if worker.primary_trade and worker.primary_trade not in skills_list:
        skills_list.insert(0, worker.primary_trade)

    return TrustCardResponse(
        worker_name=worker.full_name,
        worker_id=f"NAV-{worker.id[:8].upper()}",
        primary_skills=skills_list or ["General Technical Craftsman"],
        experience_years=worker.experience_years or 2,
        village_district=f"{worker.village or 'Rural'}, {worker.district or 'District'}",
        state=worker.state or "India",
        verification_status=worker.id_proof_status,
        trust_score=trust_rec.overall_score,
        badge_level=trust_rec.badge_level,
        completed_jobs_count=completed_jobs,
        average_rating=round(avg_rating, 1),
        knowledge_verified=assessment_passed,
        documents_verified_count=verified_docs_count,
        peer_references_count=verified_peers_count,
        work_history_verified_count=completed_jobs,
        member_since=worker.created_at.strftime("%B %Y"),
        simulation_notice="AI-assisted, human-verifiable profile"
    )

@router.get("/explain")
def get_trust_explanation(
    user_id: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Explainable Trust Score Breakdown across:
    1. Skill Assessment
    2. Completed Jobs
    3. On-Time Delivery
    4. Rating Average
    5. Dispute History
    6. Verification Level
    """
    from backend.app.ai.trust_engine import explain_trust_score
    target_id = user_id if (user_id and current_user.role == "ADMIN") else current_user.id
    return explain_trust_score(db, target_id)


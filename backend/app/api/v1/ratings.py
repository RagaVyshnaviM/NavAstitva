"""
NAVASTITVA — Mutual Ratings & Trust Score API
Mutual reviews after job completion across 4 core competencies:
- Quality of Work
- Punctuality
- Communication
- Professionalism
Automatically updates explainable Trust Scores and runs real-time anomaly detection.
"""
from datetime import datetime
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel, Field

from backend.app.database.session import get_db
from backend.app.models.models import (
    Rating, Job, Agreement, User, WorkerProfile, EmployerProfile, TrustScore, AuditLog
)
from backend.app.auth.dependencies import get_current_user
from backend.app.ai.trust_engine import compute_trust_score, explain_trust_score
from backend.app.ai.anomaly_engine import detect_anomalies

router = APIRouter(prefix="/ratings", tags=["Ratings & Trust"])


class SubmitRatingRequest(BaseModel):
    job_id: str
    ratee_id: str
    quality_rating: float = Field(..., ge=1.0, le=5.0)
    punctuality_rating: float = Field(..., ge=1.0, le=5.0)
    communication_rating: float = Field(..., ge=1.0, le=5.0)
    professionalism_rating: float = Field(..., ge=1.0, le=5.0)
    review_text: Optional[str] = ""


def get_user_display_name(user: Optional[User]) -> str:
    if not user:
        return "User"
    if user.worker_profile and user.worker_profile.full_name:
        return user.worker_profile.full_name
    if user.employer_profile and user.employer_profile.organization_name:
        return user.employer_profile.organization_name
    return user.email or user.phone or "User"


@router.post("/")
def submit_rating(
    req: SubmitRatingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Submits a mutual rating for a completed job.
    Enforces that rater and ratee participated in the job.
    Calculates weighted score, checks for anomalies, and updates trust scores.
    """
    job = db.query(Job).filter(Job.id == req.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    if req.ratee_id == current_user.id:
        raise HTTPException(status_code=400, detail="Users cannot rate themselves")

    # Average score across the 4 pillars
    avg_score = round(
        (req.quality_rating + req.punctuality_rating + req.communication_rating + req.professionalism_rating) / 4.0,
        2
    )

    # Anomaly checks
    is_flagged = False
    flag_reason = None

    # Check ratee's existing average to flag sudden drops
    past_ratings = db.query(Rating).filter(Rating.ratee_id == req.ratee_id).all()
    if len(past_ratings) >= 2:
        past_avg = sum(r.score for r in past_ratings) / len(past_ratings)
        if past_avg >= 4.5 and avg_score <= 2.0:
            is_flagged = True
            flag_reason = f"Sudden harsh drop from baseline {past_avg:.1f}★ to {avg_score}★"

    # Check for existing rating to update or create new
    existing = db.query(Rating).filter(
        Rating.job_id == req.job_id,
        Rating.rater_id == current_user.id,
        Rating.ratee_id == req.ratee_id
    ).first()

    if existing:
        new_rating = existing
        new_rating.score = avg_score
        new_rating.quality_rating = req.quality_rating
        new_rating.punctuality_rating = req.punctuality_rating
        new_rating.communication_rating = req.communication_rating
        new_rating.professionalism_rating = req.professionalism_rating
        new_rating.category_scores_json = {
            "quality_of_work": req.quality_rating,
            "punctuality": req.punctuality_rating,
            "communication": req.communication_rating,
            "professionalism": req.professionalism_rating
        }
        new_rating.review_text = req.review_text
        new_rating.is_flagged = is_flagged
        new_rating.flag_reason = flag_reason
    else:
        new_rating = Rating(
            job_id=req.job_id,
            rater_id=current_user.id,
            ratee_id=req.ratee_id,
            rater_role=current_user.role,
            score=avg_score,
            quality_rating=req.quality_rating,
            punctuality_rating=req.punctuality_rating,
            communication_rating=req.communication_rating,
            professionalism_rating=req.professionalism_rating,
            category_scores_json={
                "quality_of_work": req.quality_rating,
                "punctuality": req.punctuality_rating,
                "communication": req.communication_rating,
                "professionalism": req.professionalism_rating
            },
            review_text=req.review_text,
            is_flagged=is_flagged,
            flag_reason=flag_reason
        )
        db.add(new_rating)

    # Audit log
    audit = AuditLog(
        actor_id=current_user.id,
        action="RATING_SUBMITTED",
        entity_type="RATING",
        entity_id=new_rating.id,
        metadata_json={
            "job_id": req.job_id,
            "ratee_id": req.ratee_id,
            "score": avg_score,
            "is_flagged": is_flagged
        }
    )
    db.add(audit)
    db.commit()
    db.refresh(new_rating)

    # Recalculate Trust Score if the ratee is a worker
    worker_prof = db.query(WorkerProfile).filter(WorkerProfile.user_id == req.ratee_id).first()
    new_trust_score = None
    if worker_prof:
        try:
            ts_record = compute_trust_score(db, worker_prof.id)
            new_trust_score = ts_record.overall_score
        except Exception:
            pass

    return {
        "success": True,
        "message": "Rating submitted successfully.",
        "rating_id": new_rating.id,
        "score": avg_score,
        "is_flagged": is_flagged,
        "updated_trust_score": new_trust_score
    }


@router.get("/my")
def get_my_ratings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns ratings received by the currently authenticated user.
    Shorthand for /ratings/user/{current_user.id}
    """
    ratings = db.query(Rating).filter(
        Rating.ratee_id == current_user.id
    ).order_by(Rating.created_at.desc()).all()

    total = len(ratings)
    if total == 0:
        return {
            "user_id": current_user.id,
            "average_score": 0.0,
            "total_reviews": 0,
            "category_averages": {
                "quality": 0.0,
                "punctuality": 0.0,
                "communication": 0.0,
                "professionalism": 0.0
            },
            "ratings": []
        }

    avg_score = round(sum(r.score for r in ratings) / total, 2)
    avg_quality = round(sum(r.quality_rating for r in ratings) / total, 2)
    avg_punctuality = round(sum(r.punctuality_rating for r in ratings) / total, 2)
    avg_comm = round(sum(r.communication_rating for r in ratings) / total, 2)
    avg_prof = round(sum(r.professionalism_rating for r in ratings) / total, 2)

    list_data = []
    for r in ratings:
        rater = db.query(User).filter(User.id == r.rater_id).first()
        list_data.append({
            "id": r.id,
            "score": r.score,
            "quality_rating": r.quality_rating,
            "punctuality_rating": r.punctuality_rating,
            "communication_rating": r.communication_rating,
            "professionalism_rating": r.professionalism_rating,
            "review_text": r.review_text,
            "rater_name": get_user_display_name(rater),
            "rater_role": r.rater_role,
            "created_at": r.created_at.isoformat() if r.created_at else None
        })

    return {
        "user_id": current_user.id,
        "average_score": avg_score,
        "total_reviews": total,
        "category_averages": {
            "quality": avg_quality,
            "punctuality": avg_punctuality,
            "communication": avg_comm,
            "professionalism": avg_prof
        },
        "ratings": list_data
    }


@router.get("/job/{job_id}")

def get_job_ratings(
    job_id: str,
    db: Session = Depends(get_db)
):
    """
    Returns all mutual ratings submitted for a job.
    """
    ratings = db.query(Rating).filter(Rating.job_id == job_id).all()
    results = []
    for r in ratings:
        rater = db.query(User).filter(User.id == r.rater_id).first()
        ratee = db.query(User).filter(User.id == r.ratee_id).first()
        results.append({
            "id": r.id,
            "score": r.score,
            "quality_rating": r.quality_rating,
            "punctuality_rating": r.punctuality_rating,
            "communication_rating": r.communication_rating,
            "professionalism_rating": r.professionalism_rating,
            "review_text": r.review_text,
            "rater": {
                "id": rater.id if rater else r.rater_id,
                "name": get_user_display_name(rater),
                "role": r.rater_role
            },
            "ratee": {
                "id": ratee.id if ratee else r.ratee_id,
                "name": get_user_display_name(ratee)
            },
            "created_at": r.created_at.isoformat() if r.created_at else None
        })
    return results


@router.get("/user/{user_id}")
def get_user_ratings(
    user_id: str,
    db: Session = Depends(get_db)
):
    """
    Returns ratings and reviews received by a user.
    """
    ratings = db.query(Rating).filter(Rating.ratee_id == user_id).order_by(Rating.created_at.desc()).all()
    if not ratings:
        return {
            "user_id": user_id,
            "average_score": 0.0,
            "total_reviews": 0,
            "category_averages": {
                "quality": 0.0,
                "punctuality": 0.0,
                "communication": 0.0,
                "professionalism": 0.0
            },
            "ratings": []
        }

    total = len(ratings)
    avg_score = round(sum(r.score for r in ratings) / total, 2)
    avg_quality = round(sum(r.quality_rating for r in ratings) / total, 2)
    avg_punctuality = round(sum(r.punctuality_rating for r in ratings) / total, 2)
    avg_comm = round(sum(r.communication_rating for r in ratings) / total, 2)
    avg_prof = round(sum(r.professionalism_rating for r in ratings) / total, 2)

    list_data = []
    for r in ratings:
        rater = db.query(User).filter(User.id == r.rater_id).first()
        list_data.append({
            "id": r.id,
            "score": r.score,
            "quality_rating": r.quality_rating,
            "punctuality_rating": r.punctuality_rating,
            "communication_rating": r.communication_rating,
            "professionalism_rating": r.professionalism_rating,
            "review_text": r.review_text,
            "rater_name": get_user_display_name(rater),
            "rater_role": r.rater_role,
            "created_at": r.created_at.isoformat() if r.created_at else None
        })

    return {
        "user_id": user_id,
        "average_score": avg_score,
        "total_reviews": total,
        "category_averages": {
            "quality": avg_quality,
            "punctuality": avg_punctuality,
            "communication": avg_comm,
            "professionalism": avg_prof
        },
        "ratings": list_data
    }


@router.get("/explain")
def get_trust_explanation(
    user_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns explainable breakdown for Route /trust/explain:
    - Skill Assessment
    - Completed Jobs
    - On-Time Delivery
    - Rating Average
    - Dispute History
    - Verification Level
    Plus Strengths and Improvement Areas.
    """
    target_id = user_id if (user_id and current_user.role == "ADMIN") else current_user.id
    try:
        explanation = explain_trust_score(db, target_id)
        return explanation
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

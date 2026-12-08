from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, desc

from backend.app.models.models import (
    User, WorkerProfile, EmployerProfile, Rating, Dispute,
    Job, Agreement, JobCompletion, DisputeStatus, Evidence
)

def get_user_name(user: Optional[User]) -> str:
    if not user:
        return "User"
    if user.worker_profile and user.worker_profile.full_name:
        return user.worker_profile.full_name
    if user.employer_profile and user.employer_profile.organization_name:
        return user.employer_profile.organization_name
    return user.email or user.phone or "User"


def detect_anomalies(db: Session, target_user_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Scans platform activity for behavioral anomalies:
    1. Sudden drop in rating
    2. Frequent disputes
    3. Suspicious high ratings (rating pump / bot reviews)
    4. Rapid job completions (fake job cycling)
    5. Collusion detection (circular hiring / mutual rating ring)
    """
    anomalies: List[Dict[str, Any]] = []

    # 1. Target user query or all users
    user_query = db.query(User)
    if target_user_id:
        user_query = user_query.filter(User.id == target_user_id)
    users = user_query.all()

    for user in users:
        # -------------------------------------------------------------
        # 1. Sudden drop in rating
        # -------------------------------------------------------------
        user_ratings = db.query(Rating).filter(
            Rating.ratee_id == user.id
        ).order_by(desc(Rating.created_at)).all()

        if len(user_ratings) >= 3:
            recent_2 = user_ratings[:2]
            older = user_ratings[2:]
            avg_recent = sum(r.score for r in recent_2) / len(recent_2)
            avg_older = sum(r.score for r in older) / len(older)
            drop = avg_older - avg_recent

            if drop >= 1.8:
                anomalies.append({
                    "id": f"anom-drop-{user.id}",
                    "user_id": user.id,
                    "user_name": get_user_name(user),
                    "role": user.role,
                    "anomaly_type": "SUDDEN_RATING_DROP",
                    "severity": "HIGH" if drop >= 2.5 else "MEDIUM",
                    "title": f"Sudden Rating Drop of {drop:.1f} stars",
                    "description": f"User had a baseline rating of {avg_older:.1f}★ across {len(older)} past jobs, but the last {len(recent_2)} jobs plummeted to {avg_recent:.1f}★.",
                    "metadata": {
                        "baseline_rating": round(avg_older, 2),
                        "recent_rating": round(avg_recent, 2),
                        "drop_amount": round(drop, 2)
                    },
                    "recommended_action": "Inspect recent job deliverables and message logs for grievance mediation.",
                    "detected_at": datetime.utcnow().isoformat()
                })

        # -------------------------------------------------------------
        # 2. Frequent disputes
        # -------------------------------------------------------------
        user_disputes = db.query(Dispute).filter(
            (Dispute.raised_by_id == user.id) | (Dispute.against_id == user.id)
        ).all()

        if len(user_disputes) >= 2:
            # Check disputes in last 30 days
            cutoff_30d = datetime.utcnow() - timedelta(days=30)
            recent_disputes = [d for d in user_disputes if d.created_at and d.created_at >= cutoff_30d]
            if len(recent_disputes) >= 2:
                anomalies.append({
                    "id": f"anom-disp-{user.id}",
                    "user_id": user.id,
                    "user_name": get_user_name(user),
                    "role": user.role,
                    "anomaly_type": "FREQUENT_DISPUTES",
                    "severity": "HIGH",
                    "title": f"High Dispute Frequency ({len(recent_disputes)} in 30 days)",
                    "description": f"User is involved in {len(recent_disputes)} disputes within the last 30 days ({len(user_disputes)} lifetime). Elevated risk of fraud, non-delivery, or non-payment.",
                    "metadata": {
                        "disputes_last_30d": len(recent_disputes),
                        "total_disputes": len(user_disputes)
                    },
                    "recommended_action": "Require admin pre-clearance before escrow releases on current active agreements.",
                    "detected_at": datetime.utcnow().isoformat()
                })

        # -------------------------------------------------------------
        # 3. Suspicious high ratings (burst of 5.0 ratings)
        # -------------------------------------------------------------
        if len(user_ratings) >= 4:
            # Check if last 4 ratings are 5.0 and arrived within 24 hours of each other
            last_4 = user_ratings[:4]
            all_perfect = all(r.score >= 4.9 for r in last_4)
            if all_perfect:
                time_span = (last_4[0].created_at - last_4[-1].created_at).total_seconds()
                if time_span < 86400:  # within 24 hours
                    anomalies.append({
                        "id": f"anom-pump-{user.id}",
                        "user_id": user.id,
                        "user_name": get_user_name(user),
                        "role": user.role,
                        "anomaly_type": "SUSPICIOUS_HIGH_RATINGS",
                        "severity": "MEDIUM",
                        "title": "Suspicious Rating Surge (Potential Rating Inflation)",
                        "description": f"Received {len(last_4)} consecutive 5.0★ ratings in under {int(time_span/3600)} hours. Possible botting, fake job completion, or ring boosting.",
                        "metadata": {
                            "perfect_reviews_burst": len(last_4),
                            "duration_hours": round(time_span / 3600, 1)
                        },
                        "recommended_action": "Perform IP and device fingerprint check on raters.",
                        "detected_at": datetime.utcnow().isoformat()
                    })

    # -----------------------------------------------------------------
    # 4. Rapid job completions
    # -----------------------------------------------------------------
    completions = db.query(JobCompletion).order_by(desc(JobCompletion.created_at)).limit(50).all()
    for comp in completions:
        if comp.agreement_id:
            agreement = db.query(Agreement).filter(Agreement.id == comp.agreement_id).first()
            if agreement and agreement.created_at and comp.created_at:
                elapsed_hours = (comp.created_at - agreement.created_at).total_seconds() / 3600.0
                if 0.0 < elapsed_hours < 1.0:  # Completed in under 1 hour
                    anomalies.append({
                        "id": f"anom-rapid-{comp.id}",
                        "user_id": agreement.worker_id,
                        "user_name": f"Agreement #{agreement.id[:8]}",
                        "role": "WORKER",
                        "anomaly_type": "RAPID_JOB_COMPLETION",
                        "severity": "HIGH",
                        "title": f"Unusually Rapid Job Completion ({round(elapsed_hours * 60, 0)} mins)",
                        "description": f"Agreement #{agreement.id[:8]} for Job #{agreement.job_id[:8]} was marked completed only {round(elapsed_hours * 60, 1)} minutes after agreement creation.",
                        "metadata": {
                            "agreement_id": agreement.id,
                            "job_id": agreement.job_id,
                            "elapsed_minutes": round(elapsed_hours * 60, 1)
                        },
                        "recommended_action": "Verify GPS location log and photo metadata before escrow release.",
                        "detected_at": datetime.utcnow().isoformat()
                    })

    # -----------------------------------------------------------------
    # 5. Collusion detection (same pair trading 3+ jobs/ratings)
    # -----------------------------------------------------------------
    collusion_query = db.query(
        Rating.rater_id,
        Rating.ratee_id,
        func.count(Rating.id).label("count_pair")
    ).group_by(Rating.rater_id, Rating.ratee_id).having(func.count(Rating.id) >= 3).all()

    for rater_id, ratee_id, count_pair in collusion_query:
        rater_u = db.query(User).filter(User.id == rater_id).first()
        ratee_u = db.query(User).filter(User.id == ratee_id).first()
        anomalies.append({
            "id": f"anom-collab-{rater_id[:6]}-{ratee_id[:6]}",
            "user_id": ratee_id,
            "user_name": f"{get_user_name(ratee_u)} & {get_user_name(rater_u)}",
            "role": "PAIR",
            "anomaly_type": "COLLUSION_DETECTED",
            "severity": "HIGH",
            "title": f"Reciprocal Collusion Risk ({count_pair} repeat jobs between pair)",
            "description": f"User {get_user_name(rater_u)} and User {get_user_name(ratee_u)} have {count_pair} mutual completed ratings. High probability of artificial score farming.",
            "metadata": {
                "rater_id": rater_id,
                "ratee_id": ratee_id,
                "mutual_transactions": count_pair
            },
            "recommended_action": "Dampen repeat rating weights and audit payout receipts.",
            "detected_at": datetime.utcnow().isoformat()
        })

    # -----------------------------------------------------------------
    # 6. Duplicate evidence hash detection across workers
    # -----------------------------------------------------------------
    duplicate_hash_query = db.query(
        Evidence.file_hash,
        func.count(Evidence.id).label("hash_count")
    ).filter(Evidence.file_hash.isnot(None))\
     .group_by(Evidence.file_hash)\
     .having(func.count(Evidence.id) > 1).all()

    for file_hash, count_hash in duplicate_hash_query:
        evidence_records = db.query(Evidence).filter(Evidence.file_hash == file_hash).all()
        worker_ids = list(set(ev.worker_id for ev in evidence_records))
        if len(worker_ids) > 1:
            worker_profs = db.query(WorkerProfile).filter(WorkerProfile.id.in_(worker_ids)).all()
            names = ", ".join(w.full_name for w in worker_profs if w.full_name) or "Multiple Workers"
            anomalies.append({
                "id": f"anom-hash-{file_hash[:8]}",
                "user_id": worker_ids[0],
                "user_name": names,
                "role": "WORKER_GROUP",
                "anomaly_type": "DUPLICATE_EVIDENCE_HASH",
                "severity": "HIGH",
                "title": f"Duplicate Evidence File Hash Detected across {len(worker_ids)} workers",
                "description": f"Identical evidence photo/document (hash: {file_hash[:12]}...) was submitted by multiple distinct worker profiles ({names}). Potential stolen portfolio or stock photo fraud.",
                "metadata": {
                    "file_hash": file_hash,
                    "worker_ids": worker_ids,
                    "submission_count": count_hash
                },
                "recommended_action": "Potential anomaly detected — human verification required.",
                "requires_human_review": True,
                "detected_at": datetime.utcnow().isoformat()
            })

    return anomalies


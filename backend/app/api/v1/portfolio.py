from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Evidence, WorkHistory, WorkerProfile
from backend.app.schemas.schemas import WorkHistoryResponse
from backend.app.auth.dependencies import get_current_worker, get_current_user
from backend.app.services.storage import storage_service
from backend.app.services.audit_service import create_audit_log
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import EvidenceType, VerificationStatus

router = APIRouter(prefix="/portfolio", tags=["Portfolio & Work History"])

@router.get("/work-history", response_model=List[WorkHistoryResponse])
def get_work_history(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    return db.query(WorkHistory).filter(
        WorkHistory.worker_id == worker.id
    ).order_by(WorkHistory.completion_date.desc()).all()

@router.get("/items")
def get_portfolio_items(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    # Returns all work photos/videos and portfolio items
    items = db.query(Evidence).filter(
        Evidence.worker_id == worker.id,
        Evidence.type.in_([EvidenceType.WORK_PHOTO.value, EvidenceType.WORK_VIDEO.value, EvidenceType.PORTFOLIO.value])
    ).order_by(Evidence.submitted_at.desc()).all()

    return [
        {
            "id": item.id,
            "title": item.title,
            "description": item.description,
            "file_url": item.file_url,
            "file_type": item.file_type,
            "status": item.status,
            "submitted_at": item.submitted_at,
            "reviewer_comment": item.review_comment
        }
        for item in items
    ]

@router.post("/items/add")
async def add_portfolio_item(
    file: UploadFile = File(...),
    title: str = Form(...),
    description: Optional[str] = Form(None),
    skill_name: Optional[str] = Form("Craftsmanship"),
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    file_url, file_path, file_hash, file_size = await storage_service.save_file(file, folder="portfolio")

    evidence = Evidence(
        worker_id=worker.id,
        type=EvidenceType.WORK_PHOTO.value,
        title=title,
        description=description,
        file_path=file_path,
        file_url=file_url,
        file_type=file.content_type or "image/jpeg",
        file_size_bytes=file_size,
        file_hash=file_hash,
        status=VerificationStatus.PENDING.value,
        submitted_at=datetime.utcnow()
    )
    db.add(evidence)
    db.commit()
    db.refresh(evidence)

    compute_trust_score(db, worker.id)

    create_audit_log(
        db=db,
        action="ADD_PORTFOLIO_ITEM",
        entity_type="PORTFOLIO",
        entity_id=evidence.id,
        actor_id=worker.user_id,
        metadata={"title": title, "skill": skill_name}
    )

    return {"success": True, "item": evidence}

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Skill, WorkerSkill, WorkerProfile
from backend.app.schemas.schemas import SkillResponse, WorkerSkillAdd, WorkerSkillResponse
from backend.app.auth.dependencies import get_current_worker
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.services.audit_service import create_audit_log

router = APIRouter(prefix="/skills", tags=["Skills"])

@router.get("/list", response_model=list[SkillResponse])
def get_all_skills(db: Session = Depends(get_db)):
    return db.query(Skill).all()

@router.get("/my-skills", response_model=list[WorkerSkillResponse])
def get_worker_skills(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    skills = db.query(WorkerSkill).filter(WorkerSkill.worker_id == worker.id).all()
    results = []
    for ws in skills:
        results.append(WorkerSkillResponse(
            id=ws.id,
            worker_id=ws.worker_id,
            skill_id=ws.skill_id,
            skill_name=ws.skill.name if ws.skill else ws.custom_skill_name,
            skill_category=ws.skill.category if ws.skill else "Custom Skill",
            proficiency_level=ws.proficiency_level,
            years_experience=ws.years_experience,
            verified_status=ws.verified_status,
            custom_skill_name=ws.custom_skill_name
        ))
    return results

@router.post("/add")
def add_worker_skill(
    req: WorkerSkillAdd,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    # Find existing skill or create custom skill
    skill = db.query(Skill).filter(Skill.name.ilike(req.skill_name)).first()
    if not skill:
        skill_code = req.skill_name.upper().replace(" ", "_")[:20]
        skill = Skill(
            name=req.skill_name,
            code=skill_code,
            category="Specialized Craft",
            description=f"Custom craft skill: {req.skill_name}"
        )
        db.add(skill)
        db.commit()
        db.refresh(skill)

    # Check if already added
    existing_ws = db.query(WorkerSkill).filter(
        WorkerSkill.worker_id == worker.id,
        WorkerSkill.skill_id == skill.id
    ).first()

    if existing_ws:
        existing_ws.proficiency_level = req.proficiency_level
        existing_ws.years_experience = req.years_experience
        db.commit()
        return {"success": True, "message": "Skill proficiency updated", "id": existing_ws.id}

    ws = WorkerSkill(
        worker_id=worker.id,
        skill_id=skill.id,
        proficiency_level=req.proficiency_level,
        years_experience=req.years_experience,
        custom_skill_name=req.skill_name if req.is_custom else None
    )
    db.add(ws)
    db.commit()
    db.refresh(ws)

    # Recompute trust score
    compute_trust_score(db, worker.id)

    create_audit_log(
        db=db,
        action="ADD_SKILL",
        entity_type="WORKER_SKILL",
        entity_id=ws.id,
        actor_id=worker.user_id,
        metadata={"skill": req.skill_name, "level": req.proficiency_level}
    )

    return {"success": True, "message": "Skill added to portfolio", "id": ws.id}

@router.delete("/{worker_skill_id}")
def delete_worker_skill(
    worker_skill_id: str,
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    ws = db.query(WorkerSkill).filter(
        WorkerSkill.id == worker_skill_id,
        WorkerSkill.worker_id == worker.id
    ).first()
    if not ws:
        raise HTTPException(status_code=404, detail="Skill record not found")

    db.delete(ws)
    db.commit()
    compute_trust_score(db, worker.id)

    return {"success": True, "message": "Skill removed from profile"}

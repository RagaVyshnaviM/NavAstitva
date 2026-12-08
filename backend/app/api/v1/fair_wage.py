from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.app.database.session import get_db
from backend.app.services.fair_wage_service import FairWageService
from backend.app.models.models import FairWageBenchmark

router = APIRouter(prefix="/fair-wage", tags=["Fair Wage Engine"])


class FairWageRequest(BaseModel):
    skill: str
    state: Optional[str] = "Telangana"
    district: Optional[str] = "Medak"
    experience_years: Optional[int] = 2
    duration_days: Optional[int] = 1
    complexity: Optional[str] = "MEDIUM"  # LOW, MEDIUM, HIGH
    urgency: Optional[str] = "STANDARD"    # STANDARD, URGENT


class BenchmarkCreateRequest(BaseModel):
    trade_category: str
    skill: str
    state: str
    district: str
    min_daily_wage: float
    recommended_low: float
    recommended_high: float
    month_year: Optional[str] = "2026-09"
    version: Optional[int] = 1


@router.post("/calculate")
def calculate_fair_wage_endpoint(
    req: FairWageRequest,
    db: Session = Depends(get_db)
):
    """
    Calculates minimum recommended fair wage and range based on regional benchmarks,
    skill, experience, job complexity, and urgency.
    """
    return FairWageService.calculate_fair_wage(
        db=db,
        skill=req.skill,
        state=req.state,
        district=req.district,
        experience_years=req.experience_years or 2,
        duration_days=req.duration_days or 1,
        complexity=req.complexity or "MEDIUM",
        urgency=req.urgency or "STANDARD"
    )


@router.get("/benchmarks")
def list_fair_wage_benchmarks(
    state: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """
    Lists versioned regional fair wage benchmarks stored in PostgreSQL database.
    """
    query = db.query(FairWageBenchmark).filter(FairWageBenchmark.is_active == True)
    if state:
        query = query.filter(FairWageBenchmark.state.ilike(f"%{state}%"))
    if skill:
        query = query.filter(FairWageBenchmark.skill.ilike(f"%{skill}%"))

    benchmarks = query.order_by(FairWageBenchmark.trade_category, FairWageBenchmark.skill).all()
    return benchmarks


@router.post("/benchmarks")
def create_or_update_benchmark(
    req: BenchmarkCreateRequest,
    db: Session = Depends(get_db)
):
    """
    Inserts a new monthly benchmark version into the database for a skill and region.
    """
    # Deactivate older benchmarks for the same region/skill
    existing = db.query(FairWageBenchmark).filter(
        FairWageBenchmark.skill.ilike(req.skill),
        FairWageBenchmark.state.ilike(req.state),
        FairWageBenchmark.district.ilike(req.district),
        FairWageBenchmark.is_active == True
    ).all()

    for item in existing:
        item.is_active = False

    new_bm = FairWageBenchmark(
        trade_category=req.trade_category,
        skill=req.skill,
        state=req.state,
        district=req.district,
        min_daily_wage=req.min_daily_wage,
        recommended_low=req.recommended_low,
        recommended_high=req.recommended_high,
        month_year=req.month_year or "2026-09",
        version=req.version or (max([e.version for e in existing], default=0) + 1),
        is_active=True
    )
    db.add(new_bm)
    db.commit()
    db.refresh(new_bm)

    return {
        "success": True,
        "message": f"Fair wage benchmark for {req.skill} ({req.district}, {req.state}) version {new_bm.version} recorded successfully.",
        "benchmark": new_bm
    }

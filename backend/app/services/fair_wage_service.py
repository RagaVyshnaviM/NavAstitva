from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from backend.app.models.models import FairWageBenchmark

DEFAULT_STATE_BENCHMARKS = {
    "Telangana": 650.0,
    "Andhra Pradesh": 620.0,
    "Maharashtra": 700.0,
    "Karnataka": 680.0,
    "Delhi": 750.0,
    "Uttar Pradesh": 550.0,
    "Bihar": 500.0,
    "West Bengal": 580.0,
    "Tamil Nadu": 660.0
}

SKILL_MULTIPLIERS = {
    "electrician": 1.25,
    "plumber": 1.20,
    "carpenter": 1.22,
    "mason": 1.15,
    "welder": 1.30,
    "painter": 1.10,
    "solar technician": 1.35,
    "mechanic": 1.25,
    "gardener": 0.95,
    "general laborer": 0.90,
}

class FairWageService:
    """
    Fair Wage Calculation Engine based on regional benchmarks, trade skill, complexity, experience, and urgency.
    Uses configurable monthly database benchmarks.
    """

    @staticmethod
    def calculate_fair_wage(
        db: Session,
        skill: str,
        state: Optional[str] = "Telangana",
        district: Optional[str] = "Medak",
        experience_years: int = 2,
        duration_days: int = 1,
        complexity: str = "MEDIUM",
        urgency: str = "STANDARD"
    ) -> Dict[str, Any]:

        factors = []
        clean_skill = (skill or "general laborer").strip().lower()
        clean_state = (state or "Telangana").strip()
        clean_district = (district or "Medak").strip()

        # 1. Base Benchmark lookup in DB or default fallback
        db_benchmark = db.query(FairWageBenchmark).filter(
            FairWageBenchmark.skill.ilike(f"%{clean_skill}%"),
            FairWageBenchmark.state.ilike(f"%{clean_state}%"),
            FairWageBenchmark.is_active == True
        ).first()

        if db_benchmark:
            base_min = db_benchmark.min_daily_wage
            base_low = db_benchmark.recommended_low
            base_high = db_benchmark.recommended_high
            factors.append(f"DB Benchmark matched ({db_benchmark.month_year} v{db_benchmark.version}): Base ₹{base_min}/day")
            confidence = 0.95
        else:
            base_rate = DEFAULT_STATE_BENCHMARKS.get(clean_state, 600.0)
            mult = 1.0
            for sk, m in SKILL_MULTIPLIERS.items():
                if sk in clean_skill:
                    mult = m
                    break
            base_min = round(base_rate * mult, 0)
            base_low = round(base_min * 1.05, 0)
            base_high = round(base_min * 1.35, 0)
            factors.append(f"Regional state benchmark ({clean_state}): Base ₹{base_min}/day for {skill}")
            confidence = 0.88

        # 2. Experience Adjustment
        exp_multiplier = 1.0
        if experience_years >= 5:
            exp_multiplier = 1.20
            factors.append("Experience bonus: +20% for 5+ years expertise")
        elif experience_years >= 2:
            exp_multiplier = 1.10
            factors.append("Experience bonus: +10% for 2-4 years expertise")

        # 3. Complexity Adjustment
        complexity_mult = 1.0
        if complexity.upper() == "HIGH":
            complexity_mult = 1.25
            factors.append("Complexity: +25% for high complexity structural/electrical work")
        elif complexity.upper() == "LOW":
            complexity_mult = 0.95
            factors.append("Complexity: -5% for basic routine assistance")

        # 4. Urgency Premium
        urgency_mult = 1.0
        if urgency.upper() == "URGENT":
            urgency_mult = 1.20
            factors.append("Urgency premium: +20% for immediate 24h dispatch")

        # Compute final daily figures
        total_multiplier = exp_multiplier * complexity_mult * urgency_mult
        min_recommended = round(base_min * total_multiplier, 0)
        recommended_low = round(base_low * total_multiplier, 0)
        recommended_high = round(base_high * total_multiplier, 0)

        # Calculate per-job totals if duration_days > 1
        days = max(1, duration_days)

        return {
            "skill": skill,
            "state": clean_state,
            "district": clean_district,
            "daily_minimum_recommended": min_recommended,
            "daily_recommended_low": recommended_low,
            "daily_recommended_high": recommended_high,
            "total_minimum_recommended": min_recommended * days,
            "total_recommended_low": recommended_low * days,
            "total_recommended_high": recommended_high * days,
            "duration_days": days,
            "confidence": confidence,
            "factors": factors,
            "benchmark_source": "NavAstitva Regional Rural Wage Index (PostgreSQL)",
            "disclaimer": "Rates are regional benchmarks, not live market feeds."
        }

from typing import Dict, Any, List, Tuple
from backend.app.models.models import Job, WorkerProfile, TrustScore, WorkerSkill
from backend.app.utils.constants import REGIONAL_WAGE_BENCHMARKS

def get_fair_wage_recommendation(
    trade_category: str,
    experience_years: int = 1,
    location_tier: str = "rural"
) -> Tuple[float, float, str]:
    """
    Returns (min_fair_wage, max_fair_wage, explanation_text)
    based on trade, experience level, and regional baseline.
    """
    # Find matching benchmark
    matched_key = None
    for key in REGIONAL_WAGE_BENCHMARKS:
        if key.lower() in trade_category.lower() or trade_category.lower() in key.lower():
            matched_key = key
            break

    if not matched_key:
        matched_key = "Carpenter" # Default baseline for skilled trade

    benchmarks = REGIONAL_WAGE_BENCHMARKS[matched_key]
    if experience_years >= 5:
        min_w, max_w = benchmarks["expert"]
        exp_label = "Expert (5+ yrs)"
    elif experience_years >= 2:
        min_w, max_w = benchmarks["mid"]
        exp_label = "Experienced (2-5 yrs)"
    else:
        min_w, max_w = benchmarks["entry"]
        exp_label = "Entry / Developing (0-2 yrs)"

    explanation = (
        f"Recommended fair wage range for {matched_key} ({exp_label}) in regional cluster is "
        f"₹{min_w} – ₹{max_w}/day based on regional skill benchmarks."
    )
    return float(min_w), float(max_w), explanation

def normalize_trade(trade: str) -> str:
    if not trade:
        return ""
    t = trade.lower().strip()
    if "mason" in t or "brick" in t or "concrete" in t:
        return "mason"
    if "electric" in t or "wiring" in t or "mcb" in t:
        return "electrician"
    if "plumb" in t or "pipe" in t or "drain" in t:
        return "plumber"
    if "carpent" in t or "wood" in t or "timber" in t or "furniture" in t:
        return "carpenter"
    if "solar" in t or "microgrid" in t or "pv" in t:
        return "solar"
    if "agri" in t or "farm" in t or "crop" in t:
        return "agriculture"
    if "weaver" in t or "loom" in t or "handloom" in t:
        return "handloom"
    return t

def compute_job_match_score(
    worker: WorkerProfile,
    job: Job,
    trust_score: float = 50.0
) -> Tuple[float, List[str], bool, float, float]:
    """
    Computes a transparent 0-100 deterministic match score between a worker and a job.
    Weights:
      - Skill Compatibility: 40%
      - Location Proximity: 20%
      - Experience: 15%
      - Trust Score: 15%
      - Availability: 10%
    Returns (match_score, match_reasons, is_below_benchmark, min_fair, max_fair)
    """
    score = 0.0
    reasons = []

    # 1. Skill Compatibility (40 pts)
    worker_trade = (worker.primary_trade or "").lower().strip()
    job_trade = (job.trade_category or "").lower().strip()
    job_title = (job.title or "").lower().strip()
    job_skills = [s.lower().strip() for s in (job.required_skills or [])]

    norm_w_trade = normalize_trade(worker_trade)
    norm_j_trade = normalize_trade(job_trade)
    norm_j_title = normalize_trade(job_title)

    # Collect all worker skill names
    worker_skills_list = [ws.skill.name.lower() if ws.skill else ws.custom_skill_name.lower() for ws in worker.skills] if getattr(worker, 'skills', None) else []
    if worker_trade:
        worker_skills_list.append(worker_trade)

    is_direct_match = bool(
        norm_w_trade and norm_j_trade and (
            norm_w_trade == norm_j_trade or
            norm_w_trade in job_trade or
            job_trade in norm_w_trade
        )
    )

    is_secondary_match = bool(
        not is_direct_match and (
            norm_w_trade == norm_j_title or
            norm_w_trade in job_title or
            any(
                s in job_trade or job_trade in s or any(js in s or s in js for js in job_skills) or normalize_trade(s) == norm_j_trade
                for s in worker_skills_list if s
            )
        )
    )

    is_mismatch = False
    if is_direct_match:
        score += 40.0
        reasons.append(f"Skill compatibility: Direct Trade Match ({worker.primary_trade})")
    elif is_secondary_match:
        score += 20.0
        reasons.append(f"Skill compatibility: Secondary Skill Overlap ({worker.primary_trade})")
    elif worker_trade == "general craftsman" or not worker_trade or job_trade in ["general", "general craftsman"]:
        score += 10.0
        reasons.append("Skill compatibility: General Craftsman")
    else:
        is_mismatch = True
        score += 0.0
        reasons.append(f"Skill compatibility: Trade mismatch ({worker.primary_trade} vs {job.trade_category})")

    # 2. Location (20 pts)
    worker_district = (worker.district or "").lower()
    job_district = (job.location_district or "").lower()
    worker_state = (worker.state or "").lower()
    job_state = (job.location_state or "").lower()

    if worker_district and job_district and worker_district == job_district:
        score += 20.0
        reasons.append(f"Location: Nearby ({job.location_district})")
    elif worker_state and job_state and worker_state == job_state:
        score += 12.0
        reasons.append(f"Location: Same State ({job.location_state})")
    else:
        score += 5.0
        reasons.append("Location: Regional Interstate")

    # 3. Experience (15 pts)
    exp = worker.experience_years or 0
    min_exp = getattr(job, "min_experience_years", 0) or 0
    if exp >= (min_exp + 3):
        score += 15.0
        reasons.append(f"Experience: {exp} years (Senior craftsman)")
    elif exp >= min_exp:
        score += 12.0
        reasons.append(f"Experience: {exp} years (Meets job requirement)")
    else:
        score += 7.0
        reasons.append(f"Experience: {exp} years (Developing apprentice)")

    # 4. Trust Score (15 pts)
    clamped_trust = max(0.0, min(100.0, float(trust_score)))
    trust_pts = (clamped_trust / 100.0) * 15.0
    score += trust_pts
    reasons.append(f"Trust Score: {int(clamped_trust)}/100 (+{trust_pts:.1f} pts)")

    # 5. Availability (10 pts)
    avail = getattr(worker, "availability_status", "AVAILABLE_NOW")
    if avail in ["NOT_AVAILABLE", "UNAVAILABLE"]:
        return 0.0, ["Worker status: NOT_AVAILABLE (Excluded from job matching)"], False, 0.0, 0.0
    elif avail == "BUSY":
        return 0.0, ["Worker status: BUSY (Currently engaged in active job contract)"], False, 0.0, 0.0
    elif avail in ["AVAILABLE_NOW", "AVAILABLE"]:
        score += 10.0
        reasons.append("Availability: Immediately Available (AVAILABLE_NOW)")
    elif avail == "AVAILABLE_FROM":
        score += 7.0
        reasons.append(f"Availability: Available from {worker.available_from_date.strftime('%Y-%m-%d') if worker.available_from_date else 'future date'}")
    else:
        score += 5.0
        reasons.append(f"Availability: {avail}")

    min_fair, max_fair, _ = get_fair_wage_recommendation(
        job.trade_category,
        worker.experience_years or 1
    )
    is_below_benchmark = job.wage_amount < min_fair

    # If complete trade mismatch, cap score at 35.0% so matching trade specialists always rank on top
    if is_mismatch:
        final_score = min(round(score, 1), 35.0)
    else:
        final_score = min(round(score, 1), 99.0)

    return final_score, reasons, is_below_benchmark, min_fair, max_fair


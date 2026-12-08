from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

# Auth Schemas
class OTPRequest(BaseModel):
    phone: str
    purpose: str = "LOGIN" # LOGIN or REGISTER

class OTPVerifyRequest(BaseModel):
    phone: str
    otp_code: str
    role: Optional[str] = "WORKER"
    full_name: Optional[str] = None
    preferred_language: Optional[str] = "en"

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    role: str
    phone: str
    preferred_language: str
    name: Optional[str] = None
    profile_id: Optional[str] = None

class UserRegisterRequest(BaseModel):
    phone: str
    email: Optional[str] = None
    password: str
    role: str = "WORKER"
    full_name: str
    preferred_language: Optional[str] = "en"
    primary_trade: Optional[str] = "General Craftsman"

class UserLoginRequest(BaseModel):
    username_or_phone: str # Can be email or phone
    password: str

class UserResponse(BaseModel):
    id: str
    phone: str
    email: Optional[str] = None
    role: str
    is_active: bool
    is_verified: bool
    preferred_language: str
    created_at: datetime

    class Config:
        from_attributes = True

# Worker Profile Schemas
class WorkerProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    photo_url: Optional[str] = None
    bio: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    preferred_work_location: Optional[str] = None
    experience_years: Optional[int] = None
    daily_wage_expected: Optional[float] = None
    primary_trade: Optional[str] = None
    languages: Optional[str] = None
    previous_work_summary: Optional[str] = None
    availability_status: Optional[str] = None
    available_from_date: Optional[datetime] = None

class WorkerVoiceOnboarding(BaseModel):
    full_name: str
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    primary_trade: str
    experience_years: int = 1
    languages: Optional[str] = "Hindi, English"
    availability_status: Optional[str] = "AVAILABLE"
    daily_wage_expected: Optional[float] = 600.0

class WorkerProfileResponse(BaseModel):
    id: str
    user_id: str
    full_name: str
    photo_url: Optional[str] = None
    bio: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    preferred_work_location: Optional[str] = None
    experience_years: int
    daily_wage_expected: float
    primary_trade: Optional[str] = None
    id_proof_type: str
    id_proof_status: str
    availability_status: str
    available_from_date: Optional[datetime] = None
    languages: Optional[str] = None
    previous_work_summary: Optional[str] = None
    profile_completion_percentage: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    user: Optional[UserResponse] = None

    class Config:
        from_attributes = True

# Skill Schemas
class SkillBase(BaseModel):
    name: str
    code: str
    category: str
    description: Optional[str] = None

class SkillResponse(SkillBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class WorkerSkillAdd(BaseModel):
    skill_name: str
    proficiency_level: str = "INTERMEDIATE"
    years_experience: int = 1
    is_custom: bool = False

class WorkerSkillResponse(BaseModel):
    id: str
    worker_id: str
    skill_id: str
    skill_name: Optional[str] = None
    skill_category: Optional[str] = None
    proficiency_level: str
    years_experience: int
    verified_status: str
    custom_skill_name: Optional[str] = None

    class Config:
        from_attributes = True

# Assessment Schemas
class AssessmentQuestionResponse(BaseModel):
    id: str
    assessment_id: str
    skill: str
    language: str
    difficulty: str
    question_text: str
    question_audio_url: Optional[str] = None
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    expected_concepts: List[str] = []

    class Config:
        from_attributes = True

class AssessmentSubmitVoiceAnswer(BaseModel):
    assessment_id: str
    question_id: str
    answer_text_or_option: str # Either A/B/C/D or spoken transcript
    language: str = "en"
    audio_confidence: Optional[float] = 0.9

class AssessmentResultResponse(BaseModel):
    assessment_id: str
    skill: str
    score: float
    passed: bool
    total_questions: int
    correct_count: int
    feedback: str
    badge_awarded: Optional[str] = None
    answers_detail: List[Dict[str, Any]] = []

# Trust Score Schemas
class TrustScoreResponse(BaseModel):
    id: str
    worker_id: str
    overall_score: float
    assessment_score: float
    evidence_score: float
    work_history_score: float
    peer_score: float
    rating_score: float
    profile_completion_score: float
    badge_level: str
    confidence_level: float
    breakdown_json: Dict[str, Any]
    strengths_json: List[str]
    missing_evidence_json: List[str]
    improvement_recommendations_json: List[str]
    last_calculated_at: datetime

    class Config:
        from_attributes = True

class TrustCardResponse(BaseModel):
    worker_name: str
    worker_id: str
    primary_skills: List[str]
    experience_years: int
    village_district: str
    state: str
    verification_status: str
    trust_score: float
    badge_level: str
    completed_jobs_count: int
    average_rating: float
    knowledge_verified: bool
    documents_verified_count: int
    peer_references_count: int
    work_history_verified_count: int
    member_since: str
    simulation_notice: str = "AI-assisted, human-verifiable profile"

# Evidence Schemas
class EvidenceResponse(BaseModel):
    id: str
    worker_id: str
    skill_id: Optional[str] = None
    type: str
    title: str
    description: Optional[str] = None
    file_url: str
    file_type: str
    file_size_bytes: int
    status: str
    ai_flagged_for_review: bool
    ai_anomaly_note: Optional[str] = None
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewer: Optional[str] = None
    review_comment: Optional[str] = None

    class Config:
        from_attributes = True

# Peer Reference Schemas
class PeerReferenceRequest(BaseModel):
    referee_name: str
    referee_phone: str
    referee_relation: str
    referee_village: Optional[str] = None
    skill_endorsed: str
    comment: Optional[str] = None

class PeerReferenceResponse(BaseModel):
    id: str
    worker_id: str
    referee_name: str
    referee_phone: str
    referee_relation: str
    referee_village: Optional[str] = None
    skill_endorsed: str
    rating: int
    comment: Optional[str] = None
    status: str
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True

# Work History Schemas
class WorkHistoryResponse(BaseModel):
    id: str
    worker_id: str
    project_title: str
    employer_name: str
    employer_contact: Optional[str] = None
    skill_used: str
    location: Optional[str] = None
    duration: str
    payment_received: float
    rating_score: float
    completion_date: datetime
    verified: bool
    verification_source: str

    class Config:
        from_attributes = True

# Job Schemas
class JobResponse(BaseModel):
    id: str
    employer_id: str
    employer_name: Optional[str] = None
    title: str
    description: str
    trade_category: str
    required_skills: List[str]
    location_village: Optional[str] = None
    location_district: str
    location_state: str
    wage_amount: float
    wage_type: str
    vacancies: int
    duration_days: int
    start_date: datetime
    status: str
    escrow_funded: bool
    escrow_amount: float
    recommended_wage_min: Optional[float] = None
    recommended_wage_max: Optional[float] = None
    is_below_benchmark: Optional[bool] = False
    ai_match_score: Optional[float] = None
    ai_match_reasons: Optional[List[str]] = []
    created_at: datetime

    class Config:
        from_attributes = True

class JobApplicationCreate(BaseModel):
    job_id: str
    proposed_wage: Optional[float] = None
    cover_note: Optional[str] = None

class JobApplicationResponse(BaseModel):
    id: str
    job_id: str
    worker_id: str
    job_title: Optional[str] = None
    employer_name: Optional[str] = None
    proposed_wage: Optional[float] = None
    cover_note: Optional[str] = None
    status: str
    ai_match_score: float
    ai_match_reasons: List[str]
    created_at: datetime

    class Config:
        from_attributes = True

# Agreement Schemas
class AgreementSignRequest(BaseModel):
    signature_data: Optional[str] = "SIGNED_DIGITALLY"

class AgreementResponse(BaseModel):
    id: str
    job_id: str
    job_title: Optional[str] = None
    worker_id: str
    worker_name: Optional[str] = None
    employer_id: str
    employer_name: Optional[str] = None
    agreed_wage: float
    wage_type: str
    start_date: datetime
    expected_end_date: Optional[datetime] = None
    terms_text: str
    terms_audio_url: Optional[str] = None
    worker_signed: bool
    employer_signed: bool
    worker_signed_at: Optional[datetime] = None
    employer_signed_at: Optional[datetime] = None
    status: str
    escrow_amount: Optional[float] = 0.0
    escrow_status: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Notification Schemas
class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    notification_type: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    is_read: bool
    action_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    id: str
    actor_id: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    metadata_json: Dict[str, Any]
    ip_address: str
    timestamp: datetime

    class Config:
        from_attributes = True

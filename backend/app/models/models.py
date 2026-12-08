import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, ForeignKey, Text, Enum, JSON, Index, UniqueConstraint
)
from sqlalchemy.orm import relationship
from backend.app.database.base import Base
from backend.app.utils.constants import (
    UserRole, VerificationStatus, EvidenceType, WorkerAvailabilityStatus,
    JobStatus, ApplicationStatus, AgreementStatus, PaymentStatus,
    PaymentType, DisputeStatus, PeerReferenceStatus, TrustBadgeLevel,
    CompletionStatus
)

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default=UserRole.WORKER.value, nullable=False, index=True)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    preferred_language = Column(String(10), default="en")
    mfa_enabled = Column(Boolean, default=False)
    mfa_secret = Column(String(255), nullable=True)
    account_status = Column(String(30), default="ACTIVE")
    deletion_requested_at = Column(DateTime, nullable=True)
    failed_login_attempts = Column(Integer, default=0)
    lockout_until = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    worker_profile = relationship("WorkerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    employer_profile = relationship("EmployerProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="actor", foreign_keys="AuditLog.actor_id")

class WorkerProfile(Base):
    __tablename__ = "worker_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    full_name = Column(String(255), nullable=False, index=True)
    photo_url = Column(String(500), nullable=True)
    bio = Column(Text, nullable=True)
    village = Column(String(100), nullable=True, index=True)
    district = Column(String(100), nullable=True, index=True)
    state = Column(String(100), nullable=True, index=True)
    pincode = Column(String(10), nullable=True)
    preferred_work_location = Column(String(255), nullable=True)
    experience_years = Column(Integer, default=0)
    daily_wage_expected = Column(Float, default=0.0)
    primary_trade = Column(String(100), nullable=True, index=True)
    id_proof_type = Column(String(50), default="Aadhaar Simulation")
    id_proof_number_masked = Column(String(50), nullable=True)
    id_proof_status = Column(String(30), default=VerificationStatus.PENDING.value)
    availability_status = Column(String(30), default=WorkerAvailabilityStatus.AVAILABLE.value)
    available_from_date = Column(DateTime, nullable=True)
    preferred_locations_json = Column(Text, default="[]")
    max_travel_distance_km = Column(Integer, default=25)
    preferred_job_types_json = Column(Text, default="[]")
    last_availability_update = Column(DateTime, default=datetime.utcnow)
    last_30d_availability_reminder_at = Column(DateTime, nullable=True)
    aadhaar_encrypted = Column(Text, nullable=True)
    bank_details_encrypted = Column(Text, nullable=True)
    private_phone_encrypted = Column(Text, nullable=True)
    languages = Column(String(255), default="English, Hindi")
    previous_work_summary = Column(Text, nullable=True)
    profile_completion_percentage = Column(Integer, default=20)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="worker_profile")
    skills = relationship("WorkerSkill", back_populates="worker", cascade="all, delete-orphan")
    evidence_items = relationship("Evidence", back_populates="worker", cascade="all, delete-orphan")
    trust_score = relationship("TrustScore", back_populates="worker", uselist=False, cascade="all, delete-orphan")
    peer_references = relationship("PeerReference", back_populates="worker", foreign_keys="PeerReference.worker_id", cascade="all, delete-orphan")
    work_histories = relationship("WorkHistory", back_populates="worker", cascade="all, delete-orphan")
    assessment_answers = relationship("AssessmentAnswer", back_populates="worker", cascade="all, delete-orphan")
    applications = relationship("JobApplication", back_populates="worker", cascade="all, delete-orphan")
    agreements = relationship("Agreement", back_populates="worker", cascade="all, delete-orphan")
    availability_logs = relationship("WorkerAvailability", back_populates="worker", cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="worker", cascade="all, delete-orphan")

class EmployerProfile(Base):
    __tablename__ = "employer_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    organization_name = Column(String(255), nullable=False, index=True)
    contact_person = Column(String(255), nullable=False)
    business_type = Column(String(100), default="Contractor / Individual")
    address = Column(Text, nullable=True)
    district = Column(String(100), nullable=True, index=True)
    state = Column(String(100), nullable=True)
    pincode = Column(String(10), nullable=True)
    gstin = Column(String(50), nullable=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="employer_profile")
    jobs = relationship("Job", back_populates="employer", cascade="all, delete-orphan")
    agreements = relationship("Agreement", back_populates="employer", cascade="all, delete-orphan")

class Skill(Base):
    __tablename__ = "skills"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)
    code = Column(String(50), unique=True, nullable=False, index=True)
    category = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    worker_skills = relationship("WorkerSkill", back_populates="skill")
    assessments = relationship("Assessment", back_populates="skill")

class WorkerSkill(Base):
    __tablename__ = "worker_skills"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False, index=True)
    proficiency_level = Column(String(30), default="INTERMEDIATE") # BEGINNER, INTERMEDIATE, EXPERT
    years_experience = Column(Integer, default=1)
    verified_status = Column(String(30), default=VerificationStatus.PENDING.value)
    custom_skill_name = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="skills")
    skill = relationship("Skill", back_populates="worker_skills")

class Job(Base):
    __tablename__ = "jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    employer_id = Column(String(36), ForeignKey("employer_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    trade_category = Column(String(100), nullable=False, index=True)
    required_skills = Column(JSON, default=list) # e.g. ["Wiring", "Pipe Fitting"]
    location_village = Column(String(100), nullable=True)
    location_district = Column(String(100), nullable=False, index=True)
    location_state = Column(String(100), nullable=False)
    wage_amount = Column(Float, nullable=False)
    wage_type = Column(String(30), default="DAILY") # DAILY, FIXED, PIECE_RATE
    vacancies = Column(Integer, default=1)
    duration_days = Column(Integer, default=1)
    start_date = Column(DateTime, nullable=False)
    status = Column(String(30), default=JobStatus.OPEN.value, index=True)
    escrow_funded = Column(Boolean, default=False)
    escrow_amount = Column(Float, default=0.0)
    # Completion tracking
    completion_status = Column(String(30), default=CompletionStatus.NOT_SUBMITTED.value)
    completion_submitted_at = Column(DateTime, nullable=True)
    completion_approved_at = Column(DateTime, nullable=True)
    completion_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    employer = relationship("EmployerProfile", back_populates="jobs")
    applications = relationship("JobApplication", back_populates="job", cascade="all, delete-orphan")
    agreements = relationship("Agreement", back_populates="job")
    payments = relationship("Payment", back_populates="job")
    ratings = relationship("Rating", back_populates="job")
    disputes = relationship("Dispute", back_populates="job")
    completion_evidences = relationship("CompletionEvidence", back_populates="job", cascade="all, delete-orphan")

class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    proposed_wage = Column(Float, nullable=True)
    cover_note = Column(Text, nullable=True)
    status = Column(String(30), default=ApplicationStatus.APPLIED.value, index=True)
    ai_match_score = Column(Float, default=0.0)
    ai_match_reasons = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    job = relationship("Job", back_populates="applications")
    worker = relationship("WorkerProfile", back_populates="applications")

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_id = Column(String(36), ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    type = Column(String(50), default=EvidenceType.WORK_PHOTO.value)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    file_path = Column(String(500), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_type = Column(String(50), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    file_hash = Column(String(64), index=True, nullable=True)
    status = Column(String(30), default=VerificationStatus.PENDING.value, index=True)
    ai_flagged_for_review = Column(Boolean, default=False)
    ai_anomaly_note = Column(Text, nullable=True)
    is_public = Column(Boolean, default=True)
    submitted_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    reviewed_at = Column(DateTime, nullable=True)
    reviewer = Column(String(255), nullable=True)
    review_comment = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="evidence_items")

class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    skill_id = Column(String(36), ForeignKey("skills.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    total_questions = Column(Integer, default=5)
    passing_score = Column(Float, default=60.0)
    time_limit_minutes = Column(Integer, default=15)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    skill = relationship("Skill", back_populates="assessments")
    questions = relationship("AssessmentQuestion", back_populates="assessment", cascade="all, delete-orphan")
    answers = relationship("AssessmentAnswer", back_populates="assessment")

class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    assessment_id = Column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    skill = Column(String(100), nullable=False)
    language = Column(String(10), default="en")
    difficulty = Column(String(20), default="MEDIUM") # EASY, MEDIUM, HARD
    question_text = Column(Text, nullable=False)
    question_audio_url = Column(String(500), nullable=True)
    option_a = Column(Text, nullable=False)
    option_b = Column(Text, nullable=False)
    option_c = Column(Text, nullable=False)
    option_d = Column(Text, nullable=False)
    correct_option = Column(String(10), nullable=False) # A, B, C, D
    expected_concepts = Column(JSON, default=list)
    explanation = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    assessment = relationship("Assessment", back_populates="questions")

class AssessmentAnswer(Base):
    __tablename__ = "assessment_answers"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    assessment_id = Column(String(36), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    question_id = Column(String(36), nullable=True)
    score = Column(Float, default=0.0)
    confidence = Column(Float, default=0.9)
    passed = Column(Boolean, default=False)
    transcript = Column(Text, nullable=True)
    language = Column(String(10), default="en")
    answers_json = Column(JSON, default=dict)
    feedback_notes = Column(Text, nullable=True)
    completed_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    worker = relationship("WorkerProfile", back_populates="assessment_answers")
    assessment = relationship("Assessment", back_populates="answers")

class TrustScore(Base):
    __tablename__ = "trust_scores"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), unique=True, nullable=False, index=True)
    overall_score = Column(Float, default=45.0, nullable=False)
    assessment_score = Column(Float, default=0.0)      # 25% weight
    evidence_score = Column(Float, default=0.0)        # 20% weight
    work_history_score = Column(Float, default=0.0)    # 20% weight
    peer_score = Column(Float, default=0.0)            # 10% weight
    rating_score = Column(Float, default=0.0)          # 15% weight
    profile_completion_score = Column(Float, default=0.0) # 10% weight
    badge_level = Column(String(20), default=TrustBadgeLevel.BRONZE.value)
    confidence_level = Column(Float, default=0.85)
    breakdown_json = Column(JSON, default=dict)
    strengths_json = Column(JSON, default=list)
    missing_evidence_json = Column(JSON, default=list)
    improvement_recommendations_json = Column(JSON, default=list)
    last_calculated_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="trust_score")

class PeerReference(Base):
    __tablename__ = "peer_references"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    referrer_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    referee_name = Column(String(255), nullable=False)
    referee_phone = Column(String(20), nullable=False)
    referee_relation = Column(String(100), nullable=False) # Master Craftsman, Sarpanch, Contractor, Fellow Worker
    referee_village = Column(String(100), nullable=True)
    skill_endorsed = Column(String(100), nullable=False)
    rating = Column(Integer, default=5)
    comment = Column(Text, nullable=True)
    status = Column(String(30), default=PeerReferenceStatus.REQUESTED.value)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="peer_references", foreign_keys=[worker_id])

class WorkHistory(Base):
    __tablename__ = "work_history"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    project_title = Column(String(255), nullable=False)
    employer_name = Column(String(255), nullable=False)
    employer_contact = Column(String(50), nullable=True)
    skill_used = Column(String(100), nullable=False)
    location = Column(String(255), nullable=True)
    duration = Column(String(100), default="3 days")
    payment_received = Column(Float, default=0.0)
    rating_score = Column(Float, default=5.0)
    completion_date = Column(DateTime, default=datetime.utcnow)
    verified = Column(Boolean, default=True)
    verification_source = Column(String(100), default="Platform Verified Job")
    verified_by_employer_id = Column(String(36), ForeignKey("employer_profiles.id", ondelete="SET NULL"), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    verification_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="work_histories")

class Agreement(Base):
    __tablename__ = "agreements"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    employer_id = Column(String(36), ForeignKey("employer_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    agreed_wage = Column(Float, nullable=False)
    wage_type = Column(String(30), default="DAILY")
    fair_wage_reference = Column(Float, nullable=True)   # recommended benchmark
    scope_text = Column(Text, nullable=True)              # scope of work
    required_skills_text = Column(Text, nullable=True)    # skills required
    cancellation_terms = Column(Text, nullable=True)
    responsibilities_text = Column(Text, nullable=True)
    completion_criteria = Column(Text, nullable=True)
    start_date = Column(DateTime, nullable=False)
    expected_end_date = Column(DateTime, nullable=True)
    terms_text = Column(Text, nullable=False)
    terms_audio_url = Column(String(500), nullable=True)
    version_number = Column(Integer, default=1)
    modification_locked = Column(Boolean, default=False)  # True when ACTIVE
    # Worker confirmation
    worker_signed = Column(Boolean, default=False)
    employer_signed = Column(Boolean, default=False)
    worker_signed_at = Column(DateTime, nullable=True)
    employer_signed_at = Column(DateTime, nullable=True)
    worker_signature_data = Column(Text, nullable=True)
    employer_signature_data = Column(Text, nullable=True)
    # Cancellation
    cancel_requested_by = Column(String(100), nullable=True)
    cancel_reason = Column(Text, nullable=True)
    cancel_requested_at = Column(DateTime, nullable=True)
    status = Column(String(30), default=AgreementStatus.DRAFT.value, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    job = relationship("Job", back_populates="agreements")
    worker = relationship("WorkerProfile", back_populates="agreements")
    employer = relationship("EmployerProfile", back_populates="agreements")
    payments = relationship("Payment", back_populates="agreement")
    versions = relationship("AgreementVersion", back_populates="agreement", cascade="all, delete-orphan")

class AgreementVersion(Base):
    """Immutable audit record for every agreement modification request."""
    __tablename__ = "agreement_versions"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    agreement_id = Column(String(36), ForeignKey("agreements.id", ondelete="CASCADE"), nullable=False, index=True)
    version_number = Column(Integer, nullable=False)
    changed_by_user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    changed_by_role = Column(String(20), nullable=False)  # WORKER or EMPLOYER
    change_reason = Column(Text, nullable=False)
    previous_terms = Column(JSON, default=dict)  # snapshot of old terms
    new_terms = Column(JSON, default=dict)        # snapshot of new terms
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    agreement = relationship("Agreement", back_populates="versions")


class CompletionEvidence(Base):
    """Photos/notes submitted by worker when marking job complete."""
    __tablename__ = "completion_evidences"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    agreement_id = Column(String(36), ForeignKey("agreements.id", ondelete="CASCADE"), nullable=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    completion_notes = Column(Text, nullable=True)
    completion_date = Column(DateTime, default=datetime.utcnow)
    photo_urls = Column(JSON, default=list)    # list of uploaded photo URLs
    video_url = Column(String(500), nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    job = relationship("Job", back_populates="completion_evidences")


class Payment(Base):
    __tablename__ = "payments"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    agreement_id = Column(String(36), ForeignKey("agreements.id", ondelete="CASCADE"), nullable=True)
    employer_id = Column(String(36), ForeignKey("employer_profiles.id", ondelete="CASCADE"), nullable=False)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False)
    amount = Column(Float, nullable=False)
    payment_type = Column(String(40), default=PaymentType.ESCROW_DEPOSIT.value)
    status = Column(String(30), default=PaymentStatus.FUNDED.value, index=True)
    transaction_id = Column(String(100), default=generate_uuid, unique=True)
    transaction_ref = Column(String(100), default=generate_uuid)
    simulation_badge = Column(String(150), default="DEMO PAYMENT — No real money is transferred.")
    payment_method = Column(String(50), default="UPI / Bank Simulator")
    funded_at = Column(DateTime, nullable=True)
    completion_approved_at = Column(DateTime, nullable=True)
    released_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    job = relationship("Job", back_populates="payments")
    agreement = relationship("Agreement", back_populates="payments")

class JobCompletion(Base):
    __tablename__ = "job_completions"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    agreement_id = Column(String(36), ForeignKey("agreements.id", ondelete="CASCADE"), nullable=True)
    completed_date = Column(DateTime, default=datetime.utcnow)
    worker_notes = Column(Text, nullable=True)
    employer_acknowledgement = Column(Text, nullable=True)
    proof_photo_url = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Rating(Base):
    __tablename__ = "ratings"
    __table_args__ = (
        UniqueConstraint('job_id', 'rater_id', 'ratee_id', name='uq_job_rater_ratee'),
    )

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    rater_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    ratee_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    rater_role = Column(String(20), nullable=False)
    score = Column(Float, default=5.0)
    quality_rating = Column(Integer, default=5)
    reliability_rating = Column(Integer, default=5)
    communication_rating = Column(Integer, default=5)
    professionalism_rating = Column(Integer, default=5)
    punctuality_rating = Column(Integer, default=5)
    category_scores_json = Column(JSON, default=dict)
    is_flagged = Column(Boolean, default=False)
    flag_reason = Column(String(255), nullable=True)
    review_text = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    job = relationship("Job", back_populates="ratings")

class Dispute(Base):
    __tablename__ = "disputes"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    agreement_id = Column(String(36), ForeignKey("agreements.id", ondelete="CASCADE"), nullable=True)
    raised_by_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    against_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(50), default="OTHER")
    reason = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    evidence_urls = Column(JSON, default=list)
    evidence_timeline_json = Column(JSON, default=list)
    status = Column(String(30), default=DisputeStatus.OPEN.value)
    timeline_status = Column(String(30), default="OPEN")
    resolution_notes = Column(Text, nullable=True)
    admin_decision = Column(String(50), nullable=True)
    refund_amount = Column(Float, default=0.0)
    split_ratio = Column(Float, default=0.0)
    trust_penalty_target = Column(String(50), nullable=True)
    assigned_admin_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_by_admin_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    job = relationship("Job", back_populates="disputes")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False)
    entity_type = Column(String(50), nullable=True)
    entity_id = Column(String(36), nullable=True)
    is_read = Column(Boolean, default=False, index=True)
    action_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    actor_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(100), nullable=False)
    entity_id = Column(String(36), nullable=True)
    metadata_json = Column(JSON, default=dict)
    ip_address = Column(String(50), default="127.0.0.1")
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    actor = relationship("User", back_populates="audit_logs", foreign_keys=[actor_id])

class WorkerAvailability(Base):
    __tablename__ = "worker_availability"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(DateTime, default=datetime.utcnow)
    status = Column(String(30), default=WorkerAvailabilityStatus.AVAILABLE.value)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    worker = relationship("WorkerProfile", back_populates="availability_logs")

class VoiceMessage(Base):
    __tablename__ = "voice_messages"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    sender_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    audio_url = Column(String(500), nullable=False)
    transcript = Column(Text, nullable=True)
    language = Column(String(10), default="en")
    duration_seconds = Column(Integer, default=0)
    is_listened = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class Translation(Base):
    __tablename__ = "translations"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    lang_code = Column(String(10), nullable=False, index=True)
    key = Column(String(100), nullable=False, index=True)
    text_value = Column(Text, nullable=False)
    category = Column(String(50), default="UI")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class OTPSession(Base):
    __tablename__ = "otp_sessions"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    phone = Column(String(20), nullable=False, index=True)
    otp_code_hashed = Column(String(255), nullable=False)
    purpose = Column(String(50), default="LOGIN") # LOGIN, REGISTER
    expires_at = Column(DateTime, nullable=False)
    is_used = Column(Boolean, default=False)
    attempts = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    worker = relationship("WorkerProfile", back_populates="saved_jobs")

class Message(Base):
    __tablename__ = "messages"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    sender_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    job_id = Column(String(36), ForeignKey("jobs.id", ondelete="SET NULL"), nullable=True)
    message_text = Column(Text, nullable=False)
    original_text = Column(Text, nullable=True)
    original_language = Column(String(10), default="en")
    translated_text = Column(Text, nullable=True)
    target_language = Column(String(10), default="en")
    translation_confidence = Column(Float, default=1.0)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class FairWageBenchmark(Base):
    __tablename__ = "fair_wage_benchmarks"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    trade_category = Column(String(100), nullable=False, index=True)
    skill = Column(String(100), nullable=False, index=True)
    state = Column(String(100), nullable=False, index=True)
    district = Column(String(100), nullable=False, index=True)
    min_daily_wage = Column(Float, nullable=False)
    recommended_low = Column(Float, nullable=False)
    recommended_high = Column(Float, nullable=False)
    month_year = Column(String(20), default="2026-09", nullable=False)
    version = Column(Integer, default=1, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AccessAuditLog(Base):
    __tablename__ = "access_audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid, index=True)
    viewer_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    worker_id = Column(String(36), ForeignKey("worker_profiles.id", ondelete="CASCADE"), nullable=False, index=True)
    resource_type = Column(String(50), nullable=False) # EVIDENCE, PROFILE, TRUST_CARD
    resource_id = Column(String(36), nullable=True)
    purpose = Column(Text, nullable=True)
    ip_address = Column(String(50), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)



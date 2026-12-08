from enum import Enum

class UserRole(str, Enum):
    WORKER = "WORKER"
    EMPLOYER = "EMPLOYER"
    ADMIN = "ADMIN"

class VerificationStatus(str, Enum):
    PENDING = "PENDING"
    UNDER_REVIEW = "UNDER_REVIEW"
    VERIFIED = "VERIFIED"
    REQUIRES_REVIEW = "REQUIRES_REVIEW"
    REJECTED = "REJECTED"

class EvidenceType(str, Enum):
    ID_PROOF = "ID_PROOF"
    CERTIFICATE = "CERTIFICATE"
    WORK_PHOTO = "WORK_PHOTO"
    WORK_VIDEO = "WORK_VIDEO"
    PORTFOLIO = "PORTFOLIO"
    GOVERNMENT_ID = "GOVERNMENT_ID"

class WorkerAvailabilityStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    AVAILABLE_FROM = "AVAILABLE_FROM"
    BUSY = "BUSY"
    NOT_AVAILABLE = "NOT_AVAILABLE"

class JobStatus(str, Enum):
    DRAFT = "DRAFT"
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"

class ApplicationStatus(str, Enum):
    APPLIED = "APPLIED"
    SHORTLISTED = "SHORTLISTED"
    OFFER_MADE = "OFFER_MADE"
    OFFERED = "OFFERED"
    ACCEPTED = "ACCEPTED"
    HIRED = "HIRED"
    REJECTED = "REJECTED"
    WITHDRAWN = "WITHDRAWN"

class AgreementStatus(str, Enum):
    DRAFT = "DRAFT"
    PENDING_WORKER_SIGN = "PENDING_WORKER_SIGN"
    PENDING_EMPLOYER_CONFIRM = "PENDING_EMPLOYER_CONFIRM"
    MODIFICATION_REQUESTED = "MODIFICATION_REQUESTED"
    ACTIVE = "ACTIVE"
    COMPLETION_PENDING = "COMPLETION_PENDING"
    COMPLETED = "COMPLETED"
    CANCEL_REQUESTED = "CANCEL_REQUESTED"
    CANCELLED = "CANCELLED"
    TERMINATED = "TERMINATED"


class PaymentStatus(str, Enum):
    PENDING = "PENDING"
    FUNDED = "FUNDED"           # Employer funded escrow
    ESCROWED = "ESCROWED"       # legacy alias
    COMPLETION_PENDING = "COMPLETION_PENDING"  # worker submitted completion
    PAYMENT_PENDING = "PAYMENT_PENDING"        # employer approved completion
    PAYMENT_RELEASED = "PAYMENT_RELEASED"      # employer released payment
    RELEASED = "RELEASED"       # legacy alias
    REFUNDED = "REFUNDED"


class CompletionStatus(str, Enum):
    NOT_SUBMITTED = "NOT_SUBMITTED"
    SUBMITTED = "SUBMITTED"
    APPROVED = "APPROVED"
    DISPUTED = "DISPUTED"

class PaymentType(str, Enum):
    ESCROW_DEPOSIT = "ESCROW_DEPOSIT"
    MILESTONE_RELEASE = "MILESTONE_RELEASE"
    FINAL_RELEASE = "FINAL_RELEASE"
    DISPUTE_REFUND = "DISPUTE_REFUND"

class DisputeStatus(str, Enum):
    OPEN = "OPEN"
    UNDER_REVIEW = "UNDER_REVIEW"
    RESOLVED = "RESOLVED"
    DISMISSED = "DISMISSED"

class PeerReferenceStatus(str, Enum):
    REQUESTED = "REQUESTED"
    SUBMITTED = "SUBMITTED"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"

class Language(str, Enum):
    EN = "en"
    HI = "hi"
    TE = "te"

class TrustBadgeLevel(str, Enum):
    BRONZE = "BRONZE"
    SILVER = "SILVER"
    GOLD = "GOLD"
    PLATINUM = "PLATINUM"

# Regional Fair Wage Benchmark Table (INR per day / gig unit)
# Structured by trade, experience tier, and region tier for explainable wage recommendations
REGIONAL_WAGE_BENCHMARKS = {
    "Electrician": {
        "entry": (450, 600),
        "mid": (600, 850),
        "expert": (850, 1200),
    },
    "Plumber": {
        "entry": (400, 550),
        "mid": (550, 750),
        "expert": (750, 1100),
    },
    "Carpenter": {
        "entry": (500, 650),
        "mid": (650, 900),
        "expert": (900, 1300),
    },
    "Masonry": {
        "entry": (450, 600),
        "mid": (600, 800),
        "expert": (800, 1150),
    },
    "Solar Technician": {
        "entry": (550, 750),
        "mid": (750, 1050),
        "expert": (1050, 1600),
    },
    "Organic Farmer": {
        "entry": (350, 450),
        "mid": (450, 650),
        "expert": (650, 950),
    },
    "Handloom Weaver": {
        "entry": (400, 550),
        "mid": (550, 800),
        "expert": (800, 1200),
    },
    "Metal Fabricator / Welder": {
        "entry": (500, 700),
        "mid": (700, 950),
        "expert": (950, 1400),
    }
}

from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel

from backend.app.database.session import get_db
from backend.app.models.models import User, WorkerProfile, EmployerProfile
from backend.app.auth.dependencies import get_current_user
from backend.app.services.audit_service import create_audit_log

router = APIRouter(prefix="/account", tags=["Account Management & Privacy"])


class AccountDeletionRequest(BaseModel):
    reason: Optional[str] = "User requested account deletion"
    confirm_phrase: str  # Must equal "DELETE MY ACCOUNT"


@router.delete("")
@router.post("/delete")
def request_account_deletion(
    req: AccountDeletionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Deletes/Anonymizes user account data according to privacy policy.
    Sets account_status to DELETION_REQUESTED.
    Anonymizes personal identification (PII) while preserving legally required audit logs.
    """
    if req.confirm_phrase.strip().upper() != "DELETE MY ACCOUNT":
        raise HTTPException(
            status_code=400,
            detail="Confirmation phrase mismatch. Please type 'DELETE MY ACCOUNT' to proceed."
        )

    # 1. Update User status
    current_user.account_status = "DELETION_REQUESTED"
    current_user.is_active = False
    current_user.deletion_requested_at = datetime.utcnow()

    # 2. Anonymize PII contact info
    orig_phone = current_user.phone
    current_user.phone = f"ANON_{current_user.id[:8]}"
    if current_user.email:
        current_user.email = f"anon_{current_user.id[:8]}@deleted.local"

    # 3. Anonymize Worker Profile PII if exists
    if current_user.worker_profile:
        wp = current_user.worker_profile
        wp.full_name = "Anonymized Worker"
        wp.bio = "Account deleted by user request."
        wp.village = "ANONYMIZED"
        wp.aadhaar_encrypted = None
        wp.bank_details_encrypted = None
        wp.private_phone_encrypted = None

    # 4. Anonymize Employer Profile PII if exists
    if current_user.employer_profile:
        ep = current_user.employer_profile
        ep.organization_name = "Anonymized Employer"
        ep.contact_person = "Anonymized Contact"

    db.commit()

    # 5. Append Audit Log (Preserved for dispute & legal anti-fraud retention compliance)
    create_audit_log(
        db=db,
        action="USER_ACCOUNT_DELETION_REQUESTED",
        entity_type="USER",
        entity_id=current_user.id,
        actor_id=current_user.id,
        metadata={
            "reason": req.reason,
            "original_phone_masked": f"***{orig_phone[-4:]}" if orig_phone else "N/A",
            "policy_notice": "Personal data anonymized. Immutable audit history retained for legal compliance."
        }
    )

    return {
        "success": True,
        "message": "Account deletion request processed successfully. Personal identification data anonymized.",
        "account_status": "DELETION_REQUESTED",
        "retention_policy": "Audit logs retained for legal and anti-fraud compliance."
    }

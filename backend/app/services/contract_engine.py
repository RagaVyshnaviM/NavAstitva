"""
NAVASTITVA — Contract & Payment State Machine Engine
Backend-enforced state transitions. Frontend cannot bypass this logic.

Valid payment lifecycle:
  OFFER_MADE
  → Agreement(DRAFT)
  → Worker confirms → PENDING_EMPLOYER_CONFIRM
  → Employer confirms → ACTIVE  (Job = IN_PROGRESS)
  → Employer funds   → PAYMENT_FUNDED
  → Worker completes → COMPLETION_PENDING
  → Employer approves→ PAYMENT_PENDING
  → Employer releases→ PAYMENT_RELEASED

Any out-of-order transition raises HTTP 409.
"""
from datetime import datetime
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from fastapi import HTTPException

from backend.app.models.models import (
    Agreement, AgreementVersion, Job, Payment, CompletionEvidence,
    WorkerProfile, EmployerProfile, User, Notification
)
from backend.app.utils.constants import (
    AgreementStatus, PaymentStatus, PaymentType, JobStatus,
    ApplicationStatus, WorkerAvailabilityStatus, CompletionStatus
)
from backend.app.services.notification_service import send_notification
from backend.app.services.audit_service import create_audit_log


# ─── Internal helpers ────────────────────────────────────────────────────────

def _snapshot(ag: Agreement) -> Dict[str, Any]:
    """Capture current agreement terms as a JSON snapshot for versioning."""
    return {
        "terms_text": ag.terms_text,
        "agreed_wage": ag.agreed_wage,
        "wage_type": ag.wage_type,
        "scope_text": ag.scope_text,
        "required_skills_text": ag.required_skills_text,
        "cancellation_terms": ag.cancellation_terms,
        "responsibilities_text": ag.responsibilities_text,
        "completion_criteria": ag.completion_criteria,
        "start_date": str(ag.start_date),
        "expected_end_date": str(ag.expected_end_date) if ag.expected_end_date else None,
        "version_number": ag.version_number,
    }


def _notify_both(db: Session, ag: Agreement, title: str, message: str, ntype: str):
    """Helper to send notification to both worker and employer."""
    if ag.worker and ag.worker.user_id:
        send_notification(
            db=db, user_id=ag.worker.user_id,
            title=title, message=message,
            notification_type=ntype,
            entity_type="AGREEMENT", entity_id=ag.id,
            action_url=f"/agreements/{ag.id}"
        )
    if ag.employer and ag.employer.user_id:
        send_notification(
            db=db, user_id=ag.employer.user_id,
            title=title, message=message,
            notification_type=ntype,
            entity_type="AGREEMENT", entity_id=ag.id,
            action_url=f"/agreements/{ag.id}"
        )


# ─── State machine transitions ────────────────────────────────────────────────

def create_agreement_from_acceptance(
    db: Session,
    job: Job,
    worker: WorkerProfile,
    employer: EmployerProfile,
    application_id: Optional[str] = None
) -> Agreement:
    """
    Called automatically when employer makes/accepts an offer.
    Creates Agreement in DRAFT status awaiting worker confirmation.
    """
    scope = (
        f"Worker will perform {job.trade_category} work as described: {job.description[:400]}"
    )
    completion_criteria = (
        f"Satisfactory completion of all tasks described in the scope. "
        f"Worker submits photographic evidence. Employer confirms completion within 3 working days."
    )
    cancellation_terms = (
        "Either party may cancel before job start with 24-hour notice. "
        "Cancellation after job start requires dispute resolution. "
        "Funded escrow is returned to employer if work not started. "
        "After payment release, cancellation is not permitted."
    )
    responsibilities = (
        f"Worker: Complete all assigned {job.trade_category} tasks professionally. "
        f"Arrive on time, provide quality evidence on completion.\n"
        f"Employer: Provide safe working environment, materials as agreed, "
        f"confirm completion within 3 days of submission."
    )

    terms_full = (
        f"NAVASTITVA DIGITAL WORK AGREEMENT\n"
        f"{'='*50}\n"
        f"Job: {job.title}\n"
        f"Trade: {job.trade_category}\n"
        f"Location: {job.location_village or ''}, {job.location_district}, {job.location_state}\n"
        f"Duration: {job.duration_days} day(s) from {job.start_date.strftime('%d %b %Y')}\n"
        f"Payment: ₹{job.wage_amount} ({job.wage_type})\n"
        f"\nSCOPE OF WORK:\n{scope}\n"
        f"\nRESPONSIBILITIES:\n{responsibilities}\n"
        f"\nCOMPLETION CRITERIA:\n{completion_criteria}\n"
        f"\nCANCELLATION TERMS:\n{cancellation_terms}\n"
        f"\nDISPUTE PROCESS:\nDisputes are resolved through the NavAstitva arbitration system. "
        f"Both parties agree to abide by platform guidelines.\n"
        f"\n[DEMO SIMULATION — This is a demonstration agreement. No real legal obligations created.]"
    )

    ag = Agreement(
        job_id=job.id,
        worker_id=worker.id,
        employer_id=employer.id,
        agreed_wage=job.wage_amount,
        wage_type=job.wage_type,
        fair_wage_reference=job.escrow_amount if job.escrow_amount else None,
        scope_text=scope,
        required_skills_text=", ".join(job.required_skills) if job.required_skills else job.trade_category,
        cancellation_terms=cancellation_terms,
        responsibilities_text=responsibilities,
        completion_criteria=completion_criteria,
        start_date=job.start_date,
        expected_end_date=datetime.fromtimestamp(
            job.start_date.timestamp() + job.duration_days * 86400
        ),
        terms_text=terms_full,
        version_number=1,
        modification_locked=False,
        worker_signed=False,
        employer_signed=False,
        status=AgreementStatus.DRAFT.value,
    )
    db.add(ag)
    db.flush()  # get ag.id

    # Notify worker
    if worker.user_id:
        send_notification(
            db=db, user_id=worker.user_id,
            title="New Agreement Ready",
            message=f"An agreement for '{job.title}' is ready for your review and confirmation.",
            notification_type="AGREEMENT_CREATED",
            entity_type="AGREEMENT", entity_id=ag.id,
            action_url=f"/agreements/{ag.id}"
        )

    create_audit_log(
        db=db, action="AGREEMENT_CREATED", entity_type="AGREEMENT",
        entity_id=ag.id, actor_id=employer.user_id,
        metadata={"job": job.title, "worker": worker.full_name}
    )
    return ag


def worker_confirm_agreement(
    db: Session, ag: Agreement, worker: WorkerProfile
) -> Agreement:
    """Worker accepts/confirms agreement → PENDING_EMPLOYER_CONFIRM."""
    if ag.status not in (AgreementStatus.DRAFT.value, AgreementStatus.PENDING_WORKER_SIGN.value,
                          AgreementStatus.MODIFICATION_REQUESTED.value):
        raise HTTPException(
            status_code=409,
            detail=f"Agreement cannot be confirmed by worker in status '{ag.status}'."
        )
    if ag.modification_locked:
        raise HTTPException(
            status_code=409,
            detail="Agreement is locked. Terms cannot be changed after activation."
        )

    ag.worker_signed = True
    ag.worker_signed_at = datetime.utcnow()
    ag.worker_signature_data = "DIGITAL_WORKER_CONFIRMED"
    ag.status = AgreementStatus.PENDING_EMPLOYER_CONFIRM.value

    if ag.employer and ag.employer.user_id:
        send_notification(
            db=db, user_id=ag.employer.user_id,
            title="Worker Confirmed Agreement",
            message=f"{worker.full_name} has confirmed the agreement for '{ag.job.title if ag.job else 'Job'}'. Please review and confirm.",
            notification_type="AGREEMENT_WORKER_CONFIRMED",
            entity_type="AGREEMENT", entity_id=ag.id,
            action_url=f"/agreements/{ag.id}"
        )

    create_audit_log(db=db, action="WORKER_CONFIRMED_AGREEMENT", entity_type="AGREEMENT",
                     entity_id=ag.id, actor_id=worker.user_id,
                     metadata={"worker": worker.full_name})
    return ag


def worker_decline_agreement(
    db: Session, ag: Agreement, worker: WorkerProfile, reason: str
) -> Agreement:
    """Worker declines agreement → TERMINATED."""
    if ag.status in (AgreementStatus.ACTIVE.value, AgreementStatus.COMPLETED.value,
                     AgreementStatus.PAYMENT_RELEASED.value if hasattr(AgreementStatus, 'PAYMENT_RELEASED') else "PAYMENT_RELEASED"):
        raise HTTPException(
            status_code=409,
            detail=f"Agreement cannot be declined in status '{ag.status}'."
        )

    ag.status = AgreementStatus.TERMINATED.value
    ag.cancel_reason = reason
    ag.cancel_requested_at = datetime.utcnow()
    ag.cancel_requested_by = "WORKER"

    if ag.employer and ag.employer.user_id:
        send_notification(
            db=db, user_id=ag.employer.user_id,
            title="Worker Declined Agreement",
            message=f"{worker.full_name} declined the agreement. Reason: {reason[:100]}",
            notification_type="AGREEMENT_DECLINED",
            entity_type="AGREEMENT", entity_id=ag.id,
            action_url=f"/agreements/{ag.id}"
        )

    create_audit_log(db=db, action="WORKER_DECLINED_AGREEMENT", entity_type="AGREEMENT",
                     entity_id=ag.id, actor_id=worker.user_id,
                     metadata={"reason": reason})
    return ag


def employer_confirm_agreement(
    db: Session, ag: Agreement, employer: EmployerProfile
) -> Agreement:
    """
    Employer confirms → Agreement ACTIVE, Job IN_PROGRESS.
    After this, terms are locked.
    """
    if ag.status != AgreementStatus.PENDING_EMPLOYER_CONFIRM.value:
        raise HTTPException(
            status_code=409,
            detail=f"Employer can only confirm when agreement is in PENDING_EMPLOYER_CONFIRM status. Current: '{ag.status}'."
        )

    ag.employer_signed = True
    ag.employer_signed_at = datetime.utcnow()
    ag.employer_signature_data = "DIGITAL_EMPLOYER_CONFIRMED"
    ag.status = AgreementStatus.ACTIVE.value
    ag.modification_locked = True  # Terms now locked

    # Update job status
    job = ag.job
    if job:
        job.status = JobStatus.IN_PROGRESS.value

    # Worker becomes BUSY
    if ag.worker:
        ag.worker.availability_status = WorkerAvailabilityStatus.BUSY.value

    _notify_both(
        db=db, ag=ag,
        title="Agreement Activated — Job is Now Active",
        message=f"Both parties have confirmed. The agreement for '{job.title if job else 'Job'}' is now ACTIVE. Employer should fund the escrow to proceed.",
        ntype="AGREEMENT_ACTIVATED"
    )

    create_audit_log(db=db, action="EMPLOYER_CONFIRMED_AGREEMENT", entity_type="AGREEMENT",
                     entity_id=ag.id, actor_id=employer.user_id,
                     metadata={"status": ag.status, "job_status": "IN_PROGRESS"})
    return ag


def request_modification(
    db: Session, ag: Agreement, requester_user_id: str,
    requester_role: str, reason: str, new_terms: Dict[str, Any]
) -> AgreementVersion:
    """
    Either party can request a modification.
    Creates an AgreementVersion record; sets agreement to MODIFICATION_REQUESTED.
    Requires mutual re-confirmation from both parties.
    """
    if ag.status in (AgreementStatus.COMPLETED.value, AgreementStatus.CANCELLED.value,
                     AgreementStatus.TERMINATED.value):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot modify agreement in status '{ag.status}'."
        )

    # Unlock for mutual re-confirmation
    ag.modification_locked = False

    prev_snapshot = _snapshot(ag)

    # Apply new terms if provided
    if "agreed_wage" in new_terms and new_terms["agreed_wage"]:
        ag.agreed_wage = float(new_terms["agreed_wage"])
    if "scope_text" in new_terms and new_terms["scope_text"]:
        ag.scope_text = new_terms["scope_text"]
    if "responsibilities_text" in new_terms and new_terms["responsibilities_text"]:
        ag.responsibilities_text = new_terms["responsibilities_text"]
    if "terms_text" in new_terms and new_terms["terms_text"]:
        ag.terms_text = new_terms["terms_text"]
    if "cancellation_terms" in new_terms and new_terms["cancellation_terms"]:
        ag.cancellation_terms = new_terms["cancellation_terms"]
    if "custom_conditions" in new_terms and new_terms["custom_conditions"]:
        ag.custom_conditions_clause = new_terms["custom_conditions"]
    if "custom_conditions_clause" in new_terms and new_terms["custom_conditions_clause"]:
        ag.custom_conditions_clause = new_terms["custom_conditions_clause"]
    if "extension_clause" in new_terms and new_terms["extension_clause"]:
        ag.extension_clause = new_terms["extension_clause"]
    if "completion_criteria" in new_terms and new_terms["completion_criteria"]:
        ag.completion_criteria = new_terms["completion_criteria"]

    ag.version_number = (ag.version_number or 1) + 1
    ag.status = AgreementStatus.MODIFICATION_REQUESTED.value
    # Reset signatures — both must confirm again
    ag.worker_signed = False
    ag.employer_signed = False
    ag.worker_signed_at = None
    ag.employer_signed_at = None

    version = AgreementVersion(
        agreement_id=ag.id,
        version_number=ag.version_number,
        changed_by_user_id=requester_user_id,
        changed_by_role=requester_role,
        change_reason=reason,
        previous_terms=prev_snapshot,
        new_terms=_snapshot(ag),
    )
    db.add(version)

    _notify_both(
        db=db, ag=ag,
        title="Agreement Modification Requested",
        message=f"A modification has been requested for the agreement. Reason: {reason[:100]}. Please review and re-confirm.",
        ntype="AGREEMENT_MODIFIED"
    )
    return version


def fund_job(
    db: Session, ag: Agreement, employer: EmployerProfile
) -> Payment:
    """
    Employer funds escrow (DEMO ONLY).
    Creates Payment record with status FUNDED.
    """
    if ag.status != AgreementStatus.ACTIVE.value:
        raise HTTPException(
            status_code=409,
            detail=f"Job can only be funded when agreement is ACTIVE. Current: '{ag.status}'."
        )

    # Check if already funded
    existing = db.query(Payment).filter(
        Payment.agreement_id == ag.id,
        Payment.status.in_([PaymentStatus.FUNDED.value, PaymentStatus.COMPLETION_PENDING.value,
                             PaymentStatus.PAYMENT_PENDING.value, PaymentStatus.PAYMENT_RELEASED.value])
    ).first()
    if existing:
        raise HTTPException(
            status_code=409,
            detail=f"Job is already funded. Payment status: {existing.status}."
        )

    job = ag.job
    amount = ag.agreed_wage * (job.duration_days if job else 1)

    payment = Payment(
        job_id=ag.job_id,
        agreement_id=ag.id,
        employer_id=ag.employer_id,
        worker_id=ag.worker_id,
        amount=amount,
        payment_type=PaymentType.ESCROW_DEPOSIT.value,
        status=PaymentStatus.FUNDED.value,
        funded_at=datetime.utcnow(),
        simulation_badge="DEMO PAYMENT — No real money is transferred.",
    )
    db.add(payment)

    # Update job escrow
    if job:
        job.escrow_funded = True
        job.escrow_amount = amount

    if ag.worker and ag.worker.user_id:
        send_notification(
            db=db, user_id=ag.worker.user_id,
            title="Escrow Funded — Work Can Begin",
            message=f"Employer has funded ₹{amount:.0f} into escrow for '{job.title if job else 'Job'}'. "
                    f"[DEMO: No real money transferred]",
            notification_type="PAYMENT_FUNDED",
            entity_type="PAYMENT", entity_id=payment.id,
            action_url=f"/worker/agreements"
        )

    create_audit_log(db=db, action="JOB_FUNDED", entity_type="PAYMENT",
                     entity_id=payment.id, actor_id=employer.user_id,
                     metadata={"amount": amount, "demo": True})
    return payment


def worker_submit_completion(
    db: Session, job: Job, agreement: Agreement, worker: WorkerProfile,
    notes: str, photo_urls: list, video_url: Optional[str], completion_date: datetime
) -> CompletionEvidence:
    """
    Worker marks job complete.
    Requires: agreement ACTIVE + payment FUNDED.
    """
    if agreement.status != AgreementStatus.ACTIVE.value:
        raise HTTPException(
            status_code=409,
            detail=f"Job cannot be marked complete when agreement status is '{agreement.status}'. Agreement must be ACTIVE."
        )

    payment = db.query(Payment).filter(
        Payment.agreement_id == agreement.id
    ).order_by(Payment.created_at.desc()).first()

    if not payment or payment.status != PaymentStatus.FUNDED.value:
        raise HTTPException(
            status_code=409,
            detail="Payment must be funded by employer before worker can submit completion."
        )

    # Create completion evidence
    evidence = CompletionEvidence(
        job_id=job.id,
        agreement_id=agreement.id,
        worker_id=worker.id,
        completion_notes=notes,
        completion_date=completion_date,
        photo_urls=photo_urls,
        video_url=video_url,
        submitted_at=datetime.utcnow(),
    )
    db.add(evidence)

    # Update payment and job statuses
    payment.status = PaymentStatus.COMPLETION_PENDING.value
    job.completion_status = CompletionStatus.SUBMITTED.value
    job.completion_submitted_at = datetime.utcnow()
    job.completion_notes = notes
    agreement.status = AgreementStatus.COMPLETION_PENDING.value

    if agreement.employer and agreement.employer.user_id:
        send_notification(
            db=db, user_id=agreement.employer.user_id,
            title="Worker Submitted Completion",
            message=f"{worker.full_name} has submitted work completion for '{job.title}'. Please review and approve.",
            notification_type="COMPLETION_SUBMITTED",
            entity_type="JOB", entity_id=job.id,
            action_url=f"/employer/contracts"
        )

    create_audit_log(db=db, action="WORK_COMPLETION_SUBMITTED", entity_type="JOB",
                     entity_id=job.id, actor_id=worker.user_id,
                     metadata={"photos": len(photo_urls), "notes": notes[:100] if notes else ""})
    return evidence


def employer_approve_completion(
    db: Session, job: Job, agreement: Agreement, employer: EmployerProfile
) -> Payment:
    """
    Employer approves work completion → PAYMENT_PENDING.
    """
    if agreement.status != AgreementStatus.COMPLETION_PENDING.value:
        raise HTTPException(
            status_code=409,
            detail=f"Completion can only be approved when agreement is in COMPLETION_PENDING. Current: '{agreement.status}'."
        )

    payment = db.query(Payment).filter(
        Payment.agreement_id == agreement.id,
        Payment.status == PaymentStatus.COMPLETION_PENDING.value
    ).first()

    if not payment:
        raise HTTPException(
            status_code=409,
            detail="No payment in COMPLETION_PENDING status found for this agreement."
        )

    payment.status = PaymentStatus.PAYMENT_PENDING.value
    payment.completion_approved_at = datetime.utcnow()
    job.completion_status = CompletionStatus.APPROVED.value
    job.completion_approved_at = datetime.utcnow()

    if agreement.worker and agreement.worker.user_id:
        send_notification(
            db=db, user_id=agreement.worker.user_id,
            title="Work Completion Approved!",
            message=f"Your completion for '{job.title}' has been approved. Payment will be released shortly.",
            notification_type="COMPLETION_APPROVED",
            entity_type="PAYMENT", entity_id=payment.id,
            action_url=f"/worker/earnings"
        )

    create_audit_log(db=db, action="COMPLETION_APPROVED", entity_type="JOB",
                     entity_id=job.id, actor_id=employer.user_id,
                     metadata={"payment_id": payment.id})
    return payment


def employer_request_revision(
    db: Session, job: Job, agreement: Agreement, employer: EmployerProfile, revision_notes: str
) -> Agreement:
    """
    Employer requests revision on submitted completion.
    Reverts agreement to ACTIVE and payment to FUNDED so worker can fix issues and re-submit.
    Job completion_status reverts to NOT_SUBMITTED with revision_notes.
    """
    if agreement.status != AgreementStatus.COMPLETION_PENDING.value:
        raise HTTPException(
            status_code=409,
            detail=f"Revision can only be requested when completion is pending review. Current: '{agreement.status}'."
        )

    payment = db.query(Payment).filter(
        Payment.agreement_id == agreement.id,
        Payment.status == PaymentStatus.COMPLETION_PENDING.value
    ).first()

    if payment:
        payment.status = PaymentStatus.FUNDED.value

    job.completion_status = CompletionStatus.NOT_SUBMITTED.value
    job.completion_notes = f"Revision requested: {revision_notes}"
    agreement.status = AgreementStatus.ACTIVE.value

    if agreement.worker and agreement.worker.user_id:
        send_notification(
            db=db, user_id=agreement.worker.user_id,
            title="Work Revision Requested",
            message=f"Employer requested revisions for '{job.title}': {revision_notes[:200]}. Please make updates and re-submit.",
            notification_type="REVISION_REQUESTED",
            entity_type="AGREEMENT", entity_id=agreement.id,
            action_url=f"/agreements/{agreement.id}"
        )

    create_audit_log(
        db=db, action="WORK_REVISION_REQUESTED", entity_type="JOB",
        entity_id=job.id, actor_id=employer.user_id,
        metadata={"revision_notes": revision_notes}
    )
    return agreement



def release_payment(
    db: Session, payment: Payment, agreement: Agreement,
    job: Job, employer: EmployerProfile
) -> Payment:
    """
    Final release — enforces all 6 conditions.
    HTTP 409 if any condition fails.
    """
    # Condition 1: Job must be accepted
    if job.status not in (JobStatus.IN_PROGRESS.value, JobStatus.COMPLETED.value):
        raise HTTPException(
            status_code=409,
            detail="Payment cannot be released: job must be IN_PROGRESS or COMPLETED."
        )

    # Condition 2: Agreement must be confirmed (ACTIVE or COMPLETION_PENDING or beyond)
    if agreement.status not in (AgreementStatus.ACTIVE.value,
                                  AgreementStatus.COMPLETION_PENDING.value,
                                  AgreementStatus.COMPLETED.value):
        raise HTTPException(
            status_code=409,
            detail=f"Payment cannot be released: agreement must be ACTIVE or COMPLETED. Current: '{agreement.status}'."
        )

    # Condition 3: Payment must be funded
    if payment.status not in (PaymentStatus.FUNDED.value, PaymentStatus.COMPLETION_PENDING.value,
                               PaymentStatus.PAYMENT_PENDING.value):
        raise HTTPException(
            status_code=409,
            detail=f"Payment cannot be released: payment status is '{payment.status}'. Must be FUNDED, COMPLETION_PENDING, or PAYMENT_PENDING."
        )

    # Condition 4: Worker must have submitted completion
    if job.completion_status == CompletionStatus.NOT_SUBMITTED.value:
        raise HTTPException(
            status_code=409,
            detail="Payment cannot be released until worker submits work completion evidence."
        )

    # Condition 5: Employer must have approved completion
    if job.completion_status != CompletionStatus.APPROVED.value:
        raise HTTPException(
            status_code=409,
            detail="Payment cannot be released until work completion is approved."
        )

    # Condition 6: No unresolved blocking dispute
    from backend.app.models.models import Dispute
    from backend.app.utils.constants import DisputeStatus
    open_dispute = db.query(Dispute).filter(
        Dispute.job_id == job.id,
        Dispute.status.in_([DisputeStatus.OPEN.value, DisputeStatus.UNDER_REVIEW.value])
    ).first()
    if open_dispute:
        raise HTTPException(
            status_code=409,
            detail="Payment cannot be released: there is an unresolved dispute on this job."
        )

    # All conditions met — release payment
    payment.status = PaymentStatus.PAYMENT_RELEASED.value
    payment.released_at = datetime.utcnow()
    agreement.status = AgreementStatus.COMPLETED.value
    job.status = JobStatus.COMPLETED.value
    job.completion_approved_at = datetime.utcnow()

    # Worker becomes AVAILABLE again
    if agreement.worker:
        agreement.worker.availability_status = WorkerAvailabilityStatus.AVAILABLE.value

    if agreement.worker and agreement.worker.user_id:
        send_notification(
            db=db, user_id=agreement.worker.user_id,
            title="Payment Released! ₹" + str(int(payment.amount)),
            message=f"₹{payment.amount:.0f} has been released for '{job.title}'. "
                    f"[DEMO: Transaction ID: {payment.transaction_id}. No real money transferred.]",
            notification_type="PAYMENT_RELEASED",
            entity_type="PAYMENT", entity_id=payment.id,
            action_url=f"/worker/earnings"
        )

    create_audit_log(db=db, action="PAYMENT_RELEASED", entity_type="PAYMENT",
                     entity_id=payment.id, actor_id=employer.user_id,
                     metadata={
                         "amount": payment.amount,
                         "transaction_id": payment.transaction_id,
                         "demo": True,
                         "all_6_conditions_verified": True
                     })
    return payment


def cancel_agreement(
    db: Session, ag: Agreement, initiator_user_id: str,
    initiator_role: str, reason: str
) -> Agreement:
    """Cancel agreement (before completion). Creates dispute flag if work started."""
    if ag.status in (AgreementStatus.COMPLETED.value, AgreementStatus.CANCELLED.value):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot cancel agreement in status '{ag.status}'."
        )

    # Check if payment was released
    payment = db.query(Payment).filter(
        Payment.agreement_id == ag.id,
        Payment.status == PaymentStatus.PAYMENT_RELEASED.value
    ).first()
    if payment:
        raise HTTPException(
            status_code=409,
            detail="Cannot cancel after payment has been released. An admin workflow is required."
        )

    was_active = ag.status == AgreementStatus.ACTIVE.value

    ag.status = AgreementStatus.CANCEL_REQUESTED.value
    ag.cancel_requested_by = initiator_role
    ag.cancel_reason = reason
    ag.cancel_requested_at = datetime.utcnow()

    # If agreement was active, auto-create dispute flag
    if was_active:
        from backend.app.models.models import Dispute, User
        from backend.app.utils.constants import DisputeStatus
        # Get the other party
        if initiator_role == "WORKER":
            against_user = ag.employer.user_id if ag.employer else None
        else:
            against_user = ag.worker.user_id if ag.worker else None

        if against_user:
            dispute = Dispute(
                job_id=ag.job_id,
                agreement_id=ag.id,
                raised_by_id=initiator_user_id,
                against_id=against_user,
                reason="CONTRACT_CANCELLATION",
                description=f"Agreement cancelled mid-work. Initiated by {initiator_role}. Reason: {reason}",
                status=DisputeStatus.OPEN.value,
            )
            db.add(dispute)

    _notify_both(
        db=db, ag=ag,
        title="Agreement Cancellation Requested",
        message=f"Cancellation requested by {initiator_role}. Reason: {reason[:100]}.",
        ntype="AGREEMENT_CANCELLED"
    )

    create_audit_log(db=db, action="AGREEMENT_CANCEL_REQUESTED", entity_type="AGREEMENT",
                     entity_id=ag.id, actor_id=initiator_user_id,
                     metadata={"reason": reason, "was_active": was_active})
    return ag


def get_contract_timeline(db: Session, ag: Agreement, job: Job) -> list:
    """Build a full chronological timeline for the contract tracking view."""
    events = []

    def ev(label: str, ts, done: bool, icon: str = "circle"):
        events.append({"label": label, "timestamp": ts, "done": done, "icon": icon})

    ev("Offer Made", ag.created_at, True, "handshake")
    ev("Agreement Created", ag.created_at, True, "file-text")
    ev("Worker Confirmed", ag.worker_signed_at, bool(ag.worker_signed), "user-check")
    ev("Employer Confirmed", ag.employer_signed_at, bool(ag.employer_signed), "building-2")
    ev("Job Active", ag.employer_signed_at if ag.employer_signed else None,
       ag.status in (AgreementStatus.ACTIVE.value, AgreementStatus.COMPLETION_PENDING.value,
                     AgreementStatus.COMPLETED.value),
       "briefcase")

    payment = db.query(Payment).filter(Payment.agreement_id == ag.id).order_by(Payment.created_at.desc()).first()
    if payment:
        ev("Escrow Funded", payment.funded_at, payment.funded_at is not None, "shield")
        ev("Work Completed", job.completion_submitted_at, job.completion_status != CompletionStatus.NOT_SUBMITTED.value, "check-circle")
        ev("Completion Approved", job.completion_approved_at, job.completion_status == CompletionStatus.APPROVED.value, "badge-check")
        ev("Payment Released", payment.released_at, payment.status == PaymentStatus.PAYMENT_RELEASED.value, "banknote")
    else:
        ev("Escrow Funded", None, False, "shield")
        ev("Work Completed", None, False, "check-circle")
        ev("Completion Approved", None, False, "badge-check")
        ev("Payment Released", None, False, "banknote")

    return events

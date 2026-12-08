import uuid
import logging
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from backend.app.models.models import Payment, Job, Agreement
from backend.app.utils.constants import PaymentStatus, PaymentType, AgreementStatus
from backend.app.services.notification_service import send_notification
from backend.app.services.audit_service import create_audit_log

logger = logging.getLogger("navastitva.payment")

def deposit_escrow(
    db: Session,
    job_id: str,
    employer_id: str,
    worker_id: str,
    amount: float,
    agreement_id: Optional[str] = None
) -> Payment:
    payment = Payment(
        job_id=job_id,
        agreement_id=agreement_id,
        employer_id=employer_id,
        worker_id=worker_id,
        amount=amount,
        payment_type=PaymentType.ESCROW_DEPOSIT.value,
        status=PaymentStatus.ESCROWED.value,
        transaction_ref=f"DEMO-TXN-{uuid.uuid4().hex[:10].upper()}",
        simulation_badge="[DEMO ESCROW SIMULATION - NO REAL MONEY MOVED]",
        payment_method="UPI / Bank Simulator"
    )
    db.add(payment)
    
    # Update job escrow status
    job = db.query(Job).filter(Job.id == job_id).first()
    if job:
        job.escrow_funded = True
        job.escrow_amount = amount

    db.commit()
    db.refresh(payment)

    # Notifications & Audit
    create_audit_log(
        db=db,
        action="ESCROW_FUNDED",
        entity_type="PAYMENT",
        entity_id=payment.id,
        actor_id=None,
        metadata={"amount": amount, "job_id": job_id}
    )

    return payment

def release_escrow(
    db: Session,
    payment_id: str,
    actor_id: Optional[str] = None,
    milestone_note: Optional[str] = "Job completed successfully"
) -> Payment:
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise ValueError("Payment record not found")

    payment.status = PaymentStatus.RELEASED.value
    payment.payment_type = PaymentType.FINAL_RELEASE.value
    payment.released_at = datetime.utcnow()
    db.commit()
    db.refresh(payment)

    create_audit_log(
        db=db,
        action="ESCROW_RELEASED",
        entity_type="PAYMENT",
        entity_id=payment.id,
        actor_id=actor_id,
        metadata={"amount": payment.amount, "note": milestone_note}
    )

    return payment

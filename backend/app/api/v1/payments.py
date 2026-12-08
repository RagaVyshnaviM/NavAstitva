"""
NAVASTITVA — Payments & Earnings API
Worker-side payment/earnings view. Employer payment transitions are via agreements API.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import Payment, WorkerProfile, Job, Agreement
from backend.app.auth.dependencies import get_current_worker
from backend.app.utils.constants import PaymentStatus

router = APIRouter(prefix="/payments", tags=["Payments & Earnings"])


@router.get("/earnings")
def get_worker_earnings(
    worker: WorkerProfile = Depends(get_current_worker),
    db: Session = Depends(get_db)
):
    payments = db.query(Payment).filter(
        Payment.worker_id == worker.id
    ).order_by(Payment.created_at.desc()).all()

    total_released = sum(
        p.amount for p in payments
        if p.status in (PaymentStatus.PAYMENT_RELEASED.value, PaymentStatus.RELEASED.value)
    )
    total_funded = sum(
        p.amount for p in payments
        if p.status in (PaymentStatus.FUNDED.value, PaymentStatus.ESCROWED.value,
                         PaymentStatus.COMPLETION_PENDING.value, PaymentStatus.PAYMENT_PENDING.value)
    )

    STATUS_DISPLAY = {
        PaymentStatus.FUNDED.value: "Escrow Funded",
        PaymentStatus.ESCROWED.value: "Escrowed",
        PaymentStatus.COMPLETION_PENDING.value: "Completion Under Review",
        PaymentStatus.PAYMENT_PENDING.value: "Ready to Release",
        PaymentStatus.PAYMENT_RELEASED.value: "Released ✓",
        PaymentStatus.RELEASED.value: "Released ✓",
        PaymentStatus.REFUNDED.value: "Refunded",
        PaymentStatus.PENDING.value: "Pending",
    }

    history = []
    for p in payments:
        ag = db.query(Agreement).filter(Agreement.id == p.agreement_id).first() if p.agreement_id else None
        history.append({
            "id": p.id,
            "job_id": p.job_id,
            "job_title": p.job.title if p.job else "Rural Employment",
            "agreement_id": p.agreement_id,
            "amount": p.amount,
            "status": p.status,
            "status_display": STATUS_DISPLAY.get(p.status, p.status),
            "payment_type": p.payment_type,
            "transaction_id": p.transaction_id,
            "transaction_ref": p.transaction_ref,
            "simulation_badge": p.simulation_badge,
            "payment_method": p.payment_method,
            "funded_at": p.funded_at,
            "completion_approved_at": p.completion_approved_at,
            "released_at": p.released_at,
            "date": p.released_at or p.funded_at or p.created_at,
        })

    return {
        "total_earnings_inr": total_released,
        "escrow_locked_inr": total_funded,
        "transactions_count": len(payments),
        "history": history,
        "simulation_disclaimer": (
            "All financial figures and escrow locks are simulated for demonstration. "
            "No real banking or UPI transactions are executed."
        )
    }


@router.get("/payment-status/{payment_id}")
def get_payment_status(
    payment_id: str,
    db: Session = Depends(get_db)
):
    """Get current status of a specific payment."""
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found.")
    return {
        "id": payment.id,
        "status": payment.status,
        "amount": payment.amount,
        "funded_at": payment.funded_at,
        "completion_approved_at": payment.completion_approved_at,
        "released_at": payment.released_at,
        "transaction_id": payment.transaction_id,
        "simulation_badge": payment.simulation_badge,
    }

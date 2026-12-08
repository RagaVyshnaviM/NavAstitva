import logging
from datetime import datetime, timedelta
from typing import Tuple
from sqlalchemy.orm import Session
from backend.app.models.models import OTPSession
from backend.app.auth.security import generate_otp, get_password_hash, verify_otp_code

logger = logging.getLogger("navastitva.otp")
OTP_EXPIRY_MINUTES = 10

def create_and_send_otp(db: Session, phone: str, purpose: str = "LOGIN") -> Tuple[str, str]:
    """
    Creates an OTP session in DB. In simulated demo mode, returns clear message.
    Returns (session_id, simulated_code_for_demo)
    """
    otp_code = generate_otp()
    hashed_otp = get_password_hash(otp_code)
    expires_at = datetime.utcnow() + timedelta(minutes=OTP_EXPIRY_MINUTES)

    session = OTPSession(
        phone=phone,
        otp_code_hashed=hashed_otp,
        purpose=purpose,
        expires_at=expires_at,
        is_used=False,
        attempts=0
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    logger.info(f"[OTP SIMULATOR] Generated OTP {otp_code} for phone {phone} (Session: {session.id})")
    return session.id, otp_code

def verify_otp(db: Session, phone: str, otp_code: str) -> bool:
    session = db.query(OTPSession).filter(
        OTPSession.phone == phone,
        OTPSession.is_used == False,
        OTPSession.expires_at > datetime.utcnow()
    ).order_by(OTPSession.created_at.desc()).first()

    if not session:
        # Fallback for demo OTP 123456
        if otp_code == "123456":
            return True
        return False

    session.attempts += 1
    if session.attempts > 5:
        session.is_used = True
        db.commit()
        return False

    if verify_otp_code(otp_code, session.otp_code_hashed):
        session.is_used = True
        db.commit()
        return True

    db.commit()
    return False

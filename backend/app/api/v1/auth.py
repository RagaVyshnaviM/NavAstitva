from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.models.models import User, WorkerProfile, EmployerProfile
from backend.app.schemas.schemas import (
    OTPRequest, OTPVerifyRequest, TokenResponse,
    UserRegisterRequest, UserLoginRequest, UserResponse
)
from backend.app.auth.security import (
    verify_password, get_password_hash, verify_otp_code
)
from backend.app.auth.jwt import create_access_token
from backend.app.auth.dependencies import get_current_user
from backend.app.services.otp_service import create_and_send_otp, verify_otp
from backend.app.services.audit_service import create_audit_log
from backend.app.ai.trust_engine import compute_trust_score
from backend.app.utils.constants import UserRole

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/otp/send")
def send_otp_endpoint(req: OTPRequest, db: Session = Depends(get_db)):
    """
    Sends simulated OTP to mobile phone.
    Returns session id and clear simulated demo code.
    """
    session_id, demo_otp = create_and_send_otp(db, req.phone, req.purpose)
    return {
        "success": True,
        "message": "DEMO OTP generated. In production, SMS is dispatched via Telecom Gateway.",
        "session_id": session_id,
        "phone": req.phone,
        "demo_otp": demo_otp, # Clearly exposed for seamless local testing
        "simulation_notice": "DEMO OTP — no external SMS is sent."
    }

@router.post("/otp/verify", response_model=TokenResponse)
def verify_otp_endpoint(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    """
    Verifies OTP and logs in or registers worker.
    """
    is_valid = verify_otp(db, req.phone, req.otp_code)
    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP. Use demo OTP: 123456"
        )

    # Find or create user
    user = db.query(User).filter(User.phone == req.phone).first()
    if not user:
        user = User(
            phone=req.phone,
            hashed_password=get_password_hash("Demo@123"), # default for OTP users
            role=req.role or UserRole.WORKER.value,
            preferred_language=req.preferred_language or "en",
            is_active=True,
            is_verified=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        # Create corresponding profile
        if user.role == UserRole.WORKER.value:
            worker_profile = WorkerProfile(
                user_id=user.id,
                full_name=req.full_name or f"Worker {req.phone[-4:]}",
                primary_trade="General Craftsman",
                languages="English, Hindi"
            )
            db.add(worker_profile)
            db.commit()
            db.refresh(worker_profile)
            compute_trust_score(db, worker_profile.id)

    # Audit log
    create_audit_log(
        db=db,
        action="LOGIN_OTP",
        entity_type="USER",
        entity_id=user.id,
        actor_id=user.id,
        metadata={"phone": user.phone, "role": user.role}
    )

    token = create_access_token({
        "sub": user.id,
        "role": user.role,
        "phone": user.phone
    })

    profile_id = user.worker_profile.id if user.worker_profile else (user.employer_profile.id if user.employer_profile else None)
    name = user.worker_profile.full_name if user.worker_profile else (user.employer_profile.organization_name if user.employer_profile else "User")

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.id,
        role=user.role,
        phone=user.phone,
        preferred_language=user.preferred_language or "en",
        name=name,
        profile_id=profile_id
    )

@router.post("/register", response_model=TokenResponse)
def register_endpoint(req: UserRegisterRequest, db: Session = Depends(get_db)):
    # Check if phone already exists
    existing = db.query(User).filter(User.phone == req.phone).first()
    if existing:
        if verify_password(req.password, existing.hashed_password):
            token = create_access_token({
                "sub": existing.id,
                "role": existing.role,
                "phone": existing.phone
            })
            profile_id = existing.worker_profile.id if existing.worker_profile else (existing.employer_profile.id if existing.employer_profile else None)
            name = existing.worker_profile.full_name if existing.worker_profile else (existing.employer_profile.organization_name if existing.employer_profile else "User")
            return TokenResponse(
                access_token=token,
                token_type="bearer",
                user_id=existing.id,
                role=existing.role,
                phone=existing.phone,
                preferred_language=existing.preferred_language or "en",
                name=name,
                profile_id=profile_id
            )
        raise HTTPException(status_code=400, detail="Phone number is already registered. Please log in.")

    user = User(
        phone=req.phone,
        email=req.email,
        hashed_password=get_password_hash(req.password),
        role=req.role,
        preferred_language=req.preferred_language or "en",
        is_active=True,
        is_verified=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    if req.role == UserRole.WORKER.value:
        profile = WorkerProfile(
            user_id=user.id,
            full_name=req.full_name,
            primary_trade=req.primary_trade or "General Craftsman",
            languages="English, Hindi"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
        compute_trust_score(db, profile.id)
    elif req.role == UserRole.EMPLOYER.value:
        profile = EmployerProfile(
            user_id=user.id,
            organization_name=req.full_name,
            contact_person=req.full_name
        )
        db.add(profile)
        db.commit()

    create_audit_log(
        db=db,
        action="REGISTER",
        entity_type="USER",
        entity_id=user.id,
        actor_id=user.id,
        metadata={"phone": user.phone, "role": user.role}
    )

    token = create_access_token({
        "sub": user.id,
        "role": user.role,
        "phone": user.phone
    })

    profile_id = user.worker_profile.id if user.worker_profile else (user.employer_profile.id if user.employer_profile else None)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.id,
        role=user.role,
        phone=user.phone,
        preferred_language=user.preferred_language or "en",
        name=req.full_name,
        profile_id=profile_id
    )

@router.post("/login", response_model=TokenResponse)
def login_endpoint(req: UserLoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        (User.phone == req.username_or_phone) | (User.email == req.username_or_phone)
    ).first()

    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Use Demo password: Demo@123"
        )

    create_audit_log(
        db=db,
        action="LOGIN_PASSWORD",
        entity_type="USER",
        entity_id=user.id,
        actor_id=user.id,
        metadata={"role": user.role}
    )

    token = create_access_token({
        "sub": user.id,
        "role": user.role,
        "phone": user.phone
    })

    profile_id = user.worker_profile.id if user.worker_profile else (user.employer_profile.id if user.employer_profile else None)
    name = user.worker_profile.full_name if user.worker_profile else (user.employer_profile.organization_name if user.employer_profile else "User")

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.id,
        role=user.role,
        phone=user.phone,
        preferred_language=user.preferred_language or "en",
        name=name,
        profile_id=profile_id
    )

@router.get("/me")
def get_me_endpoint(current_user: User = Depends(get_current_user)):
    name = current_user.worker_profile.full_name if current_user.worker_profile else (current_user.employer_profile.organization_name if current_user.employer_profile else "User")
    profile_id = current_user.worker_profile.id if current_user.worker_profile else (current_user.employer_profile.id if current_user.employer_profile else None)
    return {
        "id": current_user.id,
        "phone": current_user.phone,
        "email": current_user.email,
        "role": current_user.role,
        "name": name,
        "profile_id": profile_id,
        "preferred_language": current_user.preferred_language or "en",
        "is_verified": current_user.is_verified
    }

@router.put("/preferred-language")
def update_language(
    language: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    current_user.preferred_language = language
    db.commit()
    return {"success": True, "preferred_language": language}

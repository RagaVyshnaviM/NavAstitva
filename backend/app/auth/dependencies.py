from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from backend.app.database.session import get_db
from backend.app.auth.jwt import decode_access_token
from backend.app.models.models import User, WorkerProfile, EmployerProfile
from backend.app.utils.constants import UserRole

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token", auto_error=False)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials or token expired",
        headers={"WWW-Authenticate": "Bearer"},
    )
    if not token:
        raise credentials_exception
    
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception
    
    user_id: str = payload.get("sub")
    if user_id is None:
        raise credentials_exception
    
    user = db.query(User).filter(User.id == user_id).first()
    if user is None or not user.is_active:
        raise credentials_exception
    
    return user

def require_role(allowed_roles: list[str]):
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access forbidden: requires one of {allowed_roles}"
            )
        return current_user
    return role_checker

def get_current_worker(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> WorkerProfile:
    profile = db.query(WorkerProfile).filter(WorkerProfile.user_id == current_user.id).first()
    if not profile:
        profile = WorkerProfile(
            user_id=current_user.id,
            full_name=current_user.phone or "Worker User",
            primary_trade="General Craftsman"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

def get_current_employer(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> EmployerProfile:
    profile = db.query(EmployerProfile).filter(EmployerProfile.user_id == current_user.id).first()
    if not profile:
        profile = EmployerProfile(
            user_id=current_user.id,
            organization_name=current_user.email or f"Enterprise ({current_user.phone})",
            contact_person=current_user.phone or "Contact Person"
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

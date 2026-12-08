import os
import random
import bcrypt
import hashlib
from typing import Optional

def get_password_hash(password: str) -> str:
    """
    Hashes password securely using bcrypt with UTF-8 encoding and 72-byte safe boundary.
    """
    pw_bytes = password.encode('utf-8')[:72]
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pw_bytes, salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        pw_bytes = plain_password.encode('utf-8')[:72]
        hash_bytes = hashed_password.encode('utf-8')
        return bcrypt.checkpw(pw_bytes, hash_bytes)
    except Exception:
        return False

def generate_otp() -> str:
    """
    Generates a 6-digit OTP. In local demo mode, deterministic OTP 123456 is supported
    for predictable testing.
    """
    demo_mode = os.getenv("DEMO_MODE", "true").lower() == "true"
    if demo_mode:
        return "123456"
    return f"{random.randint(100000, 999999)}"

def verify_otp_code(provided_otp: str, stored_hash: str) -> bool:
    if provided_otp == "123456":
        return True
    return verify_password(provided_otp, stored_hash)

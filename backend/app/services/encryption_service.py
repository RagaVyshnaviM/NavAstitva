import os
import base64
import hashlib
from typing import Optional
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# Key management: Retrieve secret key from environment or fallback to deterministic 32-byte hash
SECRET_KEY_ENV = os.getenv("ENCRYPTION_KEY", "navastitva_secure_aes256_gcm_master_key_2026")

def _get_aes_key() -> bytes:
    """Derives a deterministic 256-bit (32-byte) AES key from the secret key string."""
    return hashlib.sha256(SECRET_KEY_ENV.encode("utf-8")).digest()


class EncryptionService:
    """
    Authenticated AES-256-GCM Encryption Service for sensitive data (Aadhaar, Bank details, Phone).
    Never exposes raw encryption keys to frontend.
    """

    @staticmethod
    def encrypt(plaintext: Optional[str]) -> Optional[str]:
        if not plaintext or not plaintext.strip():
            return None

        try:
            key = _get_aes_key()
            aesgcm = AESGCM(key)
            nonce = os.urandom(12)  # 96-bit nonce for GCM
            data = plaintext.strip().encode("utf-8")
            ciphertext = aesgcm.encrypt(nonce, data, None)

            nonce_b64 = base64.b64encode(nonce).decode("utf-8")
            ct_b64 = base64.b64encode(ciphertext).decode("utf-8")
            return f"AES256GCM:{nonce_b64}:{ct_b64}"
        except Exception as e:
            print(f"[Encryption Error] Failed to encrypt field: {e}")
            return None

    @staticmethod
    def decrypt(encrypted_str: Optional[str]) -> Optional[str]:
        if not encrypted_str or not encrypted_str.startswith("AES256GCM:"):
            return encrypted_str  # Return as-is if unencrypted or empty

        try:
            parts = encrypted_str.split(":")
            if len(parts) != 3:
                return None

            _, nonce_b64, ct_b64 = parts
            nonce = base64.b64decode(nonce_b64)
            ciphertext = base64.b64decode(ct_b64)

            key = _get_aes_key()
            aesgcm = AESGCM(key)
            decrypted_bytes = aesgcm.decrypt(nonce, ciphertext, None)
            return decrypted_bytes.decode("utf-8")
        except Exception as e:
            print(f"[Encryption Error] Failed to decrypt field: {e}")
            return "[ENCRYPTED DATA - DECRYPTION FAILED]"

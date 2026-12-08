import os
import uuid
import hashlib
from typing import Dict, Any, Tuple
from fastapi import UploadFile, HTTPException

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".pdf", ".mp4", ".webp"}
ALLOWED_MIME_TYPES = {
    "image/jpeg", "image/png", "image/webp",
    "application/pdf", "video/mp4"
}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


class FileSecurityService:
    """
    Validates file MIME types, extensions, size limits, computes SHA-256 hashes,
    and generates cryptographically safe internal filenames.
    """

    @staticmethod
    def validate_and_save(file: UploadFile, content: bytes) -> Dict[str, Any]:
        # 1. Size Validation
        file_size = len(content)
        if file_size > MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=400,
                detail=f"File size exceeds 10MB limit. Provided: {round(file_size / (1024*1024), 2)}MB."
            )

        # 2. Extension Validation
        filename = file.filename or "unknown"
        ext = os.path.splitext(filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File extension '{ext}' not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
            )

        # 3. MIME Type Validation
        content_type = file.content_type or ""
        if content_type.lower() not in ALLOWED_MIME_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"MIME type '{content_type}' not allowed."
            )

        # 4. Generate SHA-256 Hash
        file_hash = hashlib.sha256(content).hexdigest()

        # 5. Generate Secure Internal Filename (Never trust original filename)
        internal_filename = f"{uuid.uuid4().hex}{ext}"
        target_path = os.path.join(UPLOAD_DIR, internal_filename)

        with open(target_path, "wb") as f:
            f.write(content)

        return {
            "original_filename": filename,
            "internal_filename": internal_filename,
            "file_path": target_path,
            "file_url": f"/api/v1/files/{internal_filename}",
            "file_size_bytes": file_size,
            "mime_type": content_type,
            "file_hash": file_hash,
            "storage_provider": "LOCAL_UPLOADS (S3 Abstraction Ready)"
        }

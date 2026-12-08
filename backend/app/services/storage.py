import os
import uuid
import hashlib
import shutil
from abc import ABC, abstractmethod
from typing import Tuple
from fastapi import UploadFile, HTTPException

ALLOWED_EXTENSIONS = {
    "image": {"jpg", "jpeg", "png", "webp", "gif"},
    "document": {"pdf", "doc", "docx"},
    "video": {"mp4", "webm", "mov"},
    "audio": {"mp3", "wav", "m4a", "webm", "ogg"}
}

ALLOWED_MIME_PREFIXES = ["image/", "application/pdf", "video/", "audio/", "application/msword", "application/vnd.openxmlformats-officedocument"]
MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB

class BaseStorageService(ABC):
    @abstractmethod
    async def save_file(self, file: UploadFile, folder: str = "general") -> Tuple[str, str, str, int]:
        """Returns (file_url, file_path, file_hash, file_size_bytes)"""
        pass

    @abstractmethod
    async def delete_file(self, file_path: str) -> bool:
        pass

class LocalStorageService(BaseStorageService):
    def __init__(self, base_upload_dir: str = "uploads"):
        self.base_upload_dir = os.path.abspath(base_upload_dir)
        os.makedirs(self.base_upload_dir, exist_ok=True)

    def _validate_file(self, file: UploadFile):
        # Validate extension
        filename = file.filename or "upload.bin"
        ext = filename.split(".")[-1].lower() if "." in filename else ""
        
        all_allowed = set().union(*ALLOWED_EXTENSIONS.values())
        if ext not in all_allowed:
            raise HTTPException(
                status_code=400,
                detail=f"File extension '{ext}' is not allowed. Supported extensions: {', '.join(sorted(all_allowed))}"
            )
        
        # Validate MIME type
        content_type = file.content_type or ""
        if not any(content_type.startswith(prefix) for prefix in ALLOWED_MIME_PREFIXES):
            raise HTTPException(
                status_code=400,
                detail=f"MIME type '{content_type}' is not supported."
            )

    async def save_file(self, file: UploadFile, folder: str = "general") -> Tuple[str, str, str, int]:
        self._validate_file(file)
        
        target_dir = os.path.join(self.base_upload_dir, folder)
        os.makedirs(target_dir, exist_ok=True)

        original_ext = file.filename.split(".")[-1].lower() if "." in file.filename else "bin"
        unique_filename = f"{uuid.uuid4().hex}.{original_ext}"
        full_filepath = os.path.join(target_dir, unique_filename)

        sha256 = hashlib.sha256()
        total_size = 0

        # Save stream
        with open(full_filepath, "wb") as buffer:
            while chunk := await file.read(1024 * 1024): # 1MB chunks
                total_size += len(chunk)
                if total_size > MAX_FILE_SIZE_BYTES:
                    buffer.close()
                    if os.path.exists(full_filepath):
                        os.remove(full_filepath)
                    raise HTTPException(
                        status_code=400,
                        detail=f"File exceeds maximum allowed size of {MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB"
                    )
                sha256.update(chunk)
                buffer.write(chunk)

        file_hash = sha256.hexdigest()
        relative_url = f"/uploads/{folder}/{unique_filename}"

        return relative_url, full_filepath, file_hash, total_size

    async def delete_file(self, file_path: str) -> bool:
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception:
            return False

# Export default singleton instance
storage_service = LocalStorageService(
    base_upload_dir=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "uploads")
)

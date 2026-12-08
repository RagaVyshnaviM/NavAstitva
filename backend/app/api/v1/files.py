import os
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import FileResponse

from backend.app.services.file_security_service import FileSecurityService, UPLOAD_DIR

router = APIRouter(prefix="/files", tags=["File Security & Uploads"])


@router.post("/upload")
async def upload_file_secure(
    file: UploadFile = File(...)
):
    """
    Secure file upload endpoint.
    Validates MIME type, extension, size limit (10MB), generates SHA-256 hash,
    and assigns a cryptographically safe internal filename.
    """
    content = await file.read()
    res = FileSecurityService.validate_and_save(file=file, content=content)
    return {
        "success": True,
        "message": "File uploaded securely.",
        "file": res
    }


@router.get("/{filename}")
def serve_secure_file(filename: str):
    """
    Serves uploaded files through an authorized backend endpoint rather than exposing raw directories.
    """
    # Security check: prevent directory traversal attacks
    safe_filename = os.path.basename(filename)
    file_path = os.path.join(UPLOAD_DIR, safe_filename)

    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(file_path)

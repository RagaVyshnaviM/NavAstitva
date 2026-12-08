import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from backend.app.api.v1 import (
    auth, workers, skills, assessments, evidence, trust,
    peer_references, portfolio, jobs, agreements, payments,
    notifications, audit, admin, employer, disputes, ratings,
    fair_wage, account, files
)
from backend.app.database.base import Base
from backend.app.database.session import engine
from backend.app.database.seed_data import seed_database
import backend.app.models.models

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("navastitva.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Initializing NavAstitva database tables...")
    Base.metadata.create_all(bind=engine)
    try:
        seed_database()
    except Exception as e:
        logger.warning(f"Database seed check: {e}")
    yield
    logger.info("NavAstitva backend shutting down.")

app = FastAPI(
    title="NavAstitva API — Rural Digital Trust & Skill Platform",
    description="Turning Skills into Trust. Connecting Talent to Opportunity. SIH 2026 Foundation.",
    version="1.0.0",
    lifespan=lifespan
)

# Global Error Handler for consistent JSON response structure
@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    import http
    try:
        code_name = http.HTTPStatus(exc.status_code).name.upper()
    except Exception:
        code_name = f"HTTP_{exc.status_code}"
        
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "detail": exc.detail,
            "error": {
                "code": code_name,
                "message": exc.detail
            }
        }
    )

# CORS configuration for development & demo
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory if not exists
upload_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=upload_dir), name="uploads")

# Include all API v1 Routers
api_v1_prefix = "/api/v1"
app.include_router(auth.router, prefix=api_v1_prefix)
app.include_router(workers.router, prefix=api_v1_prefix)
app.include_router(workers.worker_singular_router, prefix=api_v1_prefix)
app.include_router(skills.router, prefix=api_v1_prefix)
app.include_router(assessments.router, prefix=api_v1_prefix)
app.include_router(evidence.router, prefix=api_v1_prefix)
app.include_router(trust.router, prefix=api_v1_prefix)
app.include_router(peer_references.router, prefix=api_v1_prefix)
app.include_router(portfolio.router, prefix=api_v1_prefix)
app.include_router(jobs.router, prefix=api_v1_prefix)
app.include_router(agreements.router, prefix=api_v1_prefix)
app.include_router(payments.router, prefix=api_v1_prefix)
app.include_router(notifications.router, prefix=api_v1_prefix)
app.include_router(audit.router, prefix=api_v1_prefix)
app.include_router(admin.router, prefix=api_v1_prefix)
app.include_router(employer.router, prefix=api_v1_prefix)
app.include_router(disputes.router, prefix=api_v1_prefix)
app.include_router(ratings.router, prefix=api_v1_prefix)
app.include_router(fair_wage.router, prefix=api_v1_prefix)
app.include_router(account.router, prefix=api_v1_prefix)
app.include_router(files.router, prefix=api_v1_prefix)

@app.get("/")
def root():
    return {
        "platform": "NAVASTITVA",
        "tagline": "Turning Skills into Trust. Connecting Talent to Opportunity.",
        "project": "SIH 2026 Rural Development",
        "status": "Online",
        "docs_url": "/docs",
        "simulation_disclaimer": "Includes simulated OTP, simulated KYC, and simulated escrow payment verification for demo purposes."
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "navastitva-backend"}

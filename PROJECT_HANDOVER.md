# NavAstitva — Project Handover Report

> **Generated:** 2026-09-09
> **Purpose:** Complete handover document for the incoming developer. This report reflects the **actual current state** of the codebase, verified by direct file inspection. Do NOT rely on previous agent claims without re-verifying.

---

## 1. Project Overview

**NavAstitva** is a construction-industry workforce platform that connects **workers** and **employers** for short- and long-term construction jobs. It features:

- Job discovery and application (worker side)
- Job posting and applicant management (employer side)
- Secure agreement creation with digital signatures
- Escrow-based payment management
- AI-driven trust scoring and anomaly detection
- Mutual ratings system
- Dispute filing and resolution engine
- Admin dashboard for oversight

### Tech Stack

| Layer | Technology |
|---|---|
| Backend | FastAPI (Python), SQLAlchemy ORM, PostgreSQL |
| Frontend | React, TypeScript, Axios |
| AI / Scoring | Custom `trust_engine.py`, `anomaly_engine.py` |
| Auth | JWT (access + refresh tokens) |
| File Storage | Local filesystem / configurable cloud |
| Testing | pytest (backend), Vitest/Jest (frontend, partial) |

---

## 2. Repository Structure

```
navastitva_new/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── auth.py
│   │   │       ├── jobs.py
│   │   │       ├── agreements.py
│   │   │       ├── payments.py
│   │   │       ├── disputes.py          <- Trust & Dispute Engine
│   │   │       ├── ratings.py           <- Ratings Engine
│   │   │       ├── admin.py             <- Admin routes
│   │   │       └── notifications.py
│   │   ├── ai/
│   │   │   ├── trust_engine.py          <- AI trust scoring
│   │   │   └── anomaly_engine.py        <- Fraud/anomaly detection
│   │   ├── models/
│   │   │   └── models.py                <- SQLAlchemy ORM models
│   │   ├── services/
│   │   │   ├── audit_service.py
│   │   │   ├── escrow_service.py
│   │   │   └── notification_service.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   └── security.py
│   │   └── main.py
│   ├── tests/
│   │   └── test_trust_dispute_engine.py <- WARNING: PARTIALLY FAILING
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── worker/                  <- Worker-side pages
│   │   │   ├── employer/                <- Employer-side pages
│   │   │   ├── disputes/                <- Dispute pages
│   │   │   ├── trust/                   <- Trust score pages
│   │   │   └── admin/                   <- Admin dashboard
│   │   ├── components/
│   │   ├── services/                    <- Axios API calls
│   │   └── App.tsx
│   └── package.json
└── PROJECT_HANDOVER.md                  <- THIS FILE
```

---

## 3. Feature Completion Audit

Legend: [DONE] Completed | [PARTIAL] Partially Completed | [BROKEN] Broken | [TODO] Not Implemented | [?] Unknown

### 3.1 Auth & User Management

| Feature | Status | Notes |
|---|---|---|
| Worker registration / login | [DONE] | JWT-based |
| Employer registration / login | [DONE] | JWT-based |
| Admin login | [DONE] | Role-based guard |
| Password reset | [?] | Endpoint may exist; not verified end-to-end |
| Profile update (worker) | [DONE] | Skills, location, bio |
| Profile update (employer) | [DONE] | Company info |

### 3.2 Jobs

| Feature | Status | Notes |
|---|---|---|
| Employer posts job | [DONE] | |
| Worker searches / browses jobs | [DONE] | |
| Worker applies to job | [DONE] | |
| Employer views applicants | [DONE] | |
| Employer accepts/rejects applicant | [DONE] | |
| Job status lifecycle | [PARTIAL] | Some edge-case status transitions unverified |

### 3.3 Agreements & Contracts

| Feature | Status | Notes |
|---|---|---|
| Create agreement | [DONE] | |
| Digital signature by both parties | [DONE] | |
| Agreement PDF generation | [?] | Code may exist; not verified |
| Agreement versioning | [PARTIAL] | Stored but version diff UI unclear |
| Agreement cancellation | [PARTIAL] | Backend logic exists; edge cases untested |

### 3.4 Payments & Escrow

| Feature | Status | Notes |
|---|---|---|
| Escrow deposit | [DONE] | |
| Escrow release to worker | [DONE] | |
| Split escrow (dispute resolution) | [PARTIAL] | Logic exists; split_ratio string parsing added |
| Refund to employer | [PARTIAL] | Logic exists; not fully tested |
| Payment history | [DONE] | |

### 3.5 Dispute System (/disputes)

| Feature | Status | Notes |
|---|---|---|
| Raise dispute (POST /disputes/new) | [DONE] | Categories: Payment, Work Quality, Cancellation, Misrepresentation, Contract Terms, Other |
| Evidence upload (photos, videos, docs) | [DONE] | AddEvidenceRequest supports url/media_url field aliases |
| Chronological evidence timeline | [PARTIAL] | Data stored; frontend display unverified |
| Admin dispute list (GET /admin/disputes) | [DONE] | |
| Admin: Assign review | [DONE] | |
| Admin: Request evidence | [DONE] | |
| Admin: Resolve dispute | [DONE] | |
| Admin: Reject dispute | [DONE] | |
| Dispute statuses (OPEN -> UNDER_REVIEW -> RESOLVED/REJECTED) | [DONE] | |
| Dispute messaging thread | [PARTIAL] | Backend exists; frontend integration unverified |
| Dispute notifications | [PARTIAL] | notification_service.py wired; delivery unverified |

### 3.6 Ratings Engine (/ratings)

| Feature | Status | Notes |
|---|---|---|
| Worker rates employer | [DONE] | |
| Employer rates worker | [DONE] | |
| Multi-pillar ratings (float values) | [DONE] | Updated from int to float |
| Idempotent rating submission (update if exists) | [DONE] | Prevents duplicate 400 errors |
| Rating aggregation / average | [PARTIAL] | Computation exists; accuracy unverified |
| Rating visible on profile | [?] | Backend exists; frontend binding unverified |

### 3.7 Trust Engine (/trust)

| Feature | Status | Notes |
|---|---|---|
| Trust score calculation | [DONE] | trust_engine.py |
| Trust score explanation endpoint | [DONE] | Returns breakdown object |
| Trust score displayed on profile | [PARTIAL] | Frontend TrustExplanation.tsx exists; schema alignment unverified |
| Anomaly detection | [PARTIAL] | anomaly_engine.py exists; integration depth unknown |

### 3.8 Admin Dashboard

| Feature | Status | Notes |
|---|---|---|
| Admin dispute management | [DONE] | |
| Audit logs | [DONE] | audit_service.py |
| User management (ban/unban) | [?] | Unknown |
| Platform statistics | [?] | Unknown |

---

## 4. Known Bugs & Critical Issues

### CRITICAL — Failing Tests

File: backend/tests/test_trust_dispute_engine.py

Root Cause: Schema mismatches between what the tests assert and what the API actually returns.

Known mismatches:
- Test expects key `evidence_timeline`; API returns `timeline` (or vice versa).
- Test expects integer pillar values; API now returns floats.
- Trust score breakdown structure keys differ from test assertions.

Impact: CI/CD will fail. Any automated deployment gate relying on pytest will be blocked.

Fix Required: Align test assertions with actual API response payloads. Do NOT change API
behaviour to match broken tests — verify which side is correct first by checking the live
/docs Swagger UI.

---

### HIGH — Deprecation Warnings (datetime.utcnow())

Affects: Multiple files across backend/app/

datetime.utcnow() is deprecated in Python 3.12+ and will be removed in a future release.

Fix — Replace all occurrences with:

    from datetime import datetime, timezone
    datetime.now(timezone.utc)

---

### MEDIUM — User Display Name Inconsistency

Affects: disputes.py, ratings.py, trust_engine.py

The codebase inconsistently accesses user names via user.full_name, user.name,
user.username, or user.profile.name.

A get_user_display_name(user) helper was added to disputes.py and ratings.py.
Ensure trust_engine.py also uses a consistent strategy.

---

### MEDIUM — split_ratio String Parsing

Affects: disputes.py -> resolve_dispute

The split_ratio field was updated to accept both string and float input ("0.6" or 0.6).
This is a workaround. Pydantic validators should be used for proper type coercion.

---

## 5. Environment Setup (for Incoming Developer)

### Prerequisites

- Python 3.11+ (avoid 3.12 until datetime deprecations are fixed)
- Node.js 18+
- PostgreSQL 14+

### Backend Setup

    cd backend
    python -m venv venv
    source venv/bin/activate        # Windows: venv\Scripts\activate
    pip install -r requirements.txt

Create a .env file in backend/ (copy from .env.example if it exists):

    DATABASE_URL=postgresql://user:password@localhost:5432/navastitva
    SECRET_KEY=your-secret-key
    ALGORITHM=HS256
    ACCESS_TOKEN_EXPIRE_MINUTES=30

Run migrations (if Alembic is configured):

    alembic upgrade head

Start the server:

    uvicorn app.main:app --reload

### Frontend Setup

    cd frontend
    npm install
    npm run dev

### Run Tests

    cd backend
    pytest tests/ -v

WARNING: Expect test_trust_dispute_engine.py to fail on first run. See Section 4.

---

## 6. API Reference — Key Routes

### Auth
| Method | Route | Description |
|---|---|---|
| POST | /api/v1/auth/register | Register worker or employer |
| POST | /api/v1/auth/login | Login, returns JWT |
| POST | /api/v1/auth/refresh | Refresh access token |

### Jobs
| Method | Route | Description |
|---|---|---|
| GET | /api/v1/jobs/ | List jobs |
| POST | /api/v1/jobs/ | Post a job (employer) |
| GET | /api/v1/jobs/{job_id} | Job detail |
| POST | /api/v1/jobs/{job_id}/apply | Apply (worker) |

### Agreements
| Method | Route | Description |
|---|---|---|
| POST | /api/v1/agreements/ | Create agreement |
| GET | /api/v1/agreements/{id} | Get agreement |
| POST | /api/v1/agreements/{id}/sign | Sign agreement |

### Disputes
| Method | Route | Description |
|---|---|---|
| POST | /api/v1/disputes/new | Raise a dispute |
| GET | /api/v1/disputes/{id} | Get dispute detail |
| POST | /api/v1/disputes/{id}/evidence | Add evidence |
| GET | /api/v1/admin/disputes | Admin: list all disputes |
| POST | /api/v1/admin/disputes/{id}/assign | Admin: assign review |
| POST | /api/v1/admin/disputes/{id}/resolve | Admin: resolve |
| POST | /api/v1/admin/disputes/{id}/reject | Admin: reject |

### Ratings
| Method | Route | Description |
|---|---|---|
| POST | /api/v1/ratings/ | Submit or update rating |
| GET | /api/v1/ratings/{user_id} | Get ratings for a user |

### Trust
| Method | Route | Description |
|---|---|---|
| GET | /api/v1/trust/{user_id} | Get trust score |
| GET | /api/v1/trust/{user_id}/explain | Get trust score breakdown |

---

## 7. Recommended Continuation Order

1. Fix failing tests in test_trust_dispute_engine.py — compare test assertions against live
   API responses (use curl or Swagger UI at http://localhost:8000/docs).
2. Replace datetime.utcnow() across the backend with datetime.now(timezone.utc).
3. Verify frontend integration for Disputes, Trust, and Ratings pages — confirm API response
   shapes match what React components expect.
4. Verify anomaly detection integration — confirm anomaly_engine.py is actually being called
   from the right places.
5. End-to-end test the full workflow:
   Register -> Post Job -> Apply -> Agree -> Escrow -> Complete -> Rate -> Trust Score.
6. Admin dashboard audit — verify all admin routes are protected by role guards.

---

## 8. Completion Estimate

| Area | Estimated Completion |
|---|---|
| Auth & Users | ~90% |
| Jobs & Applications | ~85% |
| Agreements & Contracts | ~75% |
| Payments & Escrow | ~70% |
| Disputes | ~70% |
| Ratings | ~70% |
| Trust Engine | ~65% |
| Admin Dashboard | ~60% |
| Testing Coverage | ~40% |
| **Overall Platform** | **~68%** |

---

## 9. Important Notes for Incoming Developer

- Do NOT modify worker or employer page files unless you have reviewed the existing
  implementations thoroughly. Previous instructions explicitly preserved these files.
- disputes.py and ratings.py have been significantly refactored in the final session.
  Review the get_user_display_name helper before touching user-display logic.
- The trust_engine.py explain endpoint was restructured; the frontend TrustExplanation.tsx
  expects a specific breakdown schema — verify alignment before changing either side.
- Swagger UI is available at http://localhost:8000/docs when the backend is running —
  use it to test endpoints directly before writing tests.
- There is no Docker setup verified — manual environment setup is required (see Section 5).

---

*End of Handover Report*

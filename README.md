# PROJECT: NAVASTITVA
## Turning Rural Skills into Trust. Connecting Talent to Opportunity.

---

## Overview
NavAstitva is a multilingual, video-first platform that empowers rural and informal skilled workers in India by connecting them with employers/clients through AI-powered skill verification and matchmaking. The platform goes beyond traditional job boards by offering:

- Escrow-based secure payments to ensure fair wages
- Job and contract posting for employers/clients, creating transparent work opportunities and freelance contracts
- Skill trust card for workers, showcasing verified skills that can open doors to multiple opportunities across sectors
- Voice-activated interfaces and assisted onboarding to bridge the digital divide
- Offline support and AI-driven trust ratings to build confidence between workers and employers/clients
- By combining skill verification, secure payments, and discoverable skill profiles
- NavAstitva not only connects workers to immediate jobs and freelance contracts but also empowers them for future business opportunities and long-term career growth.

Target Audience :
Workers
Our platform empowers skilled rural workers to access verified job opportunities, freelance contracts and fair pay. It serves a wide range of workers, such as:

Carpenters, craftsmen, decorators
Women cooks, home chefs, delivery personnel
Electricians, plumbers, tutors, and other local service providers

Employers / Clients :
Businesses, SMEs, or individual clients who need trusted, skilled workers for jobs or freelance contracts. They benefit from:

Access to verified talent through AI skill verification
Job and contract posting for quick hiring
Trust scores and skill cards to make informed hiring decisions
Secure escrow payments ensuring transparent transactions
Why This Matters for Bharat ?
India's rural skilled workforce—comprising artisans, electricians, carpenters, cooks, and countless other trades—represents the backbone of our nation's economy. Yet these skilled individuals face systemic barriers that prevent them from accessing fair opportunities:

The Challenge:

- Digital Exclusion: Over 65% of India's population lives in rural areas, where digital literacy and English proficiency are limited. Traditional job platforms require formal resumes and English skills, automatically excluding millions of capable workers from jobs and freelance contracts.
- Trust Deficit: Without formal credentials or verifiable work history, skilled workers struggle to prove their capabilities to distant employers/clients, leading to exploitation by middlemen who take 20-30% commissions.
- Economic Inequality: Rural workers often earn 40-50% less than their urban counterparts for the same skills, not due to lack of ability, but lack of access to fair-paying jobs, contracts, and business opportunities.
- Dignity Gap: The absence of portable, verifiable credentials means workers must repeatedly prove themselves, undermining their dignity and professional identity.

The Opportunity: NavAstitva leverages India's growing smartphone penetration (750+ million users) and expanding 4G/5G networks to create an inclusive platform that:
- Preserves Dignity: Workers showcase skills through video demonstrations in their own language, maintaining pride in their craft
- Builds Trust: AI-powered verification creates objective skill assessments, replacing subjective bias with data-driven trust scores
- Ensures Fairness: Transparent wage recommendations and escrow payments protect workers from exploitation
- Enables Mobility: Portable Skill Trust Cards allow workers to carry their verified reputation across platforms and geographies

---

## 1. Prerequisites

Before installing NavAstitva on a new computer, ensure you have the following software installed:

- **Node.js**: `v18.0.0` or higher (Recommended: Node 20 LTS)
- **Python**: `3.10.0` or higher (Recommended: Python 3.11/3.12)
- **Package Managers**: `npm` (v9+) and `pip` (v23+)
- **PostgreSQL** (Optional): `v15.0` or higher (Defaults to zero-config local SQLite if PostgreSQL is not running)
- **Docker & Docker Compose** (Optional): Recommended for one-command containerized execution

---

## 2. Environment Setup

Copy `.env.example` to `.env` in the project root folder:

```bash
cp .env.example .env
```

Default `.env` configuration:
```env
DATABASE_URL=sqlite:///./navastitva.db
JWT_SECRET_KEY=navastitva-sih2026-ultra-secure-jwt-secret-key-32-bytes
ACCESS_TOKEN_EXPIRE_MINUTES=4320
DEMO_MODE=true
UPLOAD_DIRECTORY=uploads
```

---

## 3. Quick Startup Methods

### Option A: One-Command Startup Script (Recommended)

#### On macOS / Linux:
```bash
chmod +x start.sh
./start.sh
```

#### On Windows:
```cmd
start.bat
```

### Option B: Docker Compose Startup (Containerized)

```bash
docker compose up --build
```

### Option C: Manual Installation & Startup

#### 1. Backend Setup:
```bash
# Create and activate Python virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run FastAPI Backend Server
PYTHONPATH=. python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000
```

#### 2. Frontend Setup (in a separate terminal window):
```bash
cd frontend

# Install Node dependencies
npm install

# Start Vite Frontend Server
npm run dev -- --host 0.0.0.0 --port 5173
```

---

## 4. Application Access URLs

- **Frontend Application**: [http://localhost:5173/](http://localhost:5173/)
- **Backend API Server**: [http://localhost:8000/](http://localhost:8000/)
- **Swagger Interactive API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc API Documentation**: [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## 5. Demo Login Credentials

The application comes pre-seeded with rich demo profiles and data across all user roles:

| Role | Login Identifier | Password | Special Demo Feature |
| :--- | :--- | :--- | :--- |
| **Worker / Craftsman** | `9876543210` | `Demo@123` | 1-Tap Mobile OTP (Demo OTP: `123456`) or 1-Click Demo Button |
| **Employer / Contractor** | `9876543211` | `Demo@123` | Pre-loaded with 8 jobs & candidate applications |
| **Admin Panel** | `admin@navastitva.demo` | `Demo@123` | Full verification & audit trail dashboard |

---

## 6. Project Architecture & Folder Structure

```
NavAstitva/
├── backend/                  # FastAPI Python Application
│   ├── app/
│   │   ├── ai/               # Trust Score, Anomaly Detection & Fair Wage Engine
│   │   ├── api/v1/           # REST API Endpoint Routes (Workers, Jobs, Agreements, Escrow, etc.)
│   │   ├── auth/             # JWT Authentication, Password Hashing & Security
│   │   ├── database/         # SQLAlchemy Database Session, Models & Seed Scripts
│   │   ├── models/           # SQLAlchemy Data Models (User, WorkerProfile, Job, Escrow, etc.)
│   │   ├── schemas/          # Pydantic Request & Response Schemas
│   │   ├── services/         # Business Logic, Payment Service, Audit Logs
│   │   └── utils/            # Enums, Constants & Helper Functions
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/                 # Vite + React + TypeScript + Tailwind Application
│   ├── src/
│   │   ├── components/       # Reusable UI, Navigation, Voice Assistant & Trust Cards
│   │   ├── context/          # AuthContext, VoiceContext & I18nContext
│   │   ├── i18n/             # Complete Multilingual Dictionaries (en.ts, hi.ts, te.ts)
│   │   ├── pages/            # Worker, Employer, Admin & Auth Portal Pages
│   │   ├── services/         # Axios API Client & Voice Command Registry
│   │   ├── App.tsx           # React Router Route Definitions
│   │   └── main.tsx          # Application Entry Point
│   ├── Dockerfile
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── uploads/                  # Upload directory for work evidence photos & PDFs
├── navastitva.db             # Pre-seeded SQLite database file for instant local execution
├── docker-compose.yml        # Docker Multi-Container Configuration
├── start.sh                  # One-Click Linux/macOS Startup Script
├── start.bat                 # One-Click Windows Startup Script
├── requirements.txt          # Root Python Dependency Manifest
├── .env.example              # Template Environment Configuration
└── README.md                 # Project Overview & Deployment Guide
```

---

## 7. Database Reproducibility & Seeding

NavAstitva handles database setup automatically upon backend launch:

- **Automatic Schema Creation**: `Base.metadata.create_all(bind=engine)` creates all database tables automatically on startup.
- **Automatic Seed Engine**: `seed_database()` runs on startup to populate 6 diverse rural worker profiles (Electrician, Plumber, Mason, Handloom Weaver, Organic Farmer, Solar Installer), enterprise employer profiles, job posts, digital contracts, and escrow records if tables are empty.
- **Manual Seed Command**: You can re-run database seeding anytime using Python:
  ```bash
  PYTHONPATH=. python3 -c "from backend.app.database.session import engine; from backend.app.database.base import Base; from backend.app.database.seed_data import seed_database; Base.metadata.create_all(bind=engine); seed_database()"
  ```

---

## 8. Voice Navigation & Browser Requirements

- NavAstitva features native **Web Speech API** integration for voice navigation and voice-assisted onboarding across **English**, **Hindi (हिंदी)**, and **Telugu (తెలుగు)**.
- **Supported Browsers**: Google Chrome, Microsoft Edge, Safari, Brave, Opera.
- **Permissions**: Grant microphone permissions when prompted by your browser to enable live voice recognition.

---

## 9. Troubleshooting & FAQ

### Port Conflicts:
- If port `8000` or `5173` is already in use, stop conflicting processes or modify the port numbers in `.env` and `frontend/vite.config.ts`.

### Database Reset:
- To reset the local SQLite database, delete `navastitva.db` and restart the backend server; it will recreate the database and re-seed demo data automatically.

### TypeScript / Lint Verification:
- To run frontend type verification on the new machine:
  ```bash
  cd frontend
  npx tsc --noEmit
  ```

---

## 10. License & Rights

NavAstitva Platform © 2026. All Rights Reserved.

# NAVASTITVA — PROJECT TRANSFER & EXPORT GUIDE

This document provides step-by-step instructions for copying and running the **NavAstitva** application on any new computer.

---

## 1. Quick Transfer Instructions

1. Copy the `NavAstitva_Complete_Project.zip` file to the destination computer.
2. Extract the ZIP file into a folder named `NavAstitva`.
3. Open a terminal or command prompt inside the `NavAstitva` directory.

---

## 2. One-Command Execution

### On macOS / Linux:
```bash
chmod +x start.sh
./start.sh
```

### On Windows:
```cmd
start.bat
```

### Via Docker Compose:
```bash
docker compose up --build
```

---

## 3. URLs & Ports

- **Frontend**: [http://localhost:5173/](http://localhost:5173/)
- **Backend API**: [http://localhost:8000/](http://localhost:8000/)
- **API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 4. Demo Credentials

- **Worker Login**: `9876543210` / `Demo@123` (or 1-Tap OTP `123456`)
- **Employer Login**: `9876543211` / `Demo@123`
- **Admin Panel**: `admin@navastitva.demo` / `Demo@123`

---

## 5. Verification Checklist on New Computer

1. Run `node ./node_modules/typescript/bin/tsc --noEmit` in `frontend/` to verify 0 type errors.
2. Access `http://localhost:5173/` in Google Chrome or Microsoft Edge.
3. Test 1-Tap Demo Worker Login (`9876543210`).
4. Test Voice-Assisted Onboarding (`/worker/onboarding`).
5. Test Language Switcher in top navigation bar (**English**, **Hindi**, **Telugu**).
6. Test Employer Portal (`/employer/login`).

NavAstitva Platform © 2026.

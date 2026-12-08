@echo off
echo ==================================================
echo Starting NavAstitva Ecosystem Application...
echo ==================================================

if "%1"=="--docker" (
    echo Starting via Docker Compose...
    docker compose up --build
    exit /b 0
)

if not exist "venv" (
    if not exist "backend\venv" (
        echo Creating Python virtual environment...
        python -m venv venv
        call venv\Scripts\activate
        pip install -r requirements.txt
    ) else (
        call backend\venv\Scripts\activate
    )
) else (
    call venv\Scripts\activate
)

if not exist "frontend\node_modules" (
    echo Installing Frontend Dependencies...
    cd frontend
    npm install
    cd ..
)

echo Ensuring Database & Seed Data...
set PYTHONPATH=.
python -c "from backend.app.database.session import engine; from backend.app.database.base import Base; from backend.app.database.seed_data import seed_database; Base.metadata.create_all(bind=engine); seed_database()"

echo Starting Backend FastAPI Server on http://localhost:8000...
start /b python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000

echo Starting Frontend Vite Server on http://localhost:5173...
cd frontend
start /b npm run dev -- --host 0.0.0.0 --port 5173

echo ==================================================
echo NavAstitva is running!
echo   - Frontend: http://localhost:5173/
echo   - Backend API: http://localhost:8000/
echo   - Swagger Docs: http://localhost:8000/docs
echo ==================================================

#!/bin/bash

echo "=================================================="
echo "🚀 Starting NavAstitva Ecosystem Application..."
echo "=================================================="

# Check if Docker compose is requested or docker is available
if [ "$1" == "--docker" ]; then
    echo "📦 Starting via Docker Compose..."
    docker compose up --build
    exit 0
fi

echo "🔍 Checking Python virtual environment..."
if [ ! -d "venv" ] && [ ! -d "backend/venv" ]; then
    echo "⚡ Creating Python virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
else
    if [ -d "venv" ]; then
        source venv/bin/activate
    elif [ -d "backend/venv" ]; then
        source backend/venv/bin/activate
    fi
fi

echo "📦 Checking Frontend Node modules..."
if [ ! -d "frontend/node_modules" ]; then
    echo "⚡ Installing Frontend Dependencies..."
    cd frontend && npm install && cd ..
fi

echo "🌱 Ensuring Database & Seed Data..."
PYTHONPATH=. python3 -c "from backend.app.database.session import engine; from backend.app.database.base import Base; from backend.app.database.seed_data import seed_database; Base.metadata.create_all(bind=engine); seed_database()"

echo "🔥 Starting Backend FastAPI Server (Port 8000)..."
PYTHONPATH=. python3 -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "⚡ Starting Frontend Vite Server (Port 5173)..."
cd frontend
node ./node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5173 &
FRONTEND_PID=$!
cd ..

echo "=================================================="
echo "✅ NavAstitva is running!"
echo "   - Frontend: http://localhost:5173/"
echo "   - Backend API: http://localhost:8000/"
echo "   - Swagger Docs: http://localhost:8000/docs"
echo "=================================================="
echo "Press CTRL+C to stop both servers."

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM EXIT
wait

#!/bin/bash
# ==============================================================================
# DCARE System Startup Script (Linux / macOS Portable)
# Starts: PostgreSQL (check), Redis (check), AI Service, Backend, Frontend
# ==============================================================================

set -e

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "======================================================================"
echo " Starting DCARE - Document-Centric Automated Risk Evaluation Platform"
echo " Project Directory: $PROJECT_ROOT"
echo "======================================================================"

# 1. Check PostgreSQL
echo "[1/5] Verifying PostgreSQL Database..."
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "  [!] PostgreSQL is not running. Attempting to start..."
    if command -v brew >/dev/null 2>&1; then
        brew services start postgresql@16 || true
    elif command -v systemctl >/dev/null 2>&1; then
        sudo systemctl start postgresql || true
    fi
    for _ in $(seq 1 10); do
        pg_isready -h localhost -p 5432 >/dev/null 2>&1 && break
        sleep 1
    done
fi
if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "  ✓ PostgreSQL is reachable on port 5432."
else
    echo "  [!] PostgreSQL is not reachable. Start PostgreSQL 16 and create 'dcare_db'."
fi

# 2. Check Redis
echo "[2/5] Verifying Redis Server..."
if ! redis-cli ping 2>/dev/null | grep -q PONG; then
    echo "  [!] Redis is not reachable. Starting redis-server..."
    redis-server --daemonize yes --dir /tmp || true
fi
if redis-cli ping 2>/dev/null | grep -q PONG; then
    echo "  ✓ Redis Cache & Token Blacklist active on port 6379."
else
    echo "  [!] Redis not running (backend will operate with graceful fallback)."
fi

# 3. Start Python AI Microservice (Port 8000)
echo "[3/5] Starting Python AI & Document Intelligence Service (Port 8000)..."
if command -v lsof >/dev/null 2>&1 && lsof -t -i :8000 >/dev/null 2>&1; then
    kill -9 $(lsof -t -i :8000) || true
fi
cd "$PROJECT_ROOT/ai-service"
if [ -d /opt/homebrew/opt/libomp/lib ]; then
    export DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/opt/libomp/lib
fi
export DCARE_MODELS_DIR="$PROJECT_ROOT/models"
export DCARE_UPLOAD_DIR="$PROJECT_ROOT/uploaded-documents"
"$PROJECT_ROOT/ai-service/venv/bin/uvicorn" app.main:app --host 0.0.0.0 --port 8000 > "$PROJECT_ROOT/ai-service.log" 2>&1 &
AI_PID=$!
echo "  ✓ AI Microservice started (PID: $AI_PID, Logs: ai-service.log)"

for _ in $(seq 1 20); do
    if curl -s http://localhost:8000/health >/dev/null 2>&1; then
        echo "  ✓ AI Health endpoint verified (UP)."
        break
    fi
    sleep 1
done

# 4. Start Spring Boot Backend (Port 8080)
echo "[4/5] Starting Spring Boot Enterprise Backend (Port 8080)..."
if command -v lsof >/dev/null 2>&1 && lsof -t -i :8080 >/dev/null 2>&1; then
    kill -9 $(lsof -t -i :8080) || true
fi
cd "$PROJECT_ROOT/backend"
export DCARE_UPLOAD_DIR="$PROJECT_ROOT/uploaded-documents"
export DCARE_MODELS_DIR="$PROJECT_ROOT/models"
mvn spring-boot:run > "$PROJECT_ROOT/backend.log" 2>&1 &
BACKEND_PID=$!
echo "  ✓ Spring Boot Backend started (PID: $BACKEND_PID, Logs: backend.log)"

# 5. Start React + Vite Frontend (Port 5173)
echo "[5/5] Starting React Frontend Dev Server (Port 5173)..."
if command -v lsof >/dev/null 2>&1 && lsof -t -i :5173 >/dev/null 2>&1; then
    kill -9 $(lsof -t -i :5173) || true
fi
cd "$PROJECT_ROOT/frontend"
npm run dev -- --host 0.0.0.0 --port 5173 > "$PROJECT_ROOT/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "  ✓ React Frontend started (PID: $FRONTEND_PID, Logs: frontend.log)"

echo "======================================================================"
echo " ✓ DCARE PLATFORM IS ACTIVE & READY!"
echo "----------------------------------------------------------------------"
echo " Web Application URL:   http://localhost:5173"
echo " Backend REST API URL:  http://localhost:8080/api"
echo " AI Microservice URL:   http://localhost:8000"
echo "----------------------------------------------------------------------"
echo " Demo User Logins (RBAC Authenticated):"
echo "  • Claim Officer:       officer@dcare.local      / Officer@123"
echo "  • Fraud Investigator:  investigator@dcare.local / Investigator@123"
echo "  • Customer:            customer@dcare.local     / Customer@123"
echo "  • Administrator:       admin@dcare.local        / Admin@123"
echo "======================================================================"

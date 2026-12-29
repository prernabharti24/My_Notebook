#!/bin/sh
set -e

PORT="${BACKEND_PORT:-8001}"
PUBLIC_PORT="${PUBLIC_BACKEND_PORT:-$PORT}"

echo "Running database migrations..."
alembic upgrade head

uvicorn app.main:app --host 0.0.0.0 --port "$PORT" &
UVICORN_PID=$!

trap 'kill -TERM "$UVICORN_PID" 2>/dev/null || true; wait "$UVICORN_PID"' TERM INT

# Wait until the backend health endpoint responds before displaying the URL
until python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${PORT}/api/health', timeout=2)" >/dev/null 2>&1; do
  if ! kill -0 "$UVICORN_PID" 2>/dev/null; then
    wait "$UVICORN_PID"
    exit $?
  fi
  sleep 0.5
done

echo ""
echo "========================================"
echo "BACKEND SERVER:"
echo "http://localhost:${PUBLIC_PORT}"
echo ""
echo "BACKEND API DOCUMENTATION:"
echo "http://localhost:${PUBLIC_PORT}/docs"
echo "========================================"
echo ""

wait "$UVICORN_PID"

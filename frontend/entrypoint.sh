#!/bin/sh
set -e

FRONTEND_URL="http://localhost:${FRONTEND_PORT:-5174}"
BACKEND_URL="http://localhost:${BACKEND_PORT:-8001}"

(
  until wget -qO- http://127.0.0.1:80/ >/dev/null 2>&1 && wget -qO- http://backend:8001/api/health >/dev/null 2>&1; do
    sleep 0.5
  done
  echo ""
  echo "========================================"
  echo "NOTEBOOK WEBSITE STARTED SUCCESSFULLY"
  echo "========================================"
  echo ""
  echo "FRONTEND WEBSITE:"
  echo "${FRONTEND_URL}"
  echo ""
  echo "BACKEND SERVER:"
  echo "${BACKEND_URL}"
  echo ""
  echo "BACKEND API DOCUMENTATION:"
  echo "${BACKEND_URL}/docs"
  echo ""
  echo "========================================"
  echo ""
) &

exec /docker-entrypoint.sh nginx -g "daemon off;"

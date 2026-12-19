#!/usr/bin/env bash
# Starts everything needed for the demo: MongoDB (Docker), backend :8080, admin :5173, mobile web :8082.
# Ctrl+C stops backend/admin/mobile (MongoDB keeps running so data is kept).
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOGS="$ROOT/.demo-logs"; mkdir -p "$LOGS"
PIDS=()

stop_all() { echo; echo "Stopping backend / admin / mobile..."; for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done; pkill -P $$ 2>/dev/null; exit 0; }
trap stop_all INT TERM

for port in 8080 5173 8082; do
  if lsof -iTCP:$port -sTCP:LISTEN -n -P >/dev/null 2>&1; then
    echo "Port $port is already in use. Stop whatever is using it first."; exit 1
  fi
done

echo "1/4 MongoDB (Docker)..."
if docker info >/dev/null 2>&1; then
  (cd "$ROOT/localmate-backend" && docker compose up -d mongodb >/dev/null 2>&1) && echo "    MongoDB container is up (data is kept between runs)."
else
  echo "    Docker is not running -> backend will use a temporary in-memory database (data lost on stop)."
  echo "    To keep data: open OrbStack/Docker, then run this again."
fi

echo "2/4 Backend  (http://localhost:8080)"
(cd "$ROOT/localmate-backend" && PORT=8080 NODE_ENV=development exec node server.js >"$LOGS/backend.log" 2>&1) & PIDS+=($!)
echo "3/4 Admin    (http://localhost:5173)"
(cd "$ROOT/localmate-admin" && exec npx vite --port 5173 >"$LOGS/admin.log" 2>&1) & PIDS+=($!)
echo "4/4 Mobile   (http://localhost:8082)  - first start takes ~1 minute to build"
(cd "$ROOT/localmate-mobile" && CI=1 EXPO_NO_TELEMETRY=1 exec npx expo start --web --port 8082 >"$LOGS/mobile.log" 2>&1) & PIDS+=($!)

wait_for() { for _ in $(seq 1 150); do curl -s -o /dev/null "$1" && return 0; sleep 1; done; return 1; }
wait_for http://localhost:8080/health && echo "  OK backend" || echo "  !! backend not ready, see $LOGS/backend.log"
grep -q "host=127.0.0.1" "$LOGS/backend.log" 2>/dev/null && echo "     -> using real MongoDB" || echo "     -> using in-memory database"
wait_for http://localhost:5173 && echo "  OK admin"  || echo "  !! admin not ready, see $LOGS/admin.log"
wait_for http://localhost:8082 && echo "  OK mobile" || echo "  !! mobile not ready, see $LOGS/mobile.log"

cat <<MSG

================ LOCALMATE DEMO READY ================
 Mobile (open in a narrow window):  http://localhost:8082
 Admin web:                         http://localhost:5173
 Backend API docs:                  http://localhost:8080/api-docs

 Tourist: tourist@test.com / password123
 Guide:   guide@test.com   / password123
 Admin:   admin@localmate.com / admin123

 Press Ctrl+C to stop.   Logs: $LOGS
======================================================
MSG
wait

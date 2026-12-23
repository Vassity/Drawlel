#!/usr/bin/env bash
set -euo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}")"
PROJECT_DIR="$(cd "$(dirname "$SCRIPT_PATH")/.." && pwd)"
PORT="${DRAWLEL_PORT:-3777}"
HOST="127.0.0.1"
URL="http://${HOST}:${PORT}"
CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/drawlel"
PID_FILE="${CACHE_DIR}/server.pid"
LOG_FILE="${CACHE_DIR}/server.log"

mkdir -p "$CACHE_DIR"

is_running() {
  curl -sf --max-time 1 "${URL}/api/videos" >/dev/null 2>&1
}

open_browser() {
  if command -v xdg-open >/dev/null 2>&1; then
    nohup xdg-open "$URL" >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then
    open "$URL"
  else
    echo "Open Drawlel at: $URL"
  fi
}

case "${1:-}" in
  --mcp)
    exec node "${PROJECT_DIR}/mcp/server.mjs"
    ;;
  --status)
    if is_running; then
      echo "Drawlel is running at ${URL}"
      exit 0
    else
      echo "Drawlel is not running."
      exit 1
    fi
    ;;
  --stop)
    if [[ -f "$PID_FILE" ]]; then
      PID="$(cat "$PID_FILE")"
      if kill -0 "$PID" 2>/dev/null; then
        kill "$PID" 2>/dev/null || true
        sleep 0.5
        echo "Stopped Drawlel server (PID ${PID})."
      fi
      rm -f "$PID_FILE"
    else
      echo "No Drawlel PID file found."
    fi
    exit 0
    ;;
esac

if is_running; then
  open_browser
  exit 0
fi

cd "$PROJECT_DIR"

# Build automatically if production bundle is missing
if [[ ! -d ".next" ]]; then
  echo "Building Drawlel for first launch..." >>"$LOG_FILE"
  npm run build >>"$LOG_FILE" 2>&1
fi

# Start local production server detached cleanly
nohup "$PROJECT_DIR/node_modules/.bin/next" start -p "$PORT" -H "$HOST" >>"$LOG_FILE" 2>&1 < /dev/null &
SERVER_PID=$!
echo "$SERVER_PID" >"$PID_FILE"

# Wait up to 15s for server readiness
for _ in $(seq 1 75); do
  if is_running; then
    open_browser
    exit 0
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "Drawlel failed to start. Check logs at ${LOG_FILE}" >&2
    exit 1
  fi
  sleep 0.2
done

echo "Timed out waiting for Drawlel at ${URL}. Check logs at ${LOG_FILE}" >&2
exit 1

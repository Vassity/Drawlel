#!/usr/bin/env bash
set -euo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}")"
PROJECT_DIR="$(cd "$(dirname "$SCRIPT_PATH")/.." && pwd)"

# Load optional local user config (e.g. DRAWLEL_VIDEOS_DIR, DRAWLEL_PORT)
ENV_FILE="${XDG_CONFIG_HOME:-$HOME/.config}/drawlel/env"
if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

PORT="${DRAWLEL_PORT:-3777}"
HOST="127.0.0.1"
URL="http://${HOST}:${PORT}"
CACHE_DIR="${XDG_CACHE_HOME:-$HOME/.cache}/drawlel"
PID_FILE="${CACHE_DIR}/server.pid"
BUILD_STAMP_FILE="${CACHE_DIR}/server.build_id"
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

stop_server() {
  local stopped=0
  if [[ -f "$PID_FILE" ]]; then
    local pid
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      stopped=1
    fi
    rm -f "$PID_FILE"
  fi

  # Also stop any orphaned listener bound to PORT (e.g. started manually)
  if command -v ss >/dev/null 2>&1; then
    local port_pid
    port_pid="$(ss -ltnp 2>/dev/null | awk -v p=":${PORT}" '$4 ~ p"$" {print $0}' | sed -n 's/.*pid=\([0-9]*\).*/\1/p' | head -n 1 || true)"
    if [[ -n "$port_pid" ]] && kill -0 "$port_pid" 2>/dev/null; then
      kill "$port_pid" 2>/dev/null || true
      stopped=1
    fi
  fi

  rm -f "$BUILD_STAMP_FILE"
  if [[ "$stopped" -eq 1 ]]; then
    sleep 0.5
    echo "Stopped Drawlel server on port ${PORT}."
  fi
}

needs_build() {
  local build_id="${PROJECT_DIR}/.next/BUILD_ID"
  if [[ ! -f "$build_id" ]]; then
    return 0
  fi
  if find "${PROJECT_DIR}/src" "${PROJECT_DIR}/package.json" "${PROJECT_DIR}/next.config.ts" -newer "$build_id" -print -quit 2>/dev/null | grep -q .; then
    return 0
  fi
  return 1
}

current_build_id() {
  cat "${PROJECT_DIR}/.next/BUILD_ID" 2>/dev/null || echo ""
}

FORCE_RESTART=0
OPEN_AFTER=1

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
    stop_server
    exit 0
    ;;
  --restart)
    FORCE_RESTART=1
    ;;
  --restart-no-open)
    FORCE_RESTART=1
    OPEN_AFTER=0
    ;;
esac

cd "$PROJECT_DIR"

REBUILT=0
if needs_build; then
  echo "Building Drawlel..." >>"$LOG_FILE"
  npm run build >>"$LOG_FILE" 2>&1
  REBUILT=1
fi

DISK_BUILD_ID="$(current_build_id)"
RUNNING_BUILD_ID="$(cat "$BUILD_STAMP_FILE" 2>/dev/null || echo "")"

if is_running; then
  if [[ "$FORCE_RESTART" -eq 1 || "$REBUILT" -eq 1 || "$DISK_BUILD_ID" != "$RUNNING_BUILD_ID" ]]; then
    stop_server
  else
    [[ "$OPEN_AFTER" -eq 1 ]] && open_browser
    exit 0
  fi
fi

# Start local production server detached cleanly
setsid "$PROJECT_DIR/node_modules/.bin/next" start -p "$PORT" -H "$HOST" >>"$LOG_FILE" 2>&1 < /dev/null &
SERVER_PID=$!
echo "$SERVER_PID" >"$PID_FILE"
echo "$DISK_BUILD_ID" >"$BUILD_STAMP_FILE"

# Wait up to 15s for server readiness
for _ in $(seq 1 75); do
  if is_running; then
    [[ "$OPEN_AFTER" -eq 1 ]] && open_browser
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

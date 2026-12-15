#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
cd "$ROOT"

if [ ! -f "tools/check-environment.mjs" ] || [ ! -f "tools/serve-dist.mjs" ]; then
  echo "START_BLOCKED: learner workspace files are missing" >&2
  exit 2
fi

MODE=""
if node tools/check-environment.mjs --mode=dev >/dev/null; then
  MODE="dev"
elif node tools/check-environment.mjs --mode=prebuilt >/dev/null; then
  MODE="prebuilt"
else
  echo "START_BLOCKED: supported Node, local dependencies, and prebuilt bundle checks did not pass; no network install was attempted" >&2
  exit 2
fi

# npm is instructed to stay offline; this script never installs or downloads dependencies.
export npm_config_offline=true
LEARNER_PORT=${LEARNER_PORT:-4173}
RUNTIME_DIR="$ROOT/.runtime"
LOG_FILE="$RUNTIME_DIR/learner.log"
mkdir -p "$RUNTIME_DIR"

if [ "$MODE" = "dev" ]; then
  npm run dev:learner -- --host 127.0.0.1 --port "$LEARNER_PORT" >"$LOG_FILE" 2>&1 &
else
  node tools/serve-dist.mjs --host 127.0.0.1 --port "$LEARNER_PORT" >"$LOG_FILE" 2>&1 &
fi
SERVER_PID=$!
cleanup() { kill "$SERVER_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

READY=0
for _ in $(seq 1 30); do
  if node -e 'require("node:http").get(process.argv[1], response => process.exit(response.statusCode && response.statusCode < 500 ? 0 : 1)).on("error", () => process.exit(1))' "http://127.0.0.1:$LEARNER_PORT/"; then
    READY=1
    break
  fi
  sleep 1
done
if [ "$READY" -ne 1 ]; then
  echo "START_BLOCKED: local learner service health check failed; see $LOG_FILE" >&2
  exit 3
fi

URL="http://127.0.0.1:$LEARNER_PORT/"
echo "LEARNER_URL=$URL"
echo "LEARNER_MODE=$MODE"
echo "LEARNER_LOG=$LOG_FILE"
open "$URL"
wait "$SERVER_PID"

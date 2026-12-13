#!/bin/sh
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
cd "$ROOT"

if [ ! -f "package.json" ] || [ ! -f "apps/learner/vite.config.ts" ]; then
  echo "START_BLOCKED: learner workspace files are missing" >&2
  exit 2
fi

if ! node tools/check-environment.mjs >/dev/null; then
  echo "START_BLOCKED: local environment check did not pass; no dependency installation was attempted" >&2
  exit 2
fi

if [ ! -e "node_modules/.bin/vite" ] && [ ! -e "apps/learner/node_modules/.bin/vite" ]; then
  echo "START_BLOCKED: local Vite dependency is not installed; no network install was attempted" >&2
  exit 2
fi

# npm is instructed to stay offline; this script never installs or downloads dependencies.
export npm_config_offline=true
exec npm run dev:learner -- --host 127.0.0.1

#!/bin/sh
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR/.."
if [ -f "$PWD/runtime-manifest.json" ] && [ ! -x "$PWD/runtime/node" ]; then
  echo "无法停止：此离线产品包缺少声明的 runtime/node。" >&2
  exit 2
fi
if [ -x "$PWD/runtime/node" ]; then
  export AGENT_VILLAGE_BUNDLED_RUNTIME=YES
  exec "$PWD/runtime/node" tools/stop-local.mjs "$@"
fi
if command -v node >/dev/null 2>&1; then
  export AGENT_VILLAGE_BUNDLED_RUNTIME=NO
  exec node tools/stop-local.mjs "$@"
fi
echo "无法停止：产品包缺少 runtime/node，且系统没有 Node。" >&2
exit 2

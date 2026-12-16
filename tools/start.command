#!/bin/sh
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$SCRIPT_DIR/.."
if [ -f "$PWD/runtime-manifest.json" ] && [ ! -x "$PWD/runtime/node" ]; then
  echo "无法启动：此离线产品包声明必须使用包内 runtime/node，但文件缺失。" >&2
  exit 2
fi
if [ -x "$PWD/runtime/node" ]; then
  export AGENT_VILLAGE_BUNDLED_RUNTIME=YES
  exec "$PWD/runtime/node" tools/start-local.mjs "$@"
fi
if command -v node >/dev/null 2>&1; then
  export AGENT_VILLAGE_BUNDLED_RUNTIME=NO
  exec node tools/start-local.mjs "$@"
fi
echo "无法启动：产品包缺少 runtime/node，且系统没有 Node。请重新解压完整的 Mac-ARM64 包。" >&2
exit 2

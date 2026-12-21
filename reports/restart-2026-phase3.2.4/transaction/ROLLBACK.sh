#!/bin/sh
set -eu
BASE_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SOURCE="$BASE_DIR/protected-originals/design-tokens.ts"
TARGET=${1:-"$BASE_DIR/rollback-test/design-tokens.ts"}
mkdir -p "$(dirname -- "$TARGET")"
before=$(shasum -a 256 "$TARGET" | awk '{print $1}')
original=$(shasum -a 256 "$SOURCE" | awk '{print $1}')
cp "$SOURCE" "$TARGET"
after=$(shasum -a 256 "$TARGET" | awk '{print $1}')
if [ "$after" != "$original" ]; then
  printf '%s\n' "ROLLBACK_RESULT=FAIL" >&2
  exit 1
fi
printf 'ROLLBACK_TARGET=%s\n' "$TARGET"
printf 'ROLLBACK_BEFORE_SHA256=%s\n' "$before"
printf 'ROLLBACK_AFTER_SHA256=%s\n' "$after"
printf 'ROLLBACK_SOURCE_SHA256=%s\n' "$original"
printf 'ROLLBACK_RESULT=PASS\n'

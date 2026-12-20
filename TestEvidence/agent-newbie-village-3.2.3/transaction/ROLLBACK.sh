#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
ORIGINAL="$ROOT/protected-originals/lesson-renderer.ts"
MODIFIED="$ROOT/MODIFIED_FILE.lesson-renderer.ts"
TARGET="${1:-$ROOT/rollback-test/lesson-renderer.ts}"
mkdir -p "$(dirname "$TARGET")"
original_hash="$(shasum -a 256 "$ORIGINAL" | awk '{print $1}')"
modified_hash="$(shasum -a 256 "$MODIFIED" | awk '{print $1}')"
cp "$MODIFIED" "$TARGET"
pre_restore_hash="$(shasum -a 256 "$TARGET" | awk '{print $1}')"
cp "$ORIGINAL" "$TARGET"
restored_hash="$(shasum -a 256 "$TARGET" | awk '{print $1}')"
test "$pre_restore_hash" = "$modified_hash"
test "$restored_hash" = "$original_hash"
if cmp -s "$TARGET" "$MODIFIED"; then
  echo "ROLLBACK_RESULT=FAIL_TARGET_STILL_MODIFIED"
  exit 1
fi
printf 'ROLLBACK_RESULT=PASS\nORIGINAL_SHA256=%s\nMODIFIED_SHA256=%s\nTARGET_SHA256_AFTER_RESTORE=%s\nTARGET=%s\n' "$original_hash" "$modified_hash" "$restored_hash" "$TARGET"

#!/bin/sh
set -eu
target=${1:?target path required}
baseline=${2:?baseline path required}
tmp="${target}.rollback.$$"
cp "$baseline" "$tmp"
mv "$tmp" "$target"
printf 'ROLLBACK_RESTORED target=%s from=%s\n' "$target" "$baseline"

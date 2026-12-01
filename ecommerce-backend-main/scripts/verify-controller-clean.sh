#!/usr/bin/env bash
set -euo pipefail

ITERATIONS="${1:-100}"
TARGET_DIR="src/routes"
INCLUDE_GLOB='*.controller.ts'

LEGACY_PATTERN='@ResponseMessage\(|@HttpCode\((HttpStatus\.OK|200)\)|return \{ message: [A-Z_]+\.[A-Z_]+ \};'

if ! [[ "$ITERATIONS" =~ ^[0-9]+$ ]] || [[ "$ITERATIONS" -lt 1 ]]; then
  echo "[verify-controller-clean] iterations must be a positive integer"
  exit 1
fi

for ((i = 1; i <= ITERATIONS; i++)); do
  if grep -R -n -E "$LEGACY_PATTERN" "$TARGET_DIR" --include="$INCLUDE_GLOB" >/dev/null; then
    echo "[verify-controller-clean] legacy pattern found on pass $i"
    grep -R -n -E "$LEGACY_PATTERN" "$TARGET_DIR" --include="$INCLUDE_GLOB" | head -n 20
    exit 1
  fi

done

echo "[verify-controller-clean] passed $ITERATIONS iteration(s)"

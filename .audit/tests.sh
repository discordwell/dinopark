#!/bin/bash
# tests.sh WORKERS FOLDER...   on the worker: the tests of these folders, and at the end each file that failed once more by itself
w=$1; shift
pnpm -s vitest run "$@" --passWithNoTests --maxWorkers="$w" > "$OUT/tests.log" 2>&1
LC_ALL=C sed 's/\x1b\[[0-9;]*m//g' "$OUT/tests.log" | grep -aE "Tests |Test Files" | tail -2
for f in $(LC_ALL=C sed 's/\x1b\[[0-9;]*m//g' "$OUT/tests.log" | grep -aoE "FAIL +(\|node\| )?[^ ]+\.test\.ts" | grep -oE "[^ ]+\.test\.ts" | sort -u); do
  echo "== again, alone: $f"; pnpm -s vitest run "$f" 2>&1 | LC_ALL=C sed 's/\x1b\[[0-9;]*m//g' | grep -aE "×|AssertionError|Error:|❯ src|Tests " | cut -c1-260 | head -24
done

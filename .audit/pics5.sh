#!/bin/bash
# pics5.sh "UNASKED SPECS" "HOME SPECS"   on the worker: builds once and photographs both
export ISLES=$PWD/.audit/isles
pnpm -s build > "$OUT/build.log" 2>&1 || { tail -n 5 "$OUT/build.log"; exit 1; }
export DRIVE_NO_BUILD=1
[ -n "${1:-}" ] && node tools/look/unasked-frames.ts "$OUT" --at="$1" --size=800x500
if [ -n "${2:-}" ]; then mkdir -p "$OUT/h"; node tools/look/home-frames.ts "$OUT/h" --at="$2" --size=800x500; for f in "$OUT"/h/*.jpg; do mv "$f" "$OUT/5$(basename "$f")"; done; rmdir "$OUT/h"; fi

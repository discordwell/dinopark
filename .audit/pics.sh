#!/bin/bash
# pics.sh "SPECS" [SIZE]   on the worker: builds once and photographs pens (tools/look/home-frames.ts)
export ISLES=$PWD/.audit/isles
pnpm -s build > "$OUT/build.log" 2>&1 || { tail -n 5 "$OUT/build.log"; exit 1; }
DRIVE_NO_BUILD=1 node tools/look/home-frames.ts "$OUT" --at="$1" --size="${2:-900x560}"

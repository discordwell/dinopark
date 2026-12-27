#!/bin/bash
# pics6.sh "UNASKED SPECS" "HOME SPECS" [DAY SEED]   on the worker: builds once and photographs all three
bash .audit/pics5.sh "$1" "${2:-}"
[ -n "${3:-}" ] && ISLES=$PWD/.audit/isles DRIVE_NO_BUILD=1 node tools/look/day-unasked.ts "$OUT" --seed="$3"
exit 0

#!/bin/sh
# Reruns the whole merged simulation from the repository root:
#   sh sim/all.sh [outdir=/tmp/dinopark-sim/final] [maps=500]
# Rules come from sim/rules.mjs; DINOPARK_TUNE="TABLE.key=value,..." overrides them.
# A stopped run resumes: run.mjs skips maps already in <outdir>/records.jsonl.
set -e
OUT=${1:-/tmp/dinopark-sim/final}
MAPS=${2:-500}
node sim/check.mjs
node sim/run.mjs --maps "$MAPS" --workers 4 --out "$OUT"
node sim/levers.mjs "$OUT" 100
node sim/freelunch.mjs "$OUT" 40
node sim/recipes.mjs "$OUT" 50 60
node sim/report.mjs "$OUT" > /dev/null
echo "tables: $OUT/tables.md"

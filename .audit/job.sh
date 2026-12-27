#!/bin/bash
# job.sh MACHINE JOB OUTDIR 'COMMAND' [MEM]   commits and pushes what stands, runs COMMAND on the worker (it writes into $OUT), waits, prints the end of it, and fetches its pictures small
set -u
export BOAT_ON=$1; R=~/.claude/orchestrate/dinopark/bin/boat-run.sh; C=~/.claude/orchestrate/dinopark/checkouts/lane-own-way
j=$2 o=$3 c=${4:-} mem=${5:-5}
if [ -z "${FETCH:-}" ]; then
  cd $C && { git add -A; git add -f .audit; git commit -qm "${MSG:-wip: home/own-way}" 2>/dev/null; git push -q origin home/own-way 2>/dev/null; }
  $R start --mem "$mem" home/own-way "$j" "$c; ls \$OUT" 2>&1 | tail -1
fi
r=$($R wait "$j" 2>&1)
printf '%s\n' "$r" | grep -v 'chunk\|vite\|Consider\|dynamic\|rolldown\|^$' | cut -c1-1500 | tail -${TAIL:-60}
mkdir -p "$o"
for f in $(printf '%s\n' "$r" | grep -oE '^[0-9]+-.*\.jpg$'); do
  [ -s "$o/$f" ] && continue
  for k in 1 2 3; do $R get "$j" "$f" > "$o/$f" 2>/dev/null; [ -s "$o/$f" ] && break; sleep 4; done
done
ls "$o"

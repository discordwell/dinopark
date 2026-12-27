#!/bin/bash
# ON=w3 job.sh JOB OUTDIR 'COMMAND' [MEM]   commits and pushes what stands, runs COMMAND on a rented machine (it writes into $OUT), waits, prints the end of it, and fetches its pictures small
# NOWAIT=1 starts it only; FETCH=1 waits for one already started.
set -u
export BOAT_ON=${ON:-w3}; R=~/.claude/orchestrate/dinopark/bin/boat-run.sh; C=~/.claude/orchestrate/dinopark/checkouts/lane-hand
j=$1 o=$2 c=${3:-} mem=${4:-5}
if [ -z "${FETCH:-}" ]; then
  cd $C && { git add -A; git add -f .audit/*.ts .audit/*.sh; git commit -qm "${MSG:-wip: home/hand looks}" 2>/dev/null; git push -q origin home/hand 2>/dev/null; }
  $R start --mem "$mem" home/hand "$j" "$c; ls \$OUT" 2>&1 | tail -1
  [ -n "${NOWAIT:-}" ] && exit 0
fi
r=$($R wait "$j" 2>&1)
printf '%s\n' "$r" | grep -v 'chunk\|vite\|Consider\|dynamic\|rolldown\|^$' | cut -c1-1800 | tail -${TAIL:-60}
mkdir -p "$o"
for f in $(printf '%s\n' "$r" | grep -oE '^[0-9]+-.*\.jpg$'); do
  [ -s "$o/$f" ] && continue
  for k in 1 2 3; do $R get "$j" "$f" > "$o/$f.full" 2>/dev/null; [ -s "$o/$f.full" ] && break; sleep 4; done
  sips -Z "${W:-800}" -s format jpeg -s formatOptions 62 "$o/$f.full" --out "$o/$f" > /dev/null 2>&1
done
ls "$o" | grep -v full

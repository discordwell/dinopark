#!/bin/bash
# job.sh JOB OUTDIR 'COMMAND' [MEM]   commits and pushes what stands on home/unasked, puts .audit on top of it as home/unasked-lab (never merged), runs COMMAND there on w2 (it writes into $OUT), waits, prints the end of it, fetches its pictures small
# NOWAIT=1 starts it only; FETCH=1 waits for one already started. W: the pictures' long side.
set -u
export BOAT_ON=${ON:-w2}; R=~/.claude/orchestrate/dinopark/bin/boat-run.sh; C=~/.claude/orchestrate/dinopark/checkouts/lane-unasked
j=$1 o=$2 c=${3:-} mem=${4:-4}
if [ -z "${FETCH:-}" ]; then
  cd $C || exit 1
  git add -A; git commit -qm "${MSG:-wip: home/unasked}" 2>/dev/null; git push -q origin home/unasked 2>/dev/null
  export GIT_INDEX_FILE=$C/.git-lab-index; rm -f "$GIT_INDEX_FILE"; git read-tree HEAD; git add --sparse -f .audit 2>/dev/null; t=$(git write-tree); k=$(git commit-tree "$t" -p HEAD -m "lab: tools of home/unasked, not to be merged"); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
  git push -qf origin "$k:refs/heads/home/unasked-lab" 2>/dev/null
  $R start --mem "$mem" home/unasked-lab "$j" "$c; ls \$OUT" 2>&1 | tail -1
  [ -n "${NOWAIT:-}" ] && exit 0
fi
r=$($R wait "$j" 2>&1)
printf '%s\n' "$r" | grep -v 'chunk\|vite\|Consider\|dynamic\|rolldown\|^$' | cut -c1-1800 | tail -60
mkdir -p "$o"
for f in $(printf '%s\n' "$r" | grep -oE '^[0-9]+-.*\.jpg$'); do
  [ -s "$o/$f" ] && continue
  for k in 1 2 3; do $R get "$j" "$f" > "$o/$f.full" 2>/dev/null; [ -s "$o/$f.full" ] && break; sleep 4; done
  sips -Z "${W:-900}" -s format jpeg -s formatOptions 62 "$o/$f.full" --out "$o/$f" > /dev/null 2>&1
done
ls "$o" | grep -v full

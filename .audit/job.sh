#!/bin/bash
# job.sh JOB 'COMMAND' [MEM]   commits and pushes what stands (the audit scripts among it), and starts COMMAND at that commit on a worker (ON=w2); it writes into $OUT
# job.sh wait JOB             waits for it (up to 27 minutes) and prints the end of what it said
# job.sh get JOB FILE TO      one file of it
set -u
export BOAT_ON=${ON:-w2}; R=~/.claude/orchestrate/dinopark/bin/boat-run.sh; C=~/.claude/orchestrate/dinopark/checkouts/lane-evening
if [ "$1" = wait ]; then
  for k in 1; do r=$($R wait "$2" 2>&1); grep -q '^still running\|waiting for room\|did not answer' <<< "$r" || break; done
  printf '%s\n' "$r" | grep -v 'chunk\|Consider\|dynamic\|rolldown\|^$' | cut -c1-900 | tail -"${3:-50}"
  exit 0
fi
if [ "$1" = get ]; then
  for k in 1 2 3; do $R get "$2" "$3" > "$4" 2>/dev/null; [ -s "$4" ] && break; sleep 5; done
  ls -la "$4"; exit 0
fi
cd $C && { git add -A; git add -f .audit; git commit -qm "${MSG:-wip: the evening watched}" 2>/dev/null; for k in 1 2 3 4; do git push -q origin home/evening 2>&1 | grep -v remote; [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/home/evening)" ] && break; sleep 20; done; }; [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/home/evening)" ] || { echo "not pushed"; exit 1; }
$R start --mem "${3:-4}" home/evening "$1" "$2" 2>&1 | tail -1

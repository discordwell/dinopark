#!/bin/bash
# local.sh FILE...   one test file after another on this Mac, a line for each, and what failed
cd /Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked || exit 1
for f in "$@"; do
  r=$(npx vitest run "$f" 2>&1 | LC_ALL=C sed 's/\x1b\[[0-9;]*m//g')
  echo "$(date -u +%H:%M) $f: $(grep -aE 'Tests ' <<< "$r" | tail -1)"
  grep -aE '×|AssertionError|Error:|❯ src' <<< "$r" | cut -c1-240 | head -12
done

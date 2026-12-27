#!/bin/bash
# hidget.sh PREFIX   fetches what the three jobs PREFIX1, PREFIX4, PREFIX7 have by now, and prints hidden.ts's table before and after
cd /Users/discordwell/.claude/orchestrate/dinopark/checkouts/lane-unasked || exit 1
R=~/.claude/orchestrate/dinopark/bin/boat-run.sh; o=.audit/out/$1; mkdir -p "$o"; rm -f "$o"/*
for n in 1 4 7; do for w in w1 w2 w3; do
  BOAT_ON=$w $R get "$1$n" nothing > /dev/null 2>&1
  for s in $n $((n + 1)) $((n + 2)); do for k in before after; do
    BOAT_ON=$w $R get "$1$n" "$k-$s.txt" 2>/dev/null | grep '^{"way"' > "$o/x" && [ -s "$o/x" ] && mv "$o/x" "$o/$k-$s.txt"
  done; done
done; done
rm -f "$o/x"
for k in before after; do ls "$o"/$k-*.txt > /dev/null 2>&1 && { echo "== $k"; node tools/play/hidden.ts --sum "$o"/$k-*.txt; }; done

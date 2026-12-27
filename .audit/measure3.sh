#!/bin/bash
# measure3.sh   on the worker, in little room: 24 islands, one tool after another: points 5, 6, 2 and 4
export ISLES=$PWD/.audit/isles NODE_OPTIONS=--max-old-space-size=1500
A=$(seq 1 24)
node tools/play/huts.ts $A > "$OUT/huts-after.txt" 2>&1
node tools/play/huts.ts $A --south > "$OUT/huts-before.txt" 2>&1
tail -n 4 "$OUT"/huts-*.txt
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do
  for t in "boards.ts" "boards.ts --before" "unasked.ts" "dead.ts"; do set -- $t; echo "== $t $g"; node tools/play/$1 $g ${2:-} 2>&1 | tail -n 14 | cut -c1-260; done
done

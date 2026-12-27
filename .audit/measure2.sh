#!/bin/bash
# measure2.sh   on the worker: 24 islands in three parts: points 2, 4, 5 and 6, before and after
export ISLES=$PWD/.audit/isles
p=""
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do n=${g%% *}
  (node tools/play/huts.ts $g > "$OUT/huts-after-$n.txt" 2>&1
   node tools/play/huts.ts $g --south > "$OUT/huts-before-$n.txt" 2>&1
   node tools/play/boards.ts $g > "$OUT/boards-after-$n.txt" 2>&1
   node tools/play/boards.ts $g --before > "$OUT/boards-before-$n.txt" 2>&1
   node tools/play/unasked.ts $g > "$OUT/unasked-$n.txt" 2>&1
   node tools/play/dead.ts $g > "$OUT/dead-$n.txt" 2>&1) & p="$p $!"; done
for x in $p; do wait $x; done
tail -n 4 "$OUT"/huts-*.txt "$OUT"/boards-*.txt
tail -n 12 "$OUT"/unasked-*.txt
head -n 5 "$OUT"/dead-*.txt

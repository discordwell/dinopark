#!/bin/bash
# nights2.sh   on the worker: whole nights by scripted players on nine islands as the lane stands now, three side by side
export ISLES=$PWD/.audit/isles; mkdir -p "$OUT/st"; p=""
for g in "1 2 3" "4 5 6" "7 8 9"; do n=${g%% *}
  (for s in $g; do for w in sneak shoot; do node tools/play/ways.ts $w $s --trace --states="$OUT/st" >> "$OUT/after-$n.txt" 2>&1; done; done) & p="$p $!"; done
for x in $p; do wait $x; done
grep -h "^{" "$OUT"/after-*.txt | cut -c1-420

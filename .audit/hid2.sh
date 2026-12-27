#!/bin/bash
# hid2.sh "SEEDS" "WAYS"   on the worker: R401 as it stands now, on these islands by these players
export ISLES=$PWD/.audit/isles; p=""
for s in $1; do (for w in $2; do node tools/play/hidden.ts $w $s >> "$OUT/after-$s.txt" 2>&1; done) & p="$p $!"; done
for x in $p; do wait $x; done
cat "$OUT"/after-*.txt

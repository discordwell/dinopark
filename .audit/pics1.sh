#!/bin/bash
# pics1.sh   on the worker: builds once, photographs six pens, and measures 24 islands again beside it
export ISLES=.audit/isles
p=""
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do n=${g%% *}; node tools/play/homes.ts $g > "$OUT/after-$n.txt" 2>&1 & p="$p $!"; done
pnpm -s build > "$OUT/build.log" 2>&1 || { tail -n 5 "$OUT/build.log"; exit 1; }
export DRIVE_NO_BUILD=1
node tools/look/home-frames.ts "$OUT" --at="3/landing/Juniper/26;9/landing/Tansy/26;3/landing/Marrow/24;9/hatchery/Bramble/30;9/landing/Basil/38;9/stables/Saffron/12/down;4/stables/Hazel/12/down" --size=900x560
for x in $p; do wait $x; done
tail -n 5 "$OUT"/after-*.txt

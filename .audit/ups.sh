#!/bin/bash
# ups.sh   on the worker: 415, every way up from every side, before (home/unasked-fit2) and now
export ISLES=$PWD/.audit/isles
old=$PWD-ups; [ -d "$old" ] || { git fetch -q origin home/unasked-fit2; git worktree add -f --detach "$old" FETCH_HEAD > /dev/null 2>&1; ln -sfn "$PWD/node_modules" "$old/node_modules"; }
cp tools/play/ups.ts "$old/tools/play/"
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do n=${g%% *}
  (node tools/play/ups.ts $g --near --which > "$OUT/after-$n.txt" 2>&1; cd "$old" && node tools/play/ups.ts $g --near --which > "$OUT/before-$n.txt" 2>&1) & done; wait
git worktree remove --force "$old"
for k in before after; do echo "== $k"; grep -h "^ways up" "$OUT"/$k-*.txt; echo "held by a leg: $(grep -h held: "$OUT"/$k-*.txt | grep -c ':leg:'), by a rail alone: $(grep -h held: "$OUT"/$k-*.txt | grep -v ':leg:' | grep -c 'rails:'), by neither: $(grep -h held: "$OUT"/$k-*.txt | grep -v ':leg:' | grep -vc 'rails:')"; grep -h held: "$OUT"/$k-*.txt | grep -v 'rails:' | cut -c1-240 | head -14; done

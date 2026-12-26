#!/bin/bash
# measure.sh   on the worker: 24 islands, what one finds at a pen, and what is dead, before (at the commit before the decks) and after
export ISLES=$PWD/.audit/isles
old=$PWD-old; [ -d "$old" ] || { git worktree add -f --detach "$old" 1fc04f52b > /dev/null 2>&1; ln -sfn "$PWD/node_modules" "$old/node_modules"; }
cp tools/play/dead.ts "$old/tools/play/dead.ts"
p=""
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do n=${g%% *}
  (node tools/play/homes.ts $g > "$OUT/after-$n.txt" 2>&1; node tools/play/dead.ts $g > "$OUT/dead-after-$n.txt" 2>&1; cd "$old" && node tools/play/dead.ts $g > "$OUT/dead-before-$n.txt" 2>&1) & p="$p $!"; done
for x in $p; do wait $x; done
git worktree remove --force "$old"
tail -n 5 "$OUT"/after-*.txt; head -n 5 "$OUT"/dead-*.txt

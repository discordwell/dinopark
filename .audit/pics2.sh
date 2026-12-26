#!/bin/bash
# pics2.sh   on the worker: builds once, photographs, and beside it measures 24 islands: what one finds at a pen, and what is dead, before (at the commit before the decks) and after
export ISLES=$PWD/.audit/isles
old=$PWD-old; [ -d "$old" ] || { git worktree add -f --detach "$old" 1fc04f52b > /dev/null 2>&1; ln -sfn "$PWD/node_modules" "$old/node_modules"; }
cp tools/play/dead.ts "$old/tools/play/dead.ts"
p=""
for g in "1 2 3 4 5 6 7 8" "9 10 11 12 13 14 15 16" "17 18 19 20 21 22 23 24"; do n=${g%% *}
  (node tools/play/homes.ts $g > "$OUT/after-$n.txt" 2>&1; node tools/play/dead.ts $g > "$OUT/dead-after-$n.txt" 2>&1; cd "$old" && node tools/play/dead.ts $g > "$OUT/dead-before-$n.txt" 2>&1) & p="$p $!"; done
pnpm -s build > "$OUT/build.log" 2>&1 || { tail -n 5 "$OUT/build.log"; exit 1; }
export DRIVE_NO_BUILD=1
node tools/look/home-frames.ts "$OUT" --at="3/landing/Juniper/26;9/landing/Tansy/26;3/landing/Marrow/24;9/hatchery/Bramble/30;9/landing/Basil/38;9/stables/Saffron/12/down;3/landing/Juniper/3/stair;3/landing/Juniper/20/deck" --size=900x560
for x in $p; do wait $x; done
git worktree remove --force "$old"
tail -n 5 "$OUT"/after-*.txt; head -n 4 "$OUT"/dead-*.txt

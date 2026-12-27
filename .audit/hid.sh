#!/bin/bash
# hid.sh "SEEDS"   on the worker: R401, one who fires at nothing, one who fires at the sky when bitten, one who does at every growl, one who shoots; before (the branch home/unasked-fit2, with today's players) and after
export ISLES=$PWD/.audit/isles
old=$PWD-hid; [ -d "$old" ] || { git fetch -q origin home/unasked-fit2; git worktree add -f --detach "$old" FETCH_HEAD > /dev/null 2>&1; ln -sfn "$PWD/node_modules" "$old/node_modules"; }
cp tools/play/ways.ts tools/play/hidden.ts "$old/tools/play/"
p=""
for s in $1; do
  (for w in never sky skies shoot; do node tools/play/hidden.ts $w $s >> "$OUT/after-$s.txt" 2>&1; (cd "$old" && node tools/play/hidden.ts $w $s >> "$OUT/before-$s.txt" 2>&1); done) & p="$p $!"; done
for x in $p; do wait $x; done
git worktree remove --force "$old"
cat "$OUT"/before-*.txt | sed 's/^/B /'; cat "$OUT"/after-*.txt | sed 's/^/A /'

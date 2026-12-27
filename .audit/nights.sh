#!/bin/bash
# nights.sh   on the worker: whole nights by scripted players on the same islands, before this lane (the commit it began from) and now; three side by side. In rows: ways.ts's JSON
export ISLES=$PWD/.audit/isles
old=$PWD-old; [ -d "$old" ] || { git worktree add -f --detach "$old" 1fc04f52b > /dev/null 2>&1; ln -sfn "$PWD/node_modules" "$old/node_modules"; }
p=""
for g in "1 2 3" "4 5 6" "7 8 9"; do n=${g%% *}
  (for s in $g; do for w in sneak shoot; do node tools/play/ways.ts $w $s >> "$OUT/after-$n.txt" 2>&1; (cd "$old" && node tools/play/ways.ts $w $s >> "$OUT/before-$n.txt" 2>&1); done; done) & p="$p $!"; done
for x in $p; do wait $x; done
git worktree remove --force "$old"
echo BEFORE; cat "$OUT"/before-*.txt | cut -c1-420; echo AFTER; cat "$OUT"/after-*.txt | cut -c1-420

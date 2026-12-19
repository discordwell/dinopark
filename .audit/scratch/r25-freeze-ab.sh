# Look round twenty-five, step 7, on w4: frames and script time of the door before and after the scenery's freeze.
set -e
uptime
git show HEAD~1:src/game/fp/fpScreen.ts > /tmp/look-fpScreen-after.ts.unused || true
cp src/game/fp/fpScreen.ts /tmp/look-fpScreen-after.ts
git show HEAD~1:src/game/fp/fpScreen.ts > src/game/fp/fpScreen.ts
grep -c "freeze(sceneryGroup)" src/game/fp/fpScreen.ts || true
node tools/look/handover-frames.ts .audit/r25/px-before .audit/r25/px-states --turn 0 2>&1 | grep -v "^\s*$" | tail -12
rm -rf dist-before && cp -r dist dist-before
cp /tmp/look-fpScreen-after.ts src/game/fp/fpScreen.ts
grep -c "freeze(sceneryGroup)" src/game/fp/fpScreen.ts
node tools/look/handover-frames.ts .audit/r25/px-after .audit/r25/px-states --turn 0 2>&1 | grep -v "^\s*$" | tail -12
rm -rf dist-after && cp -r dist dist-after
for f in .audit/r25/px-before/*.png; do b=$(basename $f); if cmp -s $f .audit/r25/px-after/$b; then echo "same $b"; else echo "DIFFERS $b"; fi; done
uptime

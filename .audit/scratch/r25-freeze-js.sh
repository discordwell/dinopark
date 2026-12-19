# Look round twenty-five, step 7, on w4: the page script's matrix time at sprawling's door before and after the freeze (unminified builds, sampled).
set -e
grep -c "freeze(sceneryGroup)" src/game/fp/fpScreen.ts
uptime
cp src/game/fp/fpScreen.ts /tmp/look-fpScreen-after.ts
git show 98833de0~1:src/game/fp/fpScreen.ts > src/game/fp/fpScreen.ts
pnpm exec vite build --minify false --outDir dist-js-before >/dev/null 2>&1
grep -c "freeze(sceneryGroup)" src/game/fp/fpScreen.ts || true
cp /tmp/look-fpScreen-after.ts src/game/fp/fpScreen.ts
pnpm exec vite build --minify false --outDir dist-js-after >/dev/null 2>&1
for r in 1 2 3; do for d in before after; do
  node tools/look/door-trace.ts dist-js-$d --park sprawling --seconds 3 --top 400 --profile > /tmp/look-js.txt
  m=$(grep -E "^js	(compose|updateMatrix|updateMatrixWorld|multiplyMatrices|updateWorldMatrix) " /tmp/look-js.txt | awk -F'\t' '{split($3,a," "); s+=a[1]} END {printf "%.2f", s}')
  busy=$(grep -E "^js	" /tmp/look-js.txt | grep -v "(idle)" | awk -F'\t' '{split($3,a," "); s+=a[1]} END {printf "%.1f", s}')
  echo "round $r $d: $(head -1 /tmp/look-js.txt) matrices ${m} ms a frame, script busy ${busy} ms a frame"
done; done
uptime

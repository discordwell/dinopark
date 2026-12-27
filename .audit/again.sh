#!/bin/bash
# again.sh STEPS QUERY LAST LINES   (on the worker, in the checkout) builds, opens the page in step mode and plays STEPS again
set -u
P=47990
flock ~/homejobs/build.lock sh -c '[ -f dist/index.html ] || pnpm -s exec vite build > /dev/null 2>&1'
(pnpm exec vite preview --host 127.0.0.1 --port $((P + 1)) --strictPort --bypass-lock > "$OUT/preview.log" 2>&1 &)
sleep 2
(HAND_CHANNEL=chromium node tools/proof/hand.ts "http://127.0.0.1:$((P + 1))/?$2" "$OUT/shots" $P --step > "$OUT/hand.log" 2>&1 &)
for i in $(seq 1 240); do curl -sfm 5 "localhost:$P/?op=clock" > /dev/null && break; sleep 1; done
node .audit/again.mjs "$1" $P "$OUT" "$3" "$4"
curl -sm 20 "localhost:$P/?op=close" > /dev/null
pkill -f "port $((P + 1)) " || true
ls "$OUT"

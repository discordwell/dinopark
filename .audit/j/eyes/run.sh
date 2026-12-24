#!/bin/bash
# .audit/j/eyes/run.sh PORT ARGS... : tools/look/house-rooms.ts on the built page
port=$1; shift
flock ~/homejobs/build.lock sh -c '[ -f dist/index.html ] || pnpm -s exec vite build --minify=false > $OUT/build.log 2>&1'
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port $port --strictPort > $OUT/preview.log 2>&1 & pv=$!
sleep 4
HAND_CHANNEL=chromium node tools/look/house-rooms.ts "http://127.0.0.1:$port/" $OUT/shots "$@"
kill $pv

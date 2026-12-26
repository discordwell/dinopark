#!/bin/bash
# the money of the last day on 24 zoos, in four parts side by side: .audit/measure.sh careful|rich FIRST
p=$1 f=$2
for i in 0 1 2 3; do node tools/play/goodbyes.ts "$p" 6 $((f + i * 6)) > "$OUT/$p-$i.jsonl" 2> "$OUT/$p-$i.err" & done
wait
head -c 600 "$OUT"/$p-*.err
node tools/play/goodbyes.ts --read "$OUT"/$p-*.jsonl
grep -h 'no fifth' "$OUT"/$p-*.jsonl
cat "$OUT"/$p-*.jsonl | cut -c1-420 | head -30

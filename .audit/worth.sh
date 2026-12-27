#!/bin/bash
# worth.sh NAME 'WAY WAY' SEEDS FIRST JOBS   tools/play/wise/worth.ts for each way and seed, so many at once, into $OUT/NAME.jsonl
set -u
name=$1 ways=$2 seeds=$3 first=$4 jobs=$5
export WI_ZOOS=$HOME/homejobs/wi-zoos
mkdir -p "$OUT/parts"
for w in $ways; do for i in $(seq 0 $((seeds - 1))); do echo "$w $((first + i))"; done; done |
  xargs -P "$jobs" -L 1 bash -c 'node tools/play/wise/worth.ts "$0" 1 "$1" 25 --still > "$OUT/parts/$0-$1.json" 2> "$OUT/parts/$0-$1.err" || echo "failed $0 $1"'
cat "$OUT"/parts/*.json > "$OUT/$name.jsonl"
wc -l "$OUT/$name.jsonl"

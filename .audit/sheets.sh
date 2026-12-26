#!/bin/bash
# sheets.sh OUT_DIR 'FROM-TO:SECOND:APART:NAME ...'   on a worker: contact sheets of filmed pieces (OUT_DIR/FROM-TO.mp4), sixteen pictures each from a second on, so many seconds apart; each picture bears its tick
set -u
cd "$1"
for p in $2; do
  IFS=: read -r r s a n <<< "$p"
  from=${r%-*}
  ffmpeg -y -loglevel error -ss "$s" -i "$r.mp4" -vf "fps=1/$a:round=down,scale=375:-2,drawtext=text='%{eif\\:$from+($s+n*$a)*30\\:d}':x=5:y=5:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6,tile=4x4" -frames:v 1 -q:v 4 "sheet-$n.jpg"
done
ls -la sheet-*.jpg | awk '{print $5, $9}'

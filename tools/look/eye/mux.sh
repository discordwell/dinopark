#!/bin/bash
# mux.sh <dir> <name> <out.mp4>: the film's sound by the game's own engine, put under it, small enough to keep
set -e; d=${WORK:-/tmp/work}/$1; T=$(cat $d/$2.ticks.txt); mkdir -p $d/wav
node tools/film/sound.ts $d/$2.tape.json $d/wav $T > $d/$2.sound.log 2>&1
ffmpeg -y -loglevel error -i $d/$2.mp4 -i $d/wav/$T.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf ${CRF:-27} -pix_fmt yuv420p -c:a aac -b:a 128k -shortest -movflags +faststart $3
ls -la $3 | cut -c25-

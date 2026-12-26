#!/bin/bash
# sheet.sh FILM OUT.jpg FROM SECONDS_APART [COLS ROWS]   a contact sheet 1500 wide: pictures of the film every so many seconds from FROM on
set -eu
f=$1 o=$2 from=$3 step=$4 c=${5:-4} r=${6:-4}
n=$((c * r))
ffmpeg -y -loglevel error -ss "$from" -i "$f" -vf "fps=1/$step:round=down,scale=$((1500 / c)):-2,tile=${c}x${r}" -frames:v 1 -q:v 4 "$o"
sips -g pixelWidth -g pixelHeight "$o" | tail -2 | tr '\n' ' '; echo "$n pictures"

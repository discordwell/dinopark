#!/bin/bash
# Two builds side by side on one sheet (2027-01-02): what the card of a riding trail says where plane seats are wanting, and the one at the shutters in the coat it was painted.
#   bash tools/look/twoBuilds.sh OLD NEW OUT        OLD and NEW: folders of the game, each with its own dist/; OUT: a folder for the pictures, and sheet.jpg in it
set -e
here=$(cd "$(dirname "$0")/../.." && pwd); old=$1; new=$2; out=$3; mkdir -p "$out"
for which in old new; do
  from=${!which}
  (cd "$here" && node tools/areas/trailCard.ts C701 "$out/trail-$which.jpg" --dist="$from/dist")
  # The night's tool takes the build that lies in its own folder.
  cp "$here/tools/look/cuts-frames.ts" "$from/tools/look/cuts-frames.ts"
  (cd "$from" && DRIVE_NO_BUILD=1 node tools/look/cuts-frames.ts "$out/night-$which" --park=sprawling --sits=30 --only=window)
  convert "$out/trail-$which.jpg" -crop 760x430+520+240 +repage -resize 800x "$out/a-$which.png"
  convert "$out/night-$which/47-window-29.jpg" -crop 340x160+230+60 +repage -filter point -resize 800x "$out/b-$which.png"
done
montage -label before "$out/a-old.png" -label now "$out/a-new.png" -label before "$out/b-old.png" -label now "$out/b-new.png" -tile 2x -geometry 800x+8+8 "$out/sheet.jpg"

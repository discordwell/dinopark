#!/bin/bash
# The doors to a keepers' room from ten and from thirty metres, and their sign from four, before a change and after it, on one sheet (tools/play/waysDownShots.ts).
#   ISLES=FOLDER tools/play/waysDownSheet.sh BEFORE-CHECKOUT OUT.jpg [WORK]     each checkout with its own dist/ built; the places are the later one's. WORK: a folder for the single pictures
set -e
before=$1; out=$(realpath -m "$2"); work=$(realpath -m "${3:-.audit/down}")
mkdir -p "$work/before" "$work/after"
node tools/play/waysDownShots.ts "$work/after" --isles=sensible:10,sensible:6,sensible:9 --jobs=5
(cd "$before" && node tools/play/waysDownShots.ts "$work/before" --places="$work/after/places.json" --jobs=5)
cells=()
for k in tunnel-4 tunnel-10 tunnel-30 door-4 door-10 door-30 round-10 round-30 bars-10 bars-30 station-10 station-30 feed-7 feed-30 nest-10 nest-30 nets-10 small-8 hall-0; do
  for w in before after; do [ -f "$work/$w/$k.png" ] && cells+=(-label "$k, $w" "$work/$w/$k.png"); done
done
montage -background '#111' -fill '#ddd' -pointsize 15 "${cells[@]}" -tile 4x -geometry 440x+6+6 -quality 86 "$out"
echo "$out: $((${#cells[@]} / 3)) pictures"

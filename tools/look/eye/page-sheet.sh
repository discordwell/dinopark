#!/bin/bash
# page-sheet.sh <dir before> <dir after> <out.jpg>: the pictures of pieces/u1.js and u2.js side by side, today's at the left; a ring round each place the list of the look from outside names (x,y and how wide, in the picture's pixels)
set -e; a=$1; b=$2; out=$3; t=$(mktemp -d)
rows=(
  "u14-coaster-asked|3 what is asked about is covered by the asking|A:$RING14A|B:$RING14B"
  "u01-at-its-fence|15 the animal behind its own name|A:$RING01A|B:$RING01B"
  "u13-coaster-drawn|6 the coaster's panel cut at top and foot|A:350,620,230|B:560,620,300"
  "u12-ride-card|6 a card that ends through its words|A:$RING12A|B:$RING12B"
  "u03-tray-rides|12 tiles of several sizes, NEW cut|A:190,620,190|B:190,620,190"
  "u02-zone|9, 5 the hotel's line, the lettering on the ground|A:$RING02A|B:$RING02B"
  "u07-pen-in-hand|5, 3 prices on the ground, the hand's box|A:|B:"
  "u04-buyers|19 the buyers|A:|B:"
)
n=0; list=()
for r in "${rows[@]}"; do IFS='|' read -r pic says ra rb <<< "$r"; [ -f "$a/$pic.jpg" ] && [ -f "$b/$pic.jpg" ] || { echo "no $pic"; continue; }
  for side in a b; do ring=$([ $side = a ] && echo "${ra#A:}" || echo "${rb#B:}"); dir=$([ $side = a ] && echo "$a" || echo "$b"); draw=()
    if [ -n "$ring" ]; then IFS=, read -r x y w <<< "$ring"; draw=(-fill none -stroke '#ff2a6d' -strokewidth 4 -draw "ellipse $x,$y $((w / 2)),$((w / 4)) 0,360"); fi
    convert "$dir/$pic.jpg" "${draw[@]}" -stroke none -resize 760x -background '#13272f' -fill white -font DejaVu-Sans -pointsize 15 -gravity northwest -splice 0x24 -annotate +8+4 "$([ $side = a ] && echo before || echo after): $says" "$t/$(printf %02d $n)$side.png"; list+=("$t/$(printf %02d $n)$side.png"); done; n=$((n + 1)); done
montage "${list[@]}" -tile 2x -geometry +4+4 -background white -quality 80 "$out"; rm -r "$t"; identify "$out" | cut -c1-120

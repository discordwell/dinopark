#!/bin/bash
# page-sheet.sh <dir before> <dir after> <out.jpg>: the pictures of pieces/u1.js and u2.js side by side, today's at the left; a ring round each place the list of the look from outside names (x,y and how wide, in the picture's pixels)
set -e; a=$1; b=$2; out=$3; t=$(mktemp -d)
rows=(
  "u20-coaster-asked-near|3 the question lies on the coaster it is about|A:443,491,440|B:445,301,340"
  "u21-refused|3, 5 beside the station it refuses, in the page's own type|A:|B:"
  "u01-at-its-fence|15 the name twice, and on the animal|A:560,220,330|B:638,234,170"
  "u13-coaster-drawn|6 the coaster's panel cut at top and foot|A:350,620,230|B:560,620,300"
  "u12-ride-card|6 a card that ends through its words|A:250,665,320|B:268,655,320"
  "u03-tray-rides|12 tiles of several sizes, NEW cut|A:190,620,190|B:190,620,190"
  "u02-zone|9, 5 the hotel's line, the lettering on the ground|A:455,80,480|B:448,80,280"
  "u07-pen-in-hand|5, 9 the lettering on the ground, the line half through|A:1140,590,260|B:1190,590,200"
  "u04-buyers|19 the buyers: an empty half, one picture twice|A:640,560,560|B:"
)
n=0; list=()
for r in "${rows[@]}"; do IFS='|' read -r pic says ra rb <<< "$r"; [ -f "$a/$pic.jpg" ] && [ -f "$b/$pic.jpg" ] || { echo "no $pic"; continue; }
  for side in a b; do ring=$([ $side = a ] && echo "${ra#A:}" || echo "${rb#B:}"); dir=$([ $side = a ] && echo "$a" || echo "$b"); draw=()
    if [ -n "$ring" ]; then IFS=, read -r x y w <<< "$ring"; draw=(-fill none -stroke '#ff2a6d' -strokewidth 4 -draw "ellipse $x,$y $((w / 2)),$((w / 4)) 0,360"); fi
    convert "$dir/$pic.jpg" "${draw[@]}" -stroke none -resize 760x -background '#13272f' -fill white -font DejaVu-Sans -pointsize 15 -gravity northwest -splice 0x24 -annotate +8+4 "$([ $side = a ] && echo "before: $says" || echo "after: row ${says%% [a-z]*}")" "$t/$(printf %02d $n)$side.png"; list+=("$t/$(printf %02d $n)$side.png"); done; n=$((n + 1)); done
montage "${list[@]}" -tile 2x -geometry +4+4 -background white -quality 80 "$out"; rm -r "$t"; identify "$out" | cut -c1-120

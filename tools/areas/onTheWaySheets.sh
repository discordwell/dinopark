#!/bin/bash
# The pictures of the report beside one another: tools/areas/onTheWaySheets.sh BEFORE_DIST AFTER_DIST KEPT OUT
# Each of onTheWay.ts's pictures of the two builds, asked of the same kept zoos, one sheet a question. Two pages at once: a picture of the whole zoo takes a machine without a graphics card some seconds.
before=$1; after=$2; kept=$3; out=$4; here=$(cd "$(dirname "$0")/../.." && pwd); mkdir -p "$out/before" "$out/after"
one() { SHOTS=$out/$1 timeout 600 node "$here/tools/areas/onTheWay.ts" "$3" zoos "$4" --dist="$2" --kept="$kept" --jobs=1 --list > "$out/$1/$3-$4.txt" 2>&1; }
for q in "plates 2" "rides 3" "names 1" "glass 2"; do set -- $q; one before "$before" "$1" "$2" & one after "$after" "$1" "$2" & wait; done
pair() { local name=$1; shift; local cells=(); for p in "$@"; do local f=${p%%=*} w=${p#*=}; for s in before after; do [ -f "$out/$s/$f.jpg" ] && cells+=(-label "$s: $w" "$out/$s/$f.jpg"); done; done; montage -background '#fff' -pointsize 20 "${cells[@]}" -tile 2x -geometry 800x+8+8 -quality 82 "$out/$name.jpg"; }
pair hand 'plates-ground-2=a pen in the hand' 'plates-there-2=the pointer where the plate stood' 'names-tower-1=a viewing tower in the hand'
pair rides 'build-there-3=the pointer where Build stood' 'wheel-coaster-3=the wheel over its card' 'extend-3=Extend from here' 'glass-refused-2=glass that does not get in'

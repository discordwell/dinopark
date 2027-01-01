#!/bin/bash
# high-sheets.sh shots <work dir> <dist> [<dist> ...]      every picture the sheets need, of each build: three islands at four heights, alarm, evening, hand, names
# high-sheets.sh sheets <work dir> <out dir> <before> <after> <mine> <other>      the sheets from them; builds by their folders' names (dist-today: today)
# The islands: node tools/look/high-isles.ts. The film: node tools/look/high.ts <work dir> <dist> --isles=13 --film
set -e; cd "$(dirname "$0")/../.."; does=$1; work=$2; shift 2
label() { convert "$1" -resize "$3" -gravity northwest -background '#123849' -fill '#fff5d5' -font DejaVu-Sans -pointsize 17 -splice 0x27 -annotate +8+4 "$2" "$4"; }
if [ "$does" = shots ]; then
  for d in "$@"; do
    node tools/look/high.ts "$work" "$d" --isles=3,7,13
    node tools/look/high.ts "$work" "$d" --isles=7,13 --at=whole --also=alarm,evening &
    node tools/look/high.ts "$work" "$d" --isles=13 --at=whole,high --also=hand,names,point
    wait
  done
  exit
fi
out=$1; before=$2; after=$3; mine=$4; other=$5; mkdir -p "$out"; t=$(mktemp -d); list=()
declare -A says=([whole]='the whole island' [high]='700 m' [low]='430 m' [zone]='one zone, 215 m')
for n in 3 7 13; do for b in "$before" "$after"; do for h in whole high low zone; do
  label "$work/$b-$n-$h.jpg" "$n zones, ${says[$h]}: $([ "$b" = "$before" ] && echo before || echo after)" 640x "$t/$n-$b-$h.png"; list+=("$t/$n-$b-$h.png"); done; done; done
montage "${list[@]}" -tile 4x -geometry +4+4 -background white -quality 84 "$out/before-after.jpg"; list=()
for h in whole high low; do for b in "$before:today" "$mine:the first try" "$other:the try of Astra"; do label "$work/${b%%:*}-13-$h.jpg" "${b#*:}, ${says[$h]}" 860x "$t/t-${b%%:*}-$h.png"; list+=("$t/t-${b%%:*}-$h.png"); done; done
montage "${list[@]}" -tile 3x -geometry +4+4 -background white -quality 84 "$out/three-tries.jpg"; list=()
for p in "whole-point:the name on the pointer, as it is decided" "whole-names:every name on a small plate" "high-names:every name, 700 m"; do label "$work/$after-13-${p%%:*}.jpg" "${p#*:}" 1000x "$t/n-${p%%:*}.png"; list+=("$t/n-${p%%:*}.png"); done
montage "${list[@]}" -tile 1x -geometry +4+4 -background white -quality 86 "$out/names.jpg"; list=()
for p in "7-whole-alarm:one may go at any moment" "13-whole-hand:an animal in the hand, two zones take it" "13-whole-evening:an evening he has called"; do for b in "$before" "$after"; do label "$work/$b-${p%%:*}.jpg" "${p#*:}: $([ "$b" = "$before" ] && echo before || echo after)" 860x "$t/s-$b-${p%%:*}.png"; list+=("$t/s-$b-${p%%:*}.png"); done; done
montage "${list[@]}" -tile 2x -geometry +4+4 -background white -quality 84 "$out/states.jpg"; rm -r "$t"; ls -la "$out"

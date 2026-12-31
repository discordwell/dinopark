#!/bin/bash
# Pictures, films and the count of his hands, before and after, for a report:
#   tools/look/hands-report.sh BEFORE OUT [holds] [films] [night] [count]
# BEFORE: another checkout of this repository as it was, with node_modules, dist built, and tools/look/{holds,holds-of,holds-table}.ts and ownhands/{bones,measure}.ts of this one copied into it. dist of this one is built too.
set -e
here=$(cd "$(dirname "$0")/../.." && pwd); before=$(cd "$1" && pwd); out=$2; shift 2; mkdir -p "$out"; out=$(cd "$out" && pwd); what=${*:-holds films night count}
tmp=$(mktemp -d); export DRIVE_NO_BUILD=1 FILM_GL=${FILM_GL:-swiftshader} FILM_SCALE=1
states=$(grep -o "^  [a-zA-Z0-9]*: " "$here/src/lookspage/own-hands/states.ts" | tr -d ' :' | paste -sd, -)
for w in $what; do case $w in
holds) # every hold in the night's own print, eight to a row
  for t in before after; do [ $t = before ] && d=$before || d=$here
    (cd "$d" && node tools/look/own-hands.ts "$tmp/$t" --only "$states" --columns 8 > "$tmp/$t.log" 2>&1) &
  done; wait
  for t in before after; do convert "$tmp/$t/sheet.png" -colors 255 "$out/holds-$t.png"; done ;;
films) # the revolver loaded from empty, the rifle's magazine looked at
  for t in before after; do [ $t = before ] && d=$before || d=$here
    (cd "$d" && node tools/film/loading.ts "$tmp/$t-revolver" --from empty --seconds 7.4 && node tools/film/loading.ts "$tmp/$t-rifle" --from rifle --seconds 4 --let 2.6) > "$tmp/$t-film.log" 2>&1
    for g in revolver rifle; do ffmpeg -y -loglevel error -i "$tmp/$t-$g/loading.mp4" -vf scale=960:540:flags=neighbor -c:v libx264 -crf 24 -pix_fmt yuv420p -an "$out/$g-$t.mp4"; done
  done ;;
night) # in the built game
  for t in before after; do [ $t = before ] && d=$before || d=$here
    (cd "$d" && node tools/look/hands-night.ts "$tmp/$t-night" --sheet "$tmp/$t-night.png" --columns 5 > "$tmp/$t-night.log" 2>&1) &
  done; wait
  for t in before after; do convert "$tmp/$t-night.png" -resize 50% -quality 88 "$out/night-$t.jpg"; done ;;
count) # how far off and how deep, every step of every movement
  (cd "$before" && node tools/look/holds.ts --json "$tmp/before.json" > "$out/count-before.txt" 2>&1)
  (cd "$here" && node tools/look/holds.ts --json "$tmp/after.json" > "$out/count-after.txt" 2>&1) ;;
esac; done

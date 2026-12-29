#!/bin/bash
# census.sh OUT NAME [ISLANDS ...]   tools/areas/nightGround.ts over islands 1 to 200 (or the ranges given, 1-50 51-100 ...), a part for each range, side by side, each where `far` finds room.
# Writes OUT/NAME-1.txt, OUT/NAME-2.txt and so on, and prints their last lines: how many zones and roads, and on how many each thing was found. About twenty minutes.
# ARGS=--before in front lays every leg as one begun before 2026-12-29. Count from a checkout nobody edits: where `far` finds no room it runs in the folder itself.
# Two versions: run it in a checkout of each (this file and nightGround.ts, tools/play/getsOff.ts copied into the older one), then census.sh OUT --against A B says which zones have another ground.
set -u
out=${1:?where to write}
name=${2:?name}
shift 2
if [ "$name" = --against ]; then
  # A leg's line without its first word, and from "#" on its prints.
  legs() { cat "$out/$1"-[0-9]*.txt | grep -E '^(ok |NOT) ' | cut -c5- | sort; }
  join -t '#' <(legs "$1" | sed 's/ #/#/') <(legs "$2" | sed 's/ #/#/') | awk -F '#' '
    { split($2, a, " "); split($3, b, " "); road = ($1 ~ /road from/); n[road]++
      if ($2 != $3) { other[road]++; what = ""; for (i = 1; i in a; i++) if (a[i] != b[i]) { split(a[i], k, "="); what = what " " (i == 1 ? "ground" : k[1]) }; print $1 ":" what } }
    END { printf "%d of %d zones and %d of %d roads have another print\n", other[0], n[0], other[1], n[1] }'
  exit
fi
[ $# -gt 0 ] || set -- 1-50 51-100 101-150 151-200
cd "$(dirname "$0")/../.." || exit 1
mkdir -p "$out"
rm -f "$out/$name"-[0-9]*.txt
k=0
for part in "$@"; do
  k=$((k + 1))
  far . "node tools/areas/nightGround.ts --islands=$part --players=squares,zoos,breeder,hasty --purses=1,0.8,1.3 --jobs=6 --prints ${ARGS:-}" > "$out/$name-$k.txt" 2>&1 &
done
wait
tail -qn 1 "$out/$name"-[0-9]*.txt

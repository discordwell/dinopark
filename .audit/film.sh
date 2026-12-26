#!/bin/bash
# film.sh TAKE 'FROM-TO FROM-TO ...' AT_ONCE   on a worker, under serve.ts ($URL): each piece of a take filmed by a page of its own, so many at once, into $OUT/FROM-TO.mp4
# ZOO: the address's zoo; FILM_SCALE, FILM_EVERY as tools/film/film.ts has them
set -u
take=$1 at=${3:-2}
Q="$URL?day=run&${ZOO:-seed=5&played=careful&days=12&coasters=good&lines=good&cash=200}&escape=none"
export FILM_GL=swiftshader FILM_CODEC=libx264
for r in $2; do
  while [ "$(jobs -rp | wc -l)" -ge "$at" ]; do sleep 2; done
  (d=$OUT/t-$r; mkdir -p "$d"; cp "$take/take.jsonl" "$d/"; node tools/film/film.ts shoot "$Q" "$d" "$r" - "$OUT/$r.mp4" > "$OUT/$r.log" 2>&1; echo "$r: $(tail -1 "$OUT/$r.log" | cut -c1-200)") &
done
wait
ls -la "$OUT"/*.mp4

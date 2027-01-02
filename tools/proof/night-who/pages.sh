#!/bin/bash
# The faults 1, 2, 3, 18, 19, 23 and 27 of 2027-01-02 on the running page, before and after, on one sheet.
#   ISLES=/tmp/isles tools/proof/night-who/pages.sh OLD OUT NIGHTS      OLD: a checkout from before it with node_modules; NIGHTS: the folder with the kept nights (*.json.gz)
# Both are built, each page is held by its own clock (tools/look/eye/eye.ts), and the same pieces are played on both. Some ten minutes without a graphics card.
set -e
here=$(cd "$(dirname "$0")/../../.." && pwd); old=$(cd "$1" && pwd); mkdir -p "$2"; out=$(cd "$2" && pwd); nights=$(cd "$3" && pwd); pieces=$here/tools/proof/night-who/pieces
(cd "$here" && npx vite build > "$out/build-now.log" 2>&1) & (cd "$old" && npx vite build > "$out/build-old.log" 2>&1) & wait
for d in "$here" "$old"; do mkdir -p "$d/dist/look-states"; for n in raptor-through-jeep crossing-comes-back runs-through-fence town-nobody; do gunzip -c "$nights/$n.json.gz" > "$d/dist/look-states/$n.json"; done; done
cd "$here"
node tools/proof/night-who/opened.ts dist/look-states/town-nobody.json dist/look-states/town-men.json
node tools/proof/night-who/shutRoad.ts dist/look-states; cp dist/look-states/road-before.json "$old/dist/look-states/"
node tools/proof/night-who/inHisTunnels.ts dist/look-states
mkdir -p "$old/tools/proof/night-who"; cp tools/proof/night-who/plans.ts "$old/tools/proof/night-who/"
node tools/proof/night-who/plans.ts ask "$out/plan-now.json" dist/look-states/raptor-through-jeep.json & (cd "$old" && node tools/proof/night-who/plans.ts ask "$out/plan-old.json" dist/look-states/raptor-through-jeep.json) & wait
node tools/proof/night-who/plans.ts draw "$out/plan-old.json" "$out/plan-now.json" "$out/plan.svg" && rsvg-convert "$out/plan.svg" -o "$out/plan.png"
EYE_GL=${EYE_GL:-swiftshader} EYE_DIST="$old/dist" node tools/look/eye/eye.ts "$out/old" '' 4811 > "$out/old.log" 2>&1 & EYE_GL=${EYE_GL:-swiftshader} EYE_DIST="$here/dist" node tools/look/eye/eye.ts "$out/now" '' 4812 > "$out/now.log" 2>&1 &
until grep -q ready "$out/old.log" && grep -q ready "$out/now.log"; do sleep 1; done
# The morning after goes into the browser's own store.
letters() { { printf 'await page.evaluate((v) => { localStorage.clear(); localStorage.setItem("dinopark.game", v) }, '; gunzip -c "$nights/morning-inbox.game.json.gz" | node -e 'let s = ""; process.stdin.on("data", (d) => { s += d }).on("end", () => process.stdout.write(JSON.stringify(s)))'; printf ')\n'; cat "$pieces/letters.js"; }; }
play() { curl -s --data-binary @- "localhost:$1" > "$out/$2.txt"; }
both() { (sed "s/STATE/$2/; s/WHICH/$4/" "$pieces/$1.js" | play 4811 "$1-old") & (sed "s/STATE/$3/; s/WHICH/$5/" "$pieces/$1.js" | play 4812 "$1-now") & wait $(jobs -p | tail -2); }
(letters | play 4811 letters-old) & a=$!; (letters | play 4812 letters-now) & b=$!; wait $a $b
both crossing; both corner; both town town-nobody town-men; both road '' '' before after
play 4812 tunnels < "$pieces/tunnels.js"
curl -s --data-binary '/*close*/' localhost:4811 > /dev/null || true; curl -s --data-binary '/*close*/' localhost:4812 > /dev/null || true
n=0; rows=(); for r in "1|1 under the town's lamp" "1-card|1 the card" "letters-pressed|2 the letters, half a second after his press" "3|3 where the road lay shut that leads to the town" "19|19 six seconds after it had crossed" "23|23 in the corner of its pen"; do for w in old now; do f="$out/$w/${r%%|*}.jpg"; [ -f "$f" ] || continue; t=$(printf '%s/row-%02d-%s.jpg' "$out" $n "$([ $w = old ] && echo a || echo b)"); convert "$f" -resize 620x -gravity NorthWest -pointsize 20 -fill white -undercolor '#000a' -annotate +8+6 " ${r#*|}: $([ $w = old ] && echo before || echo after) " "$t"; rows+=("$t"); done; n=$((n+1)); done
montage "${rows[@]}" -tile 2x -geometry +6+6 "$out/sheet.jpg"; rm -f "$out"/row-*.jpg
montage "$out"/now/his-{steam,speaker,phone,knock}.jpg -tile 2x -resize 620x -geometry +4+4 "$out/his-tunnels.jpg"
echo "$out/sheet.jpg, plan.png, his-tunnels.jpg"

#!/bin/bash
# test-each.sh <folder or file>...   the tests of these, some files at a time, each lot with a time of its own: one that never ends is named and holds up nothing else.
# A line for every test that fails; the last line says how many files there were. LIMIT=420: seconds a lot has; LOT=12: files in one.
export NO_COLOR=1
out=${OUT:-/tmp}/each
mkdir -p "$out"
lot=() n=0 total=0
run() {
  [ ${#lot[@]} -eq 0 ] && return
  n=$((n + 1))
  timeout "${LIMIT:-420}" npx vitest run "${lot[@]}" --reporter=json --outputFile="$out/$n.json" > "$out/$n.txt" 2>&1
  code=$?
  if [ $code -eq 124 ]; then echo "NEVER ENDED, one of: ${lot[*]}"; else node tools/failed.mjs "$out/$n.json" | grep -v " 0 failed"; fi
  lot=()
}
for f in $(find "$@" -name '*.test.ts' | sort); do
  lot+=("$f"); total=$((total + 1))
  [ ${#lot[@]} -ge "${LOT:-12}" ] && run
done
run
echo "$total files in $n lots"

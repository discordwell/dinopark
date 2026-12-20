#!/bin/bash
# mapnight.sh <1|2|3>      opens that night for stranger M on dinopark-w3 in one held browser
# mapnight.sh end <1|2|3>  takes that night out of the page, copies it here, and closes the browser
# Run from the stranger's worktree. The stranger runs it and does not read it: a night's address names the
# night it is (the map's night, R173 to R183).
set -u
hand=proofm; port=47835; out=~/coordinator/jobs/units/map-strangers; mkdir -p "$out"
q() { case "$1" in
  1) echo '?park=compact&attack=door&way=map' ;; 2) echo '?park=exposed&attack=door&way=map' ;; 3) echo '?park=sprawling&attack=door&way=map' ;;
  *) return 2 ;; esac; }
if [ "$1" = end ]; then
  n=$2
  ans=$(~/coordinator/bin/remote-hand.sh "$hand" "op=played&name=M-$n")
  echo "$ans" | grep -q "played-M-$n.json" || { echo "night $n was not saved; say so in asks/coordinator.md and change nothing"; exit 3; }
  scp -q "dinopark-w3:results/hand-$hand/played-M-$n.json" "$out/" || { echo "the copy failed; say so in asks/coordinator.md and change nothing"; exit 3; }
  ~/coordinator/bin/remote-hand.sh stop "$hand" >/dev/null
  echo "night $n saved and closed"
  exit 0
fi
n=$1
[ "$n" = 1 ] || [ -s "$out/played-M-$((n - 1)).json" ] || { echo "end night $((n - 1)) first: mapnight.sh end $((n - 1))"; exit 3; }
[ -s "$out/played-M-$n.json" ] && { echo "night $n is already played and saved"; exit 3; }
query=$(q "$n") || { echo "no such night"; exit 2; }
~/coordinator/bin/remote-hand.sh start dinopark-w3 "$hand" "$query" "$port" | tail -n 1
~/coordinator/bin/remote-hand.sh "$hand" 'op=played&name=probe' | grep -q 'played-probe.json' || { echo "this hand cannot save a night; say so in asks/coordinator.md and do not play"; exit 4; }

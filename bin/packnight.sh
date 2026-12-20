#!/bin/bash
# packnight.sh <A|B> <1|2|3>      opens that night for the stranger on dinopark-w3 in one held browser
# packnight.sh <A|B> end <1|2|3>  takes that night out of the page, copies it here, and closes the browser
# Run from the stranger's worktree. The stranger runs it and does not read it: a night's address names what the
# two strangers' nights compare (07 step 5; docs/design/round-6/pack-strangers.md has the layout).
set -u
who=$1; hand=proofp$(echo "$who" | tr AB ab); out=~/coordinator/jobs/units/pack-strangers; mkdir -p "$out"
case "$who" in A) port=47833 ;; B) port=47834 ;; *) echo "who?"; exit 2 ;; esac
q() { case "$who$1" in
  A1) echo '?park=compact&attack=door' ;; A2) echo '?park=sprawling&attack=door&fight=wound' ;; A3) echo '?park=exposed&attack=door' ;;
  B1) echo '?park=compact&attack=door&fight=wound' ;; B2) echo '?park=sprawling&attack=door' ;; B3) echo '?park=exposed&attack=door&fight=wound' ;;
  *) return 2 ;; esac; }
if [ "$2" = end ]; then
  n=$3
  ans=$(~/coordinator/bin/remote-hand.sh "$hand" "op=played&name=$who-$n")
  echo "$ans" | grep -q "played-$who-$n.json" || { echo "night $n was not saved; say so in asks/coordinator.md and change nothing"; exit 3; }
  scp -q "dinopark-w3:results/hand-$hand/played-$who-$n.json" "$out/" || { echo "the copy failed; say so in asks/coordinator.md and change nothing"; exit 3; }
  ~/coordinator/bin/remote-hand.sh stop "$hand" >/dev/null
  echo "night $n saved and closed"
  exit 0
fi
n=$2
[ "$n" = 1 ] || [ -s "$out/played-$who-$((n - 1)).json" ] || { echo "end night $((n - 1)) first: packnight.sh $who end $((n - 1))"; exit 3; }
[ -s "$out/played-$who-$n.json" ] && { echo "night $n is already played and saved"; exit 3; }
query=$(q "$n") || { echo "no such night"; exit 2; }
~/coordinator/bin/remote-hand.sh start dinopark-w3 "$hand" "$query" "$port" | tail -n 1
~/coordinator/bin/remote-hand.sh "$hand" 'op=played&name=probe' | grep -q 'played-probe.json' || { echo "this hand cannot save a night; say so in asks/coordinator.md and do not play"; exit 4; }

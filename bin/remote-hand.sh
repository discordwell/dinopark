#!/bin/bash
# remote-hand.sh: play the built page by hand in a browser that runs on a worker, where frames come at full speed.
#
#   cd <a dinopark worktree, HEAD committed>
#   remote-hand.sh start <worker> <name> '<query, such as ?park=compact&attack=1>' [port]
#       sends HEAD to the worker, builds it there in ~/play-<name>, serves dist and opens the page in one held
#       browser (tools/proof/hand.ts, 1280x800). Prints "ready" when the first shot can be taken.
#   remote-hand.sh <name> 'op=shot'            every op of tools/proof/hand.ts, as its query string:
#   remote-hand.sh <name> 'op=key&k=e'         shot click dbl move down up wheel drag key keydown keyup type wait
#   remote-hand.sh <name> 'op=turn&dx=200&dy=0'  reload goto heard turn clock text fps until
#       a shot is copied here and its local path printed: /tmp/rhand-<name>/NNN.jpg (read that file to see it).
#   remote-hand.sh <name> 'op=keydown&k=w' 'op=wait&ms=800' 'op=shot'   several ops in one call, run back to back
#   remote-hand.sh stop <name>                 closes the browser and the server on the worker.
#
# The worker's disk is erased when the worker stops: the frames you keep are the local copies.
set -u
state() { echo "/tmp/rhand-$1.env"; }

if [ "${1:-}" = start ]; then
  w=$2; name=$3; query=$4; port=${5:-47811}; web=$((port + 1000))
  commit=$(git rev-parse HEAD) || exit 2
  git push -q -f "$w:dinopark" "$commit:refs/heads/play-in-$name" || { echo "push to $w failed"; exit 2; }
  mkdir -p "/tmp/rhand-$name"
  printf 'w=%s\nport=%s\nname=%s\n' "$w" "$port" "$name" > "$(state "$name")"
[a line withheld: it names something private]
    [ -d ~/play-$name ] || git worktree add -q --detach ~/play-$name $commit
    cd ~/play-$name && git checkout -q --detach $commit
    pnpm install --offline --frozen-lockfile >/dev/null 2>&1 || pnpm install --frozen-lockfile >/dev/null 2>&1
    pnpm -s build >/dev/null 2>&1 || { echo 'build failed'; exit 3; }
    tmux kill-session -t hand-$name 2>/dev/null || true
    rm -rf ~/results/hand-$name; mkdir -p ~/results/hand-$name
[a line withheld: it names something private]
    for i in \$(seq 1 60); do curl -sf -m 5 'localhost:$port/?op=clock' >/dev/null 2>&1 && { echo ready; exit 0; }; sleep 2; done
    echo 'the hand did not answer in two minutes:'; tail -5 ~/results/hand-$name/hand.log ~/results/hand-$name/web.log; exit 4"
  exit $?
fi

# stop kills the preview by the PID listening on this hand's port, never by pattern: a tmux server started by a hand
# has the hand's command in its own command line, and a pattern kill ended every session on the worker (2026-12-19).
if [ "${1:-}" = stop ]; then
  . "$(state "$2")" || exit 2
  ssh "$w" "curl -s -m 10 'localhost:$port/?op=close' >/dev/null 2>&1; tmux kill-session -t hand-$name 2>/dev/null; for p in \$(ss -H -ltnp 'sport = :$((port + 1000))' 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do kill \$p 2>/dev/null; done; echo stopped"
  exit 0
fi

name=$1; shift
. "$(state "$name")" || { echo "no such hand: start it first"; exit 2; }
# Several ops in one call run on the worker back to back (one ssh round trip), each answer on its own line.
qs=""; for q in "$@"; do qs="$qs '$q'"; done
out=$(ssh "$w" "for q in $qs; do curl -s -m 620 \"localhost:$port/?\$q\"; echo; done") || { echo "the worker did not answer"; exit 2; }
shots=""
while IFS= read -r line; do
  [ -z "$line" ] && continue
  case "$line" in
    */results/hand-$name/*.jpg) f=$(basename "$line"); shots="$shots results/hand-$name/$f"; echo "/tmp/rhand-$name/$f" ;;
    *) printf '%s\n' "$line" ;;
  esac
done <<< "$out"
if [ -n "$shots" ]; then ( cd "/tmp/rhand-$name" && ssh "$w" "tar cf - $shots" | tar xf - --strip-components=2 ) || echo "copying the shots failed"; fi

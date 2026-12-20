#!/bin/bash
# local-gate.sh local <name> [commit]   (remote-gate.sh with a local mode; use it once the workers are gone)
# Run from inside a git worktree of dinopark. Sends <commit> (default HEAD; it must be committed) to the worker,
# runs the whole gate there (one at a time per worker), brings back the log and frames to /tmp/rgate-<name>/,
# and prints the summary. Exit 0 when every step exited 0, the batch ended every night (24 with the new core; 40 on a base before the switch) and save-check passed.
set -u
w=$1; name=$2; commit=$(git rev-parse "${3:-HEAD}") || exit 2
short=$(git rev-parse --short "$commit")
out=/tmp/rgate-$name; rm -rf $out; mkdir -p $out
if [ "$w" = local ]; then
  # After the workers are gone: the same gate here, one at a time (flock in worker-gate-run.sh), in ~/job-<name>.
  bash ~/coordinator/bin/worker-gate-run.sh "$name" "$commit"
  cp -r ~/results/$name/. $out/ || { echo "copy failed"; exit 2; }
else
git push -q -f "$w:dinopark" "$commit:refs/heads/in-$name" || { echo "push to $w failed"; exit 2; }
# by rename, never in place: a gate already running on the worker reads the old file to its end (2026-12-20)
scp -q ~/coordinator/bin/worker-gate-run.sh "$w:worker-gate-run.sh.new" && ssh "$w" "mv ~/worker-gate-run.sh.new ~/worker-gate-run.sh" || exit 2
ssh "$w" "tmux kill-session -t gate-$name 2>/dev/null; rm -f ~/results/$name/done; tmux new-session -d -s gate-$name 'bash ~/worker-gate-run.sh $name $commit'" || exit 2
n=0
until ssh "$w" "test -e ~/results/$name/done" 2>/dev/null; do
  sleep 20; n=$((n+1)); [ $n -gt 360 ] && { echo "gave up after two hours"; exit 3; }
done
scp -q -r "$w:results/$name/." $out/ || { echo "fetch failed"; exit 2; }
fi
L=$out/gate.log
echo "gate $short on $w ($(grep -m1 '^commit' $L | sed 's/^commit [0-9a-f]* //'); $(grep '^ended' $L))"
grep -E '^(== [a-z]+$|exit |== save)' $L | paste -s -d' '
echo "nights ended: $(awk '/^== batch/{p=1;next} /^== /{p=0} p' $L | grep -cE 'skilled: (escape|contain)')"
grep -E 'Tests |Duration' $L
grep -nE '×|TestTimeoutError|AssertionError' $L | head -8 | cut -c1-250
tail -1 $out/save.log
echo "log $L; frames $out/frames/"
bad=$(grep -E '^exit |== save exit' $L | grep -vc 'exit 0$')
[ "$bad" = 0 ] && [ "$(awk '/^== batch/{p=1;next} /^== /{p=0} p' $L | grep -cE 'skilled: (escape|contain)' | grep -cxE '24|40')" = 1 ] && grep -q 'all checks passed' $out/save.log

#!/bin/bash
# Runs on a worker: worker-gate-run.sh <name> <commit>
# The whole publish gate on <commit> in the worktree ~/job-<name>, one gate at a time on this machine.
# Writes ~/results/<name>/gate.log, save.log, frames/ and a last line DONE in gate.log.
set -u
name=$1; commit=$2
[a line withheld: it names something private]
R=~/results/$name; mkdir -p $R; rm -rf $R/frames; mkdir -p $R/frames
L=$R/gate.log; : > $L; rm -f $R/done
exec 9> ~/gate.lock; flock 9
cd ~/dinopark
if [ ! -d ~/job-$name ]; then git worktree add -q --detach ~/job-$name "$commit" >> $L 2>&1; fi
cd ~/job-$name || { echo "no worktree" >> $L; echo DONE >> $L; touch $R/done; exit 1; }
git checkout -q -- . >> $L 2>&1; git checkout -q --detach "$commit" >> $L 2>&1
echo "commit $(git rev-parse --short HEAD) on $(hostname) at $(date -u +%FT%TZ)" >> $L
pnpm install --offline --frozen-lockfile >/dev/null 2>&1 || pnpm install --frozen-lockfile >> $L 2>&1
gp=""; if grep -q '"check:growls"' package.json; then gstart=$(date -u +%T); rm -f $R/growls.exit; ( pnpm -s check:growls > $R/growls.log 2>&1; echo $? > $R/growls.exit ) & gp=$!; fi
run() { echo "== $1" >> $L; echo "at $(date -u +%T)" >> $L; shift; "$@" >> $L 2>&1; echo "exit $?" >> $L; }
run typecheck pnpm typecheck
run test pnpm -s test
run build pnpm -s build
run batch pnpm -s play:node batch all 1 8 4 skilled
run shapes pnpm -s proof:shapes 1
for d in docs/proof/shapes/*/; do s=$(basename $d); for f in $d/0[1-8]*.png; do [ -e "$f" ] && cp "$f" $R/frames/$s-$(basename $f); done; done
git checkout -q -- docs/proof
run firsthalf pnpm -s check:first-half
run opening pnpm -s check:opening
# The island's first screen (07 step 7; lane/island, 2026-12-19): only on commits that have the check.
grep -q '"check:island"' package.json && run island pnpm -s check:island
# The growl before every bite (gameplay, R182; 2026-12-20), only on commits that have the check. It is one thread for
# about twenty minutes, so it was started beside the other stages (below, after the install) and is collected here.
if [ -n "${gp:-}" ]; then echo "== growls" >> $L; echo "at $(date -u +%T) (started beside the others at $gstart)" >> $L; wait $gp; cat $R/growls.log >> $L; echo "exit $(cat $R/growls.exit 2>/dev/null || echo 1)" >> $L; fi
git checkout -q -- docs/proof
node tools/save-check.ts > $R/save.log 2>&1; echo "== save exit $?" >> $L
echo "ended $(date -u +%FT%TZ)" >> $L
# Addendum 34 (2026-12-20): a gate removes its own tree when it ends; the log, save.log and frames stay in ~/results.
cd ~/dinopark && git worktree remove --force ~/job-$name >/dev/null 2>&1
echo DONE >> $L; touch $R/done

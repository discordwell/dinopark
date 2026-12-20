#!/bin/bash
# on-worker.sh <worker> <name> '<command>'
# Run from inside a git worktree of dinopark, on a committed HEAD. Sends HEAD to the worker, checks it out in
# ~/play-<name> there (packages installed), and runs <command> in it with the model route loaded.
# Output comes back on stdout. Files the command writes stay on the worker: fetch them with
#   scp -r <worker>:play-<name>/<path> <local path>
# The worker's disk is erased when it stops (see ~/coordinator/WORKERS.md): fetch what you need at once.
#
# One tree, one commit at a time (2026-12-19: a second call moved a tree under a running gate, twice). A call for
# the commit the tree already holds runs beside whatever runs there. A call for another commit waits, saying so,
# until every command running in that tree has ended, and only then moves it. The lock is the remote shell's
# own (fd 9 on ~/play-<name>.lock) and is not handed to <command>, so a process <command> leaves behind does
# not hold the tree.
set -u
w=$1; name=$2; cmd=$3; commit=$(git rev-parse HEAD) || exit 2
git push -q -f "$w:dinopark" "$commit:refs/heads/play-in-$name" || { echo "push to $w failed"; exit 2; }
[a line withheld: it names something private]
if [ \"\$(git rev-parse HEAD)\" != $commit ]; then
  flock -n -x 9 || { echo \"on-worker: ~/play-$name is busy at \$(git rev-parse --short HEAD); waiting for it to end before moving it to ${commit:0:8}\" >&2; flock -x 9; }
  git checkout -q --detach $commit || exit 2
  pnpm install --offline --frozen-lockfile >/dev/null 2>&1 || pnpm install --frozen-lockfile >/dev/null 2>&1
fi
flock -s 9
[ \"\$(git rev-parse HEAD)\" = $commit ] || { echo 'on-worker: the tree was moved under this call; run it again' >&2; exit 75; }
[ -d node_modules ] || pnpm install --offline --frozen-lockfile >/dev/null 2>&1 || pnpm install --frozen-lockfile >/dev/null 2>&1
( $cmd
) 9>&-"

#!/bin/bash
# remote-codex.sh <worker> <name> <branch> <base-commit> <brief.md> <local-outdir>
# Runs one Codex (Astra) job on a worker: makes <branch> at <base-commit> there in ~/art-<name>, runs
# codex-job.sh in tmux, fetches the branch back here every two minutes (a worker's disk is erased when it
# stops), and when the job ends copies last-message.md and exit to <local-outdir> and prints the message.
# Run it from ~/dinopark as a background command; it returns when the job ends.
set -u
w=$1; name=$2; branch=$3; base=$4; brief=$5; out=$6
cd ~/dinopark || exit 2
mkdir -p "$out"; rm -f "$out/exit"
git push -q -f "$w:dinopark" "$base:refs/heads/$branch" || { echo "push to $w failed"; exit 2; }
ssh "$w" "mkdir -p ~/results/codex-$name ~/bin" || exit 2
scp -q "$brief" "$w:results/codex-$name/brief.md" && scp -q ~/coordinator/bin/codex-job.sh "$w:bin/codex-job.sh" || exit 2
[a line withheld: it names something private]
date -u +%FT%TZ > "$out/started"
n=0
while :; do
  sleep 60; n=$((n + 1))
  if [ $((n % 2)) = 0 ]; then git fetch -q "$w:dinopark" "+refs/heads/$branch:refs/heads/$branch" 2>/dev/null; fi
  ssh "$w" "[ -e ~/results/codex-$name/out/exit ]" 2>/dev/null && break
  # A job whose process is gone and that wrote no exit was killed from outside (art/mammoth, 2026-12-18T23:35Z,
  # found two and a half hours later): say so and stop waiting. Three checks in a row, so a slow start is not a death.
  if ssh "$w" "tmux has-session -t codex-$name" 2>/dev/null; then gone=0
  elif [ $? = 1 ]; then gone=$((${gone:-0} + 1)); [ "$gone" -ge 3 ] && { ssh "$w" "[ -e ~/results/codex-$name/out/exit ] || echo 137 > ~/results/codex-$name/out/exit"; echo "$name: its process is gone and it wrote no exit: killed from outside"; break; }
  fi
done
git fetch -q "$w:dinopark" "+refs/heads/$branch:refs/heads/$branch"
scp -q "$w:results/codex-$name/out/exit" "$w:results/codex-$name/out/last-message.md" "$w:results/codex-$name/out/started" "$w:results/codex-$name/out/ended" "$out/" 2>/dev/null
echo "$name exit $(cat "$out/exit")"; cut -c1-3500 "$out/last-message.md"
git log --oneline -8 "$branch" | cat
ssh "$w" "cd ~/art-$name && git status --short | head -5"

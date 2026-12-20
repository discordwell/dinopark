#!/bin/bash
# Push trunk. Fetch first; if the owner's side pushed, rebase my unpushed commits on top. Never force.
set -e
cd ~/dinopark
[ "$(git branch --show-current)" = main ] || { echo "not on main"; exit 1; }
git fetch -q origin
if ! git merge-base --is-ancestor origin/main HEAD; then git merge -q origin/main -m "Merge origin/main (the owner's side pushed)"; fi
git push -q origin main
git log --oneline -1

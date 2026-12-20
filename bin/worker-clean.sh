#!/bin/bash
# worker-clean.sh   (runs ON a worker; Addendum 34, 2026-12-20)
# Removes ~/job-*, ~/art-* and ~/play-* trees, and my own /tmp entries, that no process stands in or has open and
# that nothing has written for six hours. Prints what it removed and the disk before and after.
set -u
OPEN=$(mktemp /tmp/worker-clean-open.XXXXXX)
find /proc/[0-9]*/cwd /proc/[0-9]*/fd -maxdepth 1 -type l -printf '%l\n' 2>/dev/null | sort -u > "$OPEN"
inuse() { grep -qE "^$(printf '%s' "$1" | sed 's/[][\.*^$+?(){}|/]/\\&/g')(/|\$)" "$OPEN"; }
fresh() { [ -n "$(find "$1" -path "$1/node_modules" -prune -o -mmin -360 -print -quit 2>/dev/null)" ]; }
echo "before: $(df --output=pcent / | tail -n 1 | tr -d ' ')"
n=0
for d in ~/job-* ~/art-* ~/play-* /tmp/*; do
  [ -e "$d" ] && [ -O "$d" ] || continue
  case "$d" in *.lock|/tmp/tmux-*|/tmp/claude-*|/tmp/systemd-*|/tmp/snap*|/tmp/worker-clean-open.*) continue;; esac
  inuse "$d" && continue
  fresh "$d" && continue
  case "$d" in /tmp/*) rm -rf -- "$d";; *) git -C ~/dinopark worktree remove --force "$d" 2>/dev/null || rm -rf -- "$d";; esac
  n=$((n+1)); echo "removed $d"
done
git -C ~/dinopark worktree prune 2>/dev/null
rm -f "$OPEN"
echo "after: $(df --output=pcent / | tail -n 1 | tr -d ' '); $n removed"

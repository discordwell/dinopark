#!/bin/bash
# disk-guard.sh    (cron, every 10 minutes; Addendum 34, 2026-12-20: the disk filled on the night of the 19th)
# Writes the disk's use to ~/coordinator/disk-guard.log.
# At WARN% (80): a line in notes.md and asks/coordinator.md, at most once an hour while it stays there.
# At 85% and over: a line in ~/coordinator/disk-high.log, which STATUS.md's "Still not good" reports.
# At ACT% (90): removes
#   - worktrees directly under ~/trees that are clean (nothing modified, nothing untracked), whose head a branch
#     on origin holds (checked after a fetch that succeeded), that no process stands in or has a file open in,
#     and that nothing has been written to for six hours (so a lane at work is never taken);
#   - my own entries directly under /tmp that no process has open and nothing has written for six hours.
# It never touches a dirty tree, a head that is not on origin, the trunk, or the state tree.
# GUARD_WARN, GUARD_ACT override the thresholds for a test by hand; GUARD_DRY=1 lists and removes nothing.
set -u
WARN=${GUARD_WARN:-80}; ACT=${GUARD_ACT:-90}; DRY=${GUARD_DRY:-0}
C=$HOME/coordinator; LOG=$C/disk-guard.log
exec 8>"$C/.disk-guard.lock"; flock -n 8 || exit 0
now=$(date -u +%FT%H:%MZ)
pct() { df --output=pcent / | tail -n 1 | tr -dc 0-9; }
use=$(pct)
echo "$now / ${use}%" >> "$LOG"
[ "$use" -ge 85 ] && echo "$now / ${use}%" >> "$C/disk-high.log"
if [ "$use" -ge "$WARN" ]; then
  last=$(stat -c %Y "$C/.disk-guard.warned" 2>/dev/null || echo 0)
  if [ $(( $(date +%s) - last )) -ge 3600 ]; then
    line="- $now DISK GUARD: this machine's / is at ${use}% (warns at ${WARN}, removes at ${ACT}). /tmp $(du -sx --block-size=1G /tmp 2>/dev/null | cut -f1) GB, ~/trees $(du -sx --block-size=1G "$HOME/trees" 2>/dev/null | cut -f1) GB. Remove finished trees and old /tmp folders now."
    echo "$line" >> "$C/notes.md"; echo "$line" >> "$C/asks/coordinator.md"; touch "$C/.disk-guard.warned"
  fi
fi
[ "$use" -ge "$ACT" ] || exit 0

# every path some process stands in or has open
OPEN=$(mktemp /tmp/disk-guard-open.XXXXXX)
find /proc/[0-9]*/cwd /proc/[0-9]*/fd -maxdepth 1 -type l -printf '%l\n' 2>/dev/null | sort -u > "$OPEN"
inuse() { grep -qE "^$(printf '%s' "$1" | sed 's/[][\.*^$+?(){}|/]/\\&/g')(/|\$)" "$OPEN"; }
fresh() { [ -n "$(find "$1" -path "$1/node_modules" -prune -o -mmin -360 -print -quit 2>/dev/null)" ]; }
removed=""
cd "$HOME/dinopark" || exit 1
if git fetch -q origin 2>/dev/null; then
  git worktree list --porcelain | awk '/^worktree /{w=$2} /^HEAD /{h=$2} /^$/{print w, h}' | while read -r w h; do
    case "$w" in "$HOME"/trees/coordinator-state) continue;; "$HOME"/trees/*/*) continue;; "$HOME"/trees/*) ;; *) continue;; esac
    [ -d "$w" ] || continue
    [ -z "$(git -C "$w" status --porcelain 2>/dev/null | head -n 1)" ] || continue
    [ -n "$(git branch -r --contains "$h" 2>/dev/null | head -n 1)" ] || continue
    inuse "$w" && continue
    fresh "$w" && continue
    if [ "$DRY" = 1 ]; then echo "$now would remove tree $w (${h:0:8})" >> "$LOG"; continue; fi
    if git worktree remove "$w" 2>> "$LOG"; then echo "$now removed tree $w (${h:0:8})" >> "$LOG"; fi
  done
else
  echo "$now fetch failed: no tree removed" >> "$LOG"
fi
for d in /tmp/*; do
  [ -e "$d" ] && [ -O "$d" ] || continue
  case "$(basename "$d")" in claude-*|tmux-*|systemd-*|snap*|disk-guard-open.*|keep-index.*) continue;; esac
  inuse "$d" && continue
  fresh "$d" && continue
  if [ "$DRY" = 1 ]; then echo "$now would remove $d ($(du -sx --block-size=1M "$d" 2>/dev/null | cut -f1) MB)" >> "$LOG"; continue; fi
  mb=$(du -sx --block-size=1M "$d" 2>/dev/null | cut -f1)
  rm -rf -- "$d" && echo "$now removed $d (${mb} MB)" >> "$LOG"
done
rm -f "$OPEN"
after=$(pct)
if [ "$DRY" != 1 ]; then
  n=$(grep -c "^$now removed " "$LOG")
  line="- $now DISK GUARD acted: / was ${use}%, now ${after}%; $n things removed (clean trees whose heads origin holds, idle six hours; /tmp entries nobody had open, idle six hours). The list is in ~/coordinator/disk-guard.log."
  echo "$line" >> "$C/notes.md"; echo "$line" >> "$C/asks/coordinator.md"
fi

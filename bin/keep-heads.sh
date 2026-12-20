#!/bin/bash
# keep-heads.sh [--dirty-all]
# Nothing of value on this disk only (Addendum 34, 2026-12-20). For every worktree of ~/dinopark but the trunk and
# the state tree: a head that no branch on origin holds is pushed to keep/<tree>-<short> (never force), and a
# tree with changes not committed gets them as one commit on top of its head, made through an index of its
# own so the tree and its index are not touched, pushed to keep/<tree>-dirty-<short of that commit>.
# A tree written to within the last hour is a lane at work: its head is pushed, its changes are left to it
# (--dirty-all takes them too). A file whose text names anything private (the pattern save-state.sh
# withholds) is left out of the commit and named in the output. Prints one line per branch pushed.
set -u
ALL=0; [ "${1:-}" = --dirty-all ] && ALL=1
exec 7>~/coordinator/.keep-heads.lock; flock -w 600 7 || exit 1
cd ~/dinopark || exit 1
P=$(sed -n "s/^P='\(.*\)'$/\1/p" ~/coordinator/bin/save-state.sh)
[ -n "$P" ] || { echo "keep-heads: no private pattern read; nothing pushed"; exit 1; }
git fetch -q origin || { echo "keep-heads: fetch failed; nothing pushed"; exit 1; }
git worktree list --porcelain | awk '/^worktree /{w=$2} /^HEAD /{h=$2} /^$/{print w, h}' | while read -r w h; do
  case "$w" in "$HOME/dinopark"|"$HOME/trees/coordinator-state") continue;; esac
  [ -d "$w" ] || continue
  name=$(echo "${w#$HOME/}" | sed 's#^trees/##; s#[^A-Za-z0-9._-]#-#g')
  if [ -z "$(git branch -r --contains "$h" 2>/dev/null | head -n 1)" ]; then
    br=$(git -C "$w" symbolic-ref -q --short HEAD 2>/dev/null)
    # a tree on a named branch pushes that branch (a fast-forward only); anything else goes to keep/
    if [ -n "$br" ] && [ "$br" != main ] && git push -q origin "$h:refs/heads/$br" 2>/dev/null; then echo "pushed $br ${h:0:8}"
    else b="keep/$name-${h:0:8}"; git push -q origin "$h:refs/heads/$b" 2>&1 | grep -v '^remote:' | tail -n 1; echo "pushed $b"; fi
  fi
  [ -n "$(git -C "$w" status --porcelain 2>/dev/null | head -n 1)" ] || continue
  if [ $ALL = 0 ] && [ -n "$(find "$w" -path "$w/node_modules" -prune -o -type f -mmin -60 -print -quit 2>/dev/null)" ]; then continue; fi
  idx=$(mktemp /tmp/keep-index.XXXXXX)
  (
    cd "$w" || exit 0
    export GIT_INDEX_FILE=$idx
    git read-tree "$h" && git add -A . 2>/dev/null || exit 0
    # leave out any changed file that names something private, and anything over 20 MB
    git diff --cached --name-only -z "$h" | while IFS= read -r -d '' f; do
      [ -f "$f" ] || continue
      if [ "$(stat -c %s "$f")" -gt 20000000 ] || grep -IqE "$P" "$f" 2>/dev/null; then
        git reset -q "$h" -- "$f" 2>/dev/null || git rm -q --cached -- "$f" 2>/dev/null
        echo "left out of keep/$name-dirty: $f"
      fi
    done
    t=$(git write-tree) || exit 0
    [ "$t" = "$(git rev-parse "$h^{tree}")" ] && exit 0
    last=$(git for-each-ref --format='%(objectname)' "refs/remotes/origin/keep/$name-dirty-*" | while read -r c; do [ "$(git rev-parse "$c^{tree}")" = "$t" ] && echo "$c"; done | head -n 1)
    [ -n "$last" ] && exit 0
    c=$(git commit-tree "$t" -p "$h" -m "keep: what stood uncommitted in $name at $(date -u +%FT%H:%MZ)") || exit 0
    b="keep/$name-dirty-${c:0:8}"
    git push -q origin "$c:refs/heads/$b" 2>&1 | grep -v '^remote:' | tail -n 1; echo "pushed $b"
  )
  rm -f "$idx"
done

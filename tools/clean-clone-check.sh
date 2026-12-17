#!/usr/bin/env bash
# Usage: tools/clean-clone-check.sh [commit]
# Proves that a fresh clone builds and passes its tests with nothing but what git holds: clones this
# repository (from the local path, not the network) at HEAD or the given commit into a new temp
# folder, runs `pnpm install --frozen-lockfile`, `pnpm build` and `pnpm test` there, prints each
# step's result and removes the folder. Exits non-zero on the first step that fails.
# pnpm fetches packages through its store, so this works offline once the store holds them.
set -euo pipefail

repo="$(git -C "$(dirname "$0")/.." rev-parse --show-toplevel)"
commit="$(git -C "$repo" rev-parse "${1:-HEAD}")"
dir="$(mktemp -d "${TMPDIR:-/tmp}/dinopark-clean-clone.XXXXXX")"
trap 'rm -rf "$dir"' EXIT

echo "clean clone of $repo at $commit in $dir"
git clone --quiet --no-local --no-checkout "$repo" "$dir/repo"
git -C "$dir/repo" checkout --quiet --detach "$commit"
cd "$dir/repo"
# What a clone holds and nothing else: no ignored or untracked file may exist before the build.
if [ -n "$(git status --porcelain --ignored)" ]; then
  echo "the clone is not clean:"; git status --short --ignored; exit 1
fi

run() {
  local name="$1"; shift
  local started=$SECONDS
  if "$@" > "$dir/$name.log" 2>&1; then
    echo "ok    $name ($((SECONDS - started)) s)"
    grep -E "Test Files|Tests  |built in|Done in" "$dir/$name.log" | sed 's/^/      /' || true
  else
    echo "FAIL  $name ($((SECONDS - started)) s); its last lines:"
    tail -n 40 "$dir/$name.log"
    exit 1
  fi
}

run install pnpm install --frozen-lockfile
run build pnpm build
run test pnpm test
echo "clean clone check passed at $commit"

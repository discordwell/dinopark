#!/bin/bash
# Publish the built game to the `site` branch. dinopark.discordwell.com serves that branch and picks up
# a new publish within two minutes. The branch holds one commit: the contents of dist/ and version.txt.
# Publish only a build that plays from start to end.
set -euo pipefail
root=$(git rev-parse --show-toplevel); cd "$root"
commit=$(git rev-parse --short HEAD)
pnpm build
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp -R dist/. "$tmp"/
printf '%s %s\n' "$commit" "$(date -u +%FT%TZ)" > "$tmp/version.txt"
git -C "$tmp" init -q -b site
git -C "$tmp" add -A
git -C "$tmp" commit -q -m "site: $commit"
git -C "$tmp" push -q --force "$(git remote get-url origin)" site
echo "published $commit to the site branch"

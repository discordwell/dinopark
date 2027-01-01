#!/bin/bash
# Publish the built game to the `site` branch. dinopark.discordwell.com serves that branch and picks up
# a new publish within two minutes. The branch holds one commit: the contents of dist/ and version.txt.
# Publish only a build that plays from start to end.
#
# Whoever plays while a new version goes out still asks for files of the one he plays: each screen and each worker is fetched as it is come to, a worker at every gate of a night. So the scripts of every version of the last
# KEEPS hours lie beside the new ones (their names hold a print of what is in them, so none takes another's place). They are kept in the repository's own git folder, where this has run before.
set -euo pipefail
root=$(git rev-parse --show-toplevel); cd "$root"
commit=$(git rev-parse --short HEAD)
KEEPS=${KEEPS:-12}
was=$(cd "$(git rev-parse --git-common-dir)" && pwd)/site-was/assets
mkdir -p "$was"
pnpm build
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp -R dist/. "$tmp"/
find "$was" -type f -mmin +$((KEEPS * 60)) -delete
rsync -a --ignore-existing "$was"/ "$tmp"/assets/
find dist/assets -maxdepth 1 -type f \( -name '*.js' -o -name '*.css' \) -exec cp {} "$was"/ \;
printf '%s %s\n' "$commit" "$(date -u +%FT%TZ)" > "$tmp/version.txt"
git -C "$tmp" init -q -b site
git -C "$tmp" add -A
git -C "$tmp" commit -q -m "site: $commit"
git -C "$tmp" push -q --force "$(git remote get-url origin)" site
echo "published $commit to the site branch, with $(($(find "$tmp"/assets -maxdepth 1 -name '*.js' | wc -l) - $(find dist/assets -maxdepth 1 -name '*.js' | wc -l))) scripts of the versions before it"

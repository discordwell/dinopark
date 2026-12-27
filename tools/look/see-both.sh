#!/bin/bash
# see-both.sh COMMIT [OPTIONS OF see.ts]   on a rented machine, in a job's own checkout: the same places as COMMIT draws them and as this checkout does, into $OUT/was and $OUT/now; then tools/look/see-ways.ts --was
# lays the two side by side. COMMIT needs the hooks see.ts asks for (src/game/scene/keepFrame.ts, 7a88f2644 and later).
set -eu
was=$1; shift
here=$PWD; other=$(mktemp -d ~/homejobs/see-was.XXXXXX)
trap 'cd "$here"; git worktree remove --force "$other"' EXIT
node tools/look/see.ts "$OUT/now" "$@"
git worktree add -q --detach "$other" "$was"
cd "$other"
CI=true pnpm install --frozen-lockfile --prefer-offline > /dev/null
cp "$here"/tools/look/see*.ts tools/look/
node tools/look/see.ts "$OUT/was" "$@"
cd "$OUT" && tar cf strips.tar $(ls now/strip-*.png was/strip-*.png 2> /dev/null)
cp now/kept.json.gz now.json.gz; cp was/kept.json.gz was.json.gz
# The states themselves, for tools/look/see-fps.ts on a machine with a card of its own.
tar czf states.tgz -C "$here/dist" look-states

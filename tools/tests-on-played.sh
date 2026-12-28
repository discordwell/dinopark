#!/bin/bash
# tests-on-played.sh   the tests outside the builder's own folders that build on a zoo or an island a scripted player has played (core/running/play.ts, core/areas/play.ts, core/testing):
# whoever changes the builder's rules changes the ground these stand on. Run through test-each.sh, a few at a time.
files=$(grep -rlE "areas/play|running/play|testing/(isleWith|nursery|ownZoo|cut|night)" src tools --include='*.test.ts' | grep -vE '^src/(core/(running|areas|keep|view|frontback)|game)/')
LIMIT=${LIMIT:-1500} LOT=${LOT:-6} "$(dirname "$0")/test-each.sh" $files

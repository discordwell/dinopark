#!/bin/bash
# see-round.sh   on a rented machine, in a job's own checkout (of any commit): the night's picture wherever its last pass takes another way (src/game/horror/storm.ts, dark.ts), into $OUT/round.tar:
# the opening from its door on, the town past its gate, high on his coaster, the inside of a house. Down in a lane: tools/look/see.ts, 07-lane.
set -u
P=45123
pnpm -s exec vite build > /dev/null 2>&1 || { echo 'it does not build'; exit 1; }
export DRIVE_NO_BUILD=1
node tools/look/cuts-frames.ts "$OUT/door" --only=door,shut,turn --size=800x500
node tools/look/town-frames.ts "$OUT/town" --at=dark,0.5,14 --size=800x500
node tools/look/own-coaster.ts "$OUT/high" --only climb
(npx vite preview --host 127.0.0.1 --port $P --strictPort > "$OUT/preview.log" 2>&1 &) ; sleep 3
node tools/look/house-rooms.ts "http://127.0.0.1:$P/" "$OUT/rooms" --legs=2
pkill -f "port $P" || true
cd "$OUT" && tar cf round.tar door town high rooms

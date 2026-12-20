# Handoff: room (prototype 1, one zone's room behind the map's night)

Written by the coordinating agent from the lane's final report, 2026-12-20. The lane ran once and ended.

## Goal

Under the map's night a zone is a level: the player finds the zone the map rings, gets into a pen by its keeper's
gate, opens a hatch by its wheel, goes down to the room under the zone, and throws the lever there. This is 09's
build order step 7, built for one zone of one park behind a switch, so it can be played cold before every zone
becomes a room.

The owner's words it serves, in `docs/owner-notes.md`: "Zone control and the keeper tunnels, 2026-12-19" and "The
rooms hold, flares, the rifle, 2026-12-19" ("the underground keeper access rooms are never broken into"). The
design is `docs/design/09-zones-and-screens.md` sections 3 to 6; what the prototype leaves out is listed in
`src/contract/room.ts`.

## Branch and head

`lane/room` at `ddad32ec` (the checks ran at `679f6dd6`; the commits after it are `main`'s documents). State:
**on main and live on the test door** since 2026-12-20T08:17Z (candidate 70 passed every stage of the gate with 2,786 tests).

## What is done, and how you know

- **Where:** on the test door only: `/?park=compact&attack=door&way=map&room=1`. Without `&room=1` nothing
  changes (`tools/level-pins.test.ts` is green).
- **What a player can do:** walk from the checkpoint to compact's south-west zone, which the map rings; open a
  pen's keeper's gate with E; turn the hatch's wheel by holding E for 3 seconds (it keeps its turn when let go);
  see the lid open a hand's width, go down the ladder, walk the lit tunnel to the room (the room mends you);
  throw the lever by holding E for 3 seconds and see the room's ring crossed on the map; come back up and leave
  by the town's gate, which the lever opened. The night ends there.
- **The place** (`npx vitest run src/core/breach/room.test.ts`): three pens, one kept, one held by its pair, one
  out; each with a hatch, a keeper's gate and a tunnel to the room.
- **The held pen:** its pair walks its fence and minds nobody outside. Three ways in with no hit are tested: by
  the empty pen, by waiting, by a bullet. A player who does not wait is bitten, and every bite comes after its
  warning.
- **Hatch, wheel, room, lever** are tested in the same file and in `src/core/view/roomView.test.ts` (the E picture
  shows at a wheel until one is fully turned, and at the lever until it is thrown).
- **Played on the real page in step mode** by a scripted hand, checkpoint to lever to the town's gate: 20 frames
  with a line each in `docs/proof/room-1/`, remade by `node docs/proof/room-1/walk.ts all`. The hand steers by
  the tool's record of where it stands, so it is not a cold player and says nothing of a person's pace.
- **Whole suite** at `679f6dd6`: 341 files, 2,753 passed, 0 failed; build, save check and `check:opening` green.
- Three bugs found by playing, each with a regression test: a wheel let go at half its turn looked untouched; the
  lever's panel could be walked into; the lever's E picture was out of the frame from against the panel.

## What is half done

- **Astra's art for the rooms is merged and not drawn.** The prototype draws ten grey stand-ins. The one swap
  point is `STAND_IN` in `src/core/view/roomView.ts`. The art's room differs in layout (ladders at the room's
  edge, no long tunnels; the view up through the hatch's glass is a picture set of its own; the key picture is
  drawn on the plate), so the swap is a step, not a rename.
- **No sound.** The room's eight events are silent in `src/core/view/sounds.ts` (a marked block); the sound lane
  has their cues named (`ROOM_SOUND`).
- **Step 4 of its brief, the dart gun and its rack:** not built.
- **No cold player has played it** (R188 holds).
- Left out of 09's rules, by name: flares; the sick animal behind glass; the watched exit; hearing a wheel or a
  gate; a large animal's held pen; jeeps; pen states set while the player is below; restarting in the last room
  reached; more than one zone; any park but compact.

## The next three steps

1. Swap the stand-ins for the accepted art and wire the sound lane's cues. Until then a player cannot tell from
   below whether an animal waits at the hatch (`16-glass-from-below.jpg` is white glare) or that the lever is a
   lever (`11-lever-keycap.jpg`).
2. Make the way in findable: the room's ring is centred on the mast, and the ways in are keeper's gates 12, 56 and
   60 m from it behind pen fences, with no E picture (`03-keepers-gate.jpg` is a grey door in a grey fence). This
   is the same fault the owner's side found on the map's night (R191 (1)): a person standing in a ring must see
   the thing the ring is for.
3. A cold player in step mode (`docs/play/HOW.md`), then the darts.

## Brief, asks, and what is written nowhere else

- Brief: `lane-room1-brief.md` (on `coordinator/state`, `units/`). Report: `lane-room-1.json` there.
- Open ask to the **way** lane: the ending card after the town's gate names the helicopter
  (`20-ending.jpg`; `cardView.ts`, `endedLine`); under the map's night it must not.
- Open ask to the **sound** lane: whether knowing that an animal is at some hatch is enough to place its sound
  from below, or the room must say which hatch.
- Learned: below ground is its own walkable space, drawn 6 m under the ground with the rain off and the room's
  lamps brighter than a night lamp; a lintel closes the wall over each tunnel's mouth, or an animal above shows
  through. The way to the zone runs past two packs, and one of the guards died before the zone in the scripted
  walk. Step mode ran about eight times slower than real time on a loaded rented machine.

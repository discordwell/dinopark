# Handoff: rooms (every zone's keeper room behind the map's night)

Rewritten by the home/rooms lane, 2026-12-22. What it is, what it measured and what it would cost is in
`docs/design/round-11/rooms.md`; the rulings are R234, R235 and R236. Prototype 1, the one room of one zone (`&room=1`, lane/room,
2026-12-20), is the second half of this file: its code is untouched, and other branches build on it.

## Where to stand

- **Play it:** `/?park=compact&attack=door&way=map&rooms=1`; any of `compact`, `sprawling`, `exposed`, or
  `?islandcut=thin|rich|fenced&attack=door&way=map&rooms=1`. Without `&way=map` the switch does nothing; with it `&room=1` does
  nothing. The plain address and `&way=map` alone are as they were.
- **The one table:** `src/core/data/room.ts`. `ROOM`, `KEEPER_GATE` and `ROOM_LOOK` are the prototype's places and sizes and hold
  for every zone. Below them: `ZONES` (how pens make zones), `PEN_WAYS` (what spends the night in each), `KEEPER_EARS` (what they
  hear and see), `ALL_CLEAR`, `HATCH_WATCH`, `ROOM_MOVES`, `HATCH_PEEK`, `ZONE_NAME`.

## How it fits together

| File | What it does |
|---|---|
| `src/core/breach/zones.ts` | Lays it all once, inside `withWay(act, 'map', { rooms: true })`: the groups of pens, each zone's mast, room, hatches, gates and tunnels, what each pen holds, the fences, the packs and animals moved, one `LevelRelay` a zone |
| `src/core/breach/rooms.ts` | One tick of the hands: gate, wheel, ladder, under the lid, the all-clear; who waits at a hatch; the lost night |
| `src/core/breach/animals/holders.ts` | The pens' animals: what they hear (`stepPens`), how far they see, whether a large one minds you, where each is when nothing does (`keptPlace`). `step.ts` asks it at five marked places |
| `src/core/view/roomView.ts` | Draws one zone at a time through the prototype's own functions (`asOne`, `nightOfOne`), so a piece swapped there is swapped for both nights |
| `src/core/scripted/roomsBot.ts` | How every scripted player does a zone; `BotMind.waysIn` says which way in it goes for |
| `tools/rooms/` | `zones.ts` prints a park's zones; `nights.ts` plays whole nights by each way in and counts them; `states.ts` saves the places as states to look at; `hand.ts` is an autopilot for the page |

Three things that are not obvious:

- **A zone's all-clear is a job.** `level.relays` holds one a zone, with `zone` set and its `box` at the mast's foot, and
  `relaysOn[z]` is the all-clear signalled. So the rings, the lockdown, the gate, the big one's errands, a lost night and the
  scripted players needed nothing new. Anything that draws or reaches for a relay's box must ask `zone === undefined` first.
- **Walking pens' animals are in mode `feeding` or `home`**, as a feeding pack and a held exhibit are; `Actor.penned` says what they are
  really doing (it lies, eats, walks, listens, guards), for the view and the ear.
- **`Actor.watches`** is an animal waiting at a hatch. It ends when it senses you, or at its time.

## For whoever merges

- **home/room-art** edits `roomView.ts`, `standins.ts` and the room's sounds for `&room=1`. Here: a tunnel may turn once
  (`RoomHatch.bend`; use `tunnelLegs(h)`, never `mouth` to `at`), so it needs a corner piece where the stand-in has `corner`; a pen has a
  `bed` with a heat lamp (stand-in `bed`); the mast has a dark variant and carries the siren; the keeper's gate and its fence must be seen
  through. The all-clear sends `leverHold` with its share and `leverThrown`, as the prototype's lever does, beside its own siren
  (`clearSiren`, `clearFalls`, `allClear`). Its room events are wired to the voices sound sixteen made, in `sounds.ts`' marked block.
- **home/prowl** edits `step.ts` too. A pen's animals are stepped before anything it adds (`keptStep`, `stepKept`) and are never sent,
  called or given a round of its own: ask `holderOf` or `keptPenOf`. Its sight by the eyes should hold for `pennedSight` and
  `largeMinds` as well.
- **home/world-\*** build on `&room=1` and its three pens. The chosen world asks `level.rooms` for the zones instead of `level.room`; what
  it puts by a keeper's gate, a hatch or a bed must leave them clear (`gateAndHatch` keeps 2 m of whatever has a body before it).
- This branch has home/big-one merged into it, for its errands go from job to job.

## What is not done

See the end of `docs/design/round-11/rooms.md`.

---

# Prototype 1, one zone's room (lane/room, 2026-12-20)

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

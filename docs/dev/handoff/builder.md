# Handoff: builder (the day you build, and its joints to the night)

Written by the builder lane at the end of its last run, 2026-12-20.

## Goal

The builder is the day: the zoo the player builds round by round (the front-back screen), its bell, the move to the
island and the island's own day's end, and what the day hands the night (the park, its control room's door, the
checkpoint at its tunnel). Its job is that a player who builds well reaches the night through a day that never stops
or lies, and that what stands by day is what the night is played in.

The owner's words it serves, in `docs/owner-notes.md`: "The three challenges, 2026-12-17" (the attack lands while
the player is deep in building), "Zoo, then island, 2026-12-19", "The map, the air, and the coward's way out,
2026-12-19" (the checkpoint "just pops up" at the tunnel's exit when you place the command centre) and "The rooms
hold, flares, the rifle, 2026-12-19" (the little guard post outside, where pistol and map are taken).

## Branch and head

`lane/builder` at the head this page is committed on. State: **gate asked** in the coordinator's ready list with the
checks below; the coordinator corrects this line when it lands. Its earlier step (`e1d42a17`, the island's cut
passing to the night) is on main.

## What is done, and how you know

Checks at `ef36fa25` (main `5d24a513` merged; the only commit after it is this page's last edit), on a
worker: `pnpm typecheck`, `npx vitest run`, `pnpm build`, `node tools/save-check.ts`, `pnpm check:first-half`,
`pnpm check:island`. Results are in the coordinator's ready list, the last builder line.

- **The checkpoint by day** (R179): every control room has `station.checkpoint` at its tunnel exit, free, with no
  button and no tooltip, moved, turned and sold with its room (`src/core/frontback/checkpoint.ts`; drawn in
  `src/game/builder/fbScene.ts`). It stands where the map's night puts its desk: `npx vitest run
  src/core/frontback/checkpoint.test.ts` holds post, door and the night's level on one edge on the three test parks
  and the follower's seed 1. `gate.containment` stands open on the road out. Frames: `node
  tools/checkpoint-shots.ts shots/checkpoint` (needs a build; `DRIVE_NO_BUILD=1` reuses one).
- **`ParkState.bunkerDoor`**: the control room's own door, set by `frontback/night.ts`, for the map's night only
  (today's night still takes the lowest-index neighbour in `level/geometry.ts`, which differs on the follower's
  seed 1).
- **The island's day's end** (R185): the cut hands over to the night with no card and no line (`ISLAND_CUT.card` in
  `src/game/move/moveWords.ts` is the undo); the morning's card says what ended the day. `?island=1&nonight=1`
  opens the island with nothing after it, for the checks. `pnpm check:island --only=dayover` checks both ways.
- **The closure year** (the move): the chat keeps its newest line only (`FB_VIEW.moveChatShown`, undo 3); a
  month's takings rise by the cash; the move button rings until it is pressed.
- **Test page**: a last column, "The same nights, finding your way by the map", beside today's night links, and
  the keys row saying the map is held today and pressed under the map's night.

## What is half done

- **The tower check** passes at 15 of 20 (`node tools/tower-check.ts`). It goes to 20 of 20 in the commit that
  brings core's `TOWER.view` [5, 7] (R171); core's branch already has it.
- **The town's barrier has two places**: by day 59.5 m down the drive (`FB_VIEW.containmentOutMetres`), by night
  at the visitor centre door's outside cell. One value in the core, read by both, is not yet agreed with way.
- **The way lane has not yet read `bunkerDoor`**; it will once this branch is on main.
- **The closure year's three news cards** stay three: merging them would drop the sound lane's `move.bad` cue.
- No test is red on this branch. Under heavy load `tools/play/look.test.ts` (main's, not this lane's) can pass its
  240 s limit.

## The next three steps

1. When R171 lands, set `tools/tower-check.ts` to 20 of 20.
2. Agree one place for the town's barrier with the way lane, as one value in `src/core/data`.
3. Cut the island's night from its own stations: core's `IslandNight.stations` makes `cutAt`'s `supplyPark` unneeded
   for an island (`src/game/app/islandNightOf.ts`); then ask a cold player to play from the move to the morning.

## Brief, asks, and what is written nowhere else

- Brief: `lane-builder25-brief.md` in the coordinator's units. Step notes: `docs/design/step-10-list.md`.
- Open asks: island (the "Ours" tag over a pen's board on the landing); way (read `bunkerDoor`; the barrier's
  place; the booth's entity faces `outward + pi`); gameplay and core (the island night's 2x2 level, its way out,
  its supplied station); look (the island's control room as the night's dome; the plane drawn).
- Learned: front-back cells are site cells and `CELL_WORLD_METRES` is 24 in both day and night. An entity's facing
  turns +Z to (sin f, cos f), and a yaw looks along (-sin, -cos), so a booth facing out has facing = outward + pi.
  `openingPoint`'s u is to the right of a person walking in and v points inward. A clipped entity must go in
  `fbEntities` (the moving layer); the still scenery ignores clips. Importing island modules into `main.ts` or
  `moveWords.ts`, even for types, breaks `islandPlainAddress.test.ts`.
- Slow: `pnpm check:island` takes about 22 minutes on a quiet worker and runs out of its 40-minute timer when the
  worker's load passes about 30; the whole of vitest takes about 30 minutes there.

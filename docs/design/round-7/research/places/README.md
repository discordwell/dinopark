# The six test places as data

The three test parks (`compact`, `sprawling`, `exposed`, as the test door builds them in
`tools/test-door/parks.ts`) and the three reference islands (`thin`, `rich`, `fenced`, from
`src/core/testing/islands.ts`). Each is cut to its night the way `tools/night-lead.ts doorNight` cuts it, at
night seeds 1 to 5. `dump.ts` wrote every `.json` here. It was run once:

    cd /home/user/trees/zones && node docs/design/round-7/research/places/dump.ts

The files here come from its last run, which took 43.2 s of wall time for 30 nights with a peak of 445 MB (measured
by `/usr/bin/time -v` on that command). Two earlier runs, made while the script was being fixed, took 32.6 s and
38.3 s. `load.mjs` reads one place without importing anything from `src/`:

    node docs/design/round-7/research/places/load.mjs compact 1

A simulation can read these files directly. Every number in them was measured from the code at the worktree's head
on 2026-12-19. None of them is a guess.

`measured-nights.jsonl` holds the 36 rows of `tools/night-rounds.ts` that night.md section 4 quotes: one row per
place, night seed 1 to 3 and scripted player (`who`), with `minutes`, `shots`, `menLost`, `deaths` (nights lost),
`dry`, `racks`, `hurts`, `fights` and `ending`. Each place and player was one process:
`cd /home/user/trees/zones && node tools/night-rounds.ts --who <firstTimer|skilled> --parks <place> --seeds 1-3`.

## How distances are measured

- **Grid.** A walk is measured on the night's own nav grid, `levelNav` in `src/level/geometry.ts`. Its cells are 1 m
  across, it moves 8 ways and cannot cut corners, and it walks round everything that blocks movement: buildings, held
  fences, water, tree trunks, the station props, and the edge of the site.
- **The field.** The field comes from `fieldTo(level, goal, 1)` in `src/core/breach/way.ts`. With an off-walk cost
  of 1, each metre costs 1 over the ground's pace (`GROUND` in `src/core/data/breach.ts`): firm 1, meadow 0.7,
  forest 0.5. Meadow covers open ground and the floor of every pen.
- **What each figure is.**
  - `firmM` is the cost of the fastest way, in metres as if it were all firm ground.
  - `metres` is the length of that same way, followed down the field.
  - `walkS` is `firmM / PLAYER.walk`, where `PLAYER.walk` is 3 m/s.
  - `sprintS` is a model that no run measured. It assumes the full sprint bank: 6 s at 6 m/s (`PLAYER.sprintSeconds`,
    `PLAYER.sprint`). After that it assumes the player alternates sprinting and walking, because `stride` in
    `src/core/breach/player.ts` refills the bank only while you do not sprint. That gives 4.5 m/s on firm ground.
- **From.** Every figure starts at the **tunnel mouth**. That is `level.door`: the cell outside the command center's
  door, where the opening's 24 m tunnel comes out (`OPENING_PLAN.tunnel` in `src/core/data/opening.ts`). It is
  today's stand-in for 08's checkpoint.
- **The way out.** On a park it is the strongpoint's step, `level.strongpointStep`, the helicopter pad's door. On an
  island it is the plane, `level.plane.at`. The island's shelter door is given apart, as `wayOut.shelter`.
- **Pen gates.** A held pen's fence cannot be crossed: `crossOk` is false for every held pen. So a pen's distance is
  measured to the cell outside its gate (`gateInside(park, pen).outside`). For a pen whose animal is out, the fence is
  gone and its floor can be walked.

## Schema

Top level of `<place>.json`:

| Field | What it is |
|---|---|
| `place`, `kind` | The name, and `park` or `island` |
| `builtBy`, `daySeed`, `said` | The scripted player who built it, the day's seed, and the line the code says of it (`REFERENCE_PARKS` / `REFERENCE_ISLANDS`) |
| `nightSeeds` | The night seeds dumped (1 to 5) |
| `nights[]` | One entry per night seed, as below |

Each entry in `nights[]`:

| Field | What it is |
|---|---|
| `nightSeed` | The seed `cutAt` was given |
| `timing` | Milliseconds, measured in this run: `cutMs` covers `cutAt` (the supply, `generateBreachLevel` and `startBreach`); `generateMs` covers `generateBreachLevel` alone, run again; `fieldsMs` covers this script's own walks |
| `size` | The site in cells (30 by 20) and in metres (720 by 480); the nav grid (`cols`, `rows`, `cellM`, and `walkableM2`, its open area); `grid`, a count of each `CellKind` |
| `walks` | `walkCells` / `walkM`: the park's walk network, `park.walk`, at 24 m a cell. `serviceRoadCells`: network cells that are not walk (0 on all six). `tourCells` / `tourM`: the generator's own tour (`level.tour.cells`). `estimateMinutes`: the generator's estimate. `routeAllJobs` and `routeKJobs`: the fastest walk from the tunnel mouth through the board's jobs in tour order to the way out, first through all M, then through the first K = M - 2 |
| `tunnelMouth` | Its cell, column, row and world `x`, `z` |
| `wayOut` | `kind`, its place, and its distance from the tunnel mouth. On an island it also gives `sockets` (the parts needed, K) and `shelter` with `shelterFromTunnelMouth` |
| `start` | Rounds in hand and `armed`, at the opening's first tick |
| `headline`, `bigOne` | The headline pen, its species and whether it is an alpha; the big one (05 rule 8) with its start place and phase, or `null` |
| `pens[]` | Every pen. See the next table |
| `grounds[]` | Each open ground (06 rule 2): `head`, `hunter`, `species`, `out`, its area, the packs it let out, and its `front` and `back` gates with distances to the front gate |
| `stations[]` | Each station: cell, `dark`, `supplied` (a refuge the night added), `rounds` (its rack; 0 is none), `woundRounds` (under the second fight), `poweredBy`, `waiting` (men there), and distances |
| `closedCenters` | Command centers built and closed (dark refuges) |
| `jobs` | `onTheBoard` (M), `needed` (K), and `relays[]`, each with its order on the tour, kind (`lead`, `exhibit` or `moment`), pen, place and distances |
| `packs[]` | Each pack as the level places it: species, `count`, behaviour, strength, `truce`, `den`, cause (`fence`, `stun`, `ground`, `feeding` or `scatter`, with its pen or ground), `plane` (one of the pairs round the plane), its `start`, and its distance from the tunnel mouth |
| `awake` | Animals awake at the start, by kind: `heads` counts the actors not held in a pen; `packs` counts the packs |
| `largeAwake[]` | Every non-fodder animal out: pen, species, role, `patrolStops` (a leader's beat), and start |
| `held[]` | The animals their pens hold |
| `tunnels[]` | The keeper tunnels (lab door to hatch). None on any of the six |
| `island` | Islands only. `month`; the grid (8 by 6); `landing`, `town` and `block` (the 2 by 2 zones the night uses); `blockZones[]` and `oursOutsideBlock[]`; and `placed`, `left`, `leader` and `leaderPen` (from `islandNight`) |

Each entry in `pens[]`:

| Field | What it is |
|---|---|
| `id`, `species`, `role`, `fence` | The pen, its animal, the animal's night role (`SPECIES[...].breach.role`) and its fence tier |
| `state` | The level's own state: `held`, `loose`, `headline` or `none` |
| `night` | `in` (held), `out` (its animal ranges) or `dead` (an island den: its animal lies dead and a pair feeds over it) |
| `headsAwake`, `headsHeld` | Heads at the start: loose actors from it, plus the packs it let out (a headline's packs carry the cause `headline` and count here), plus the big one if the pen is the big one's |
| `headsOnIsland`, `zone` | Islands only: the heads its island pen holds by day, and the zone it is in |
| `packsFromIt` | The ids of the packs it let out |
| `bigOne`, `headline` | Whether the pen is the big one's or the headline's |
| `cells`, `areaM2`, `sideM` | Its size, in cells and in metres |
| `gate` | Its `inside` and `outside` cells, and `shut` (true when the pen is held) |
| `keeperTunnel` | A tunnel from the lab, or `null` |
| `territoryCells` | Walkable cells within 5 cells of a loose large animal's pen (`LARGE.territoryCells`) |
| `patrol` | A leader's beat: `stops`, or `null` |
| `fromTunnelMouth`, `toWayOut`, `straightFromTunnelMouthM` | Distances measured to the cell outside its gate |

## The six at night seed 1

All measured, from the json above. `load.mjs` prints the same for any one place.

| Place | Pens in / out / dead | Raptors awake (packs) | Dilophosaurs (packs) | Others awake | The big one | Stations, racks (rounds) | Jobs M / K | Way out from the mouth | Through K jobs to the way out | Pen gates from the mouth |
|---|---|---|---|---|---|---|---|---|---|---|
| compact (park) | 0 / 9 / 0 | 30 (15) | 4 (2) | gallimimus, stegosaurus, diplodocus, triceratops 1 each | tyrannosaurus | 10, 4 racks (3+2+3+3) | 5 / 3 | pad 198 m, 70 s | 1330 m, 477 s | 223 to 486 m |
| sprawling (park) | 3 / 9 / 0 | 26 (13) | 2 (1) | gallimimus 2, triceratops 2, diplodocus 1, stegosaurus 1 | none (raptor alpha) | 12, 4 racks (4+3+3+3) | 7 / 5 | pad 249 m, 90 s | 1419 m, 515 s | 117 to 478 m |
| exposed (park) | 0 / 13 / 0 | 32 (16) | 4 (2) | gallimimus 2, stegosaurus 2, triceratops 2, diplodocus 1 | none (raptor alpha) | 11, 4 racks (4+3+3+3) | 5 / 3 | pad 210 m, 70 s | 1372 m, 492 s | 106 to 565 m |
| thin (island) | 0 / 5 / 1 | 7 (4) | 2 (1) | stegosaurus 1 | triceratops | 6, 4 racks (2+2+2+3) | 9 / 7 | plane 74 m, 28 s | 1718 m, 613 s | 96 to 568 m |
| rich (island) | 0 / 7 / 0 | 13 (7) | 4 (2) | diplodocus, gallimimus, stegosaurus 1 each | triceratops | 7, 4 racks (3+2+3+3) | 9 / 7 | plane 74 m, 25 s | 1537 m, 532 s | 92 to 589 m |
| fenced (island) | 5 / 2 / 0 | 13 (7) | 2 (1) | none | none (raptor alpha) | 8, 4 racks (4+4+4+4) | 8 / 6 | plane 74 m, 28 s | 1716 m, 621 s | 120 to 352 m |

Over night seeds 1 to 5 the levels barely move. M stays the same on every place except sprawling, which runs 6 to 7.
The walk through K jobs varies by 60 m at most (compact 1330, sprawling 1419 to 1444, exposed 1372 to 1412, thin
1718, rich 1537, fenced 1716 to 1776). Which pens hold varies more: on compact, the diplodocus holds on seeds 2 to 5,
and the dilophosaurus also holds on seed 4.

Pens are 72, 96 or 120 m square: a side of 3, 4 or 5 cells by species. The park's walk network (`walkM`) is 6888,
8184 and 8856 m on the three parks, and 5688, 6504 and 6888 m on the islands. That is cells times 24, so it counts
every walk cell, side branches included.

## What the data cannot say

- **No real player.** These are the levels before anyone plays them. An animal's `start` is where it stands on the
  first tick. Where it goes afterwards depends on the player.
- **One route among many.** `routeKJobs` takes the first K jobs in the tour's order. A player may choose any K of the
  M, and the arrow (`src/core/breach/lead.ts`) chooses its own way.
- **Not the map night.** The map night (R173, `way=map`) is not built on this branch. Nothing here knows a checkpoint,
  a hatch's wheel, a room, darts, jeeps or mounts, because none of them exists in the code.
- **Islands are cut to 2 by 2 zones.** An island's night uses only that block (`nightBlock` in
  `src/core/island/night.ts`). The zones of the player's that lie outside it are listed in `oursOutsideBlock` with
  their contents, but they have no cells, distances or animals. The animals the night leaves out are in
  `island.left`.
- **Times.** `sprintS` is a model that no run measured. All seconds are on a clear way, with no fights, no hurt pace, no
  standing still and no getting lost. The cold players lost 20 to 85 percent of their nights getting lost
  (night.md, section 6).
- **No sight lines.** The data holds no line of sight, no lamp light and no cover. Those are in the colliders and the
  relays' lamps, which `levelColliders(level)` and `litAt` give at run time.
- **The parks' dayside numbers.** Money, ratings and the guests are left out. Islands keep each zone's rating
  (`ratingOf`), because 07 section 10 holds a pen when its zone is rated 7 or more.

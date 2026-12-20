# Handoff: core (the rules)

**Goal.** The rules of the zoo's rounds and the island's day, in `src/core` with every number in `src/core/data`, and
the scripted players and tools that measure them, so that every other lane draws and plays from one tested model. It
serves the owner's notes "Zoo, then island", "Corrections to 06, and the animals' minds", "Zone control and the keeper
tunnels" and "How agents play, the map key, running costs".

**Branch and head.** `lane/core`, its last commit is this page (main merged at 85a14158, in e50b7c38). Neither on main nor gated. Not on main: rounds eighteen, nineteen and twenty of the rules wait
for one gate. Only the two costs tables (`docs/design/round-8/costs.md`, `costs-2.md`) are on main.

## Done, and how you know

| What | Where | Proof |
|---|---|---|
| R187 running costs behind `ISLAND_COSTS.on` (false): the lease, budgets by kind per zone (full, half, shut), food, the investors' bridge and the forced sale | `src/core/island/costs.ts`, `src/core/data/island.ts` | `npx vitest run src/core/island/costs.test.ts` (12 tests) |
| The lease by the year held (ADDENDUM 33), behind `ISLAND_COSTS.leaseRises` | `ISLAND_LEASE` in `src/core/data/island.ts` | same file, "raise the lease with the years held" |
| The second costs table and the lane's recommendation, set in the rules | `docs/design/round-8/costs-2.md` | `node tools/island-costs.ts --seeds 1-20 --cutTo 3` prints its last section |
| A player below zero can cut a budget (a real bug: free acts were refused for cash) | `src/core/island/acts.ts` | costs.test.ts, "let a player below zero cut a budget" |
| The three test islands (thin, rich, fenced) frozen as data | `src/core/data/islands/*.ts`, written by `node tools/reference-islands-save.ts` (`--check` says if today's rules still build them) | `src/core/testing/islands.test.ts` holds each island's hash |
| The island's own stations stand on its night where its day draws them; one supplied, manned, in the landing's zone when the block built none | `islandNight` in `src/core/island/night.ts` | `src/core/island/night.test.ts`; level pins in `tools/level-pins.test.ts` |
| A cut station's manning (manned, half, shut) reaches the cut | `cutReading(island).stations`, `src/core/island/cut.ts` | costs.test.ts, "carry each station's manning" |
| A month's statement lead as data (largest cost, the resort that lost most, above or below the last month) | `IslandView.statement`, `src/core/island/view.ts` | costs.test.ts, "give the view the statement's lead" |
| The bill reader, a scripted player that keeps a reserve, sets the keep and steps down losing resorts | `src/core/island/reader.ts`, `READER` in `src/core/data/islandPlayers.ts` | `node tools/island-costs.ts --seeds 1-20 --players reader --cutTo 3` |

## Half done or red

The whole suite at e50b7c38 (main 85a14158 merged; this page adds no code): 350 files, 2817 tests passed, 13 failed,
7 skipped (`npx vitest run --maxWorkers=6`). `pnpm build`, `node tools/save-check.ts` and `pnpm check:island` pass.
Each failure is another lane's test meeting this branch's unpublished rounds, and each passes on main. All but one meet
the test parks saved again for R171's tower reach (`TOWER.view` [5, 7], round eighteen); one meets this round's island
stations:

- `src/core/breach/room.test.ts` (7) and `src/core/view/roomView.test.ts` (2), the room lane's: the room's zone on
  compact finds other pens in the south-west quarter of the re-saved park.

- `src/core/testing/vagueNeverWrong.built2.test.ts` (the way lane's): "careful 14: job at 605,332 reached only round
  the back"; the tower reach changes the careful player's zoo on seed 14, and the cut's mend does not open that job.
- `tools/play/look.test.ts` (his side's tool): station 211 on this branch's exposed park is not seen from 50 m along
  its jeep's side; something else stands on that line in the re-saved layout.
- `tools/night-growls.test.ts` (the gameplay lane's): sprawling at seed 1, the first-timer meets no bite.
- `src/core/frontback/band.test.ts` (the gameplay lane's R172 floor): the thin island's walk is 1176 m against the
  1200 m floor. With its stations at the zone's anchor it walked 1656 m; the band picks the tour that misses its window
  least, here one cell short.
- `pnpm check:first-half` fails on the move screen's framing (pen 6's sign under the caption): the builder's to mend.

Each is asked of its lane. A green head without them means undoing R171's tower reach (`TOWER.view` [3, 5], then
`node tools/reference-parks-save.ts`) and step 3's station spots (`islandNight`'s spot back to the anchor, then the
three island pins), which is the owner's call, not this lane's.

## The next three steps

1. Land this branch on main once the red checks above are mended: merge main, run the whole suite,
   `pnpm build`, `node tools/save-check.ts`, `pnpm check:island` and `pnpm check:first-half`.
2. His side chooses from `costs-2.md`. Then `ISLAND_COSTS.on` can be turned on with the island lane, which draws the
   cards and the statement (`IslandView.statement` is ready; a resort's card is in each month's `report.costs.resorts`).
3. Before a player can trim security on a screen, give the view what the click does to the zone: for each security
   budget of each zone, the rating at full, half and shut now, and next month with the pack as it will stand
   (`IslandView` zone field, for example `budgets[kind].ratingAt` and `ratingNextMonth`). The follower's losing trim is
   a fence round loose meat-eaters: 5 to 3 at the click, 2 the month after, when the pack passes 12 heads
   (`node tools/island-costs.ts --seeds 1-20 --players follower --cutTo 3 --perSeed`).

## Brief, asks, and what is written nowhere else

- Last brief: core round twenty (the second costs table, the frozen islands, the island's stations at night, a cut
  station's manning, the statement's lead). Open asks: the way lane (careful 14, above); the gameplay lane (what a shut
  post does at night: nothing yet); the island lane (the statement and the cards on its screen).
- `tools/island-costs.ts` plays the seven scripted players and the bill reader over seeds. Its flags try numbers
  without editing the table: `--set name=value`, `--security k`, `--lease flat|rising`, `--leaseYears`, `--bill`,
  `--comfort`, `--cutTo`, `--reserve`, `--players`, `--perSeed`. Twenty seeds of one player take about a minute.
- What its lines mean: "of 19" is the seeds that reached a month with every zone at 5; "five more than demand" builds
  only while cash allows, so a poor player builds fewer than five; a resort's card is credited with the island's room
  takings shared by bed, so a growing island fills its newest resorts and their cards earn.
- The reference islands are saved; if a rule changes what the island day builds, run
  `node tools/reference-islands-save.ts`, then the hash test and the level pins say what moved.
- The whole suite takes about 30 minutes on a loaded worker; run it with `--maxWorkers=3`.

# Handoff: core (the rules)

**Goal.** The rules of the zoo's rounds and the island's day, in `src/core` with every number in `src/core/data`, and
the scripted players and tools that measure them, so that every other lane draws and plays from one tested model. It
serves the owner's notes "Zoo, then island", "Corrections to 06, and the animals' minds", "Zone control and the keeper
tunnels" and "How agents play, the map key, running costs".

**Branch and head.** `lane/core`, its last commit is this page (main merged at a6900bcb). Neither on main nor gated. Not on main: rounds eighteen, nineteen and twenty of the rules wait
for one gate. Only the two costs tables (`docs/design/round-8/costs.md`, `costs-2.md`) are on main.

## Done, and how you know

| What | Where | Proof |
|---|---|---|
| R187 running costs behind `ISLAND_COSTS.on` (false): the lease, budgets by kind per zone (full, half, shut), food, the investors' bridge and the forced sale | `src/core/island/costs.ts`, `src/core/data/island.ts` | `npx vitest run src/core/island/costs.test.ts` (13 tests) |
| The lease by the year held (ADDENDUM 33), behind `ISLAND_COSTS.leaseRises` | `ISLAND_LEASE` in `src/core/data/island.ts` | same file, "raise the lease with the years held" |
| The second costs table and the lane's recommendation, set in the rules | `docs/design/round-8/costs-2.md` | `node tools/island-costs.ts --seeds 1-20 --cutTo 3` prints its last section |
| A player below zero can cut a budget (a real bug: free acts were refused for cash) | `src/core/island/acts.ts` | costs.test.ts, "let a player below zero cut a budget" |
| The three test islands (thin, rich, fenced) frozen as data | `src/core/data/islands/*.ts`, written by `node tools/reference-islands-save.ts` (`--check` says if today's rules still build them) | `src/core/testing/islands.test.ts` holds each island's hash |
| The island's own stations stand on its night where its day draws them; one supplied, manned, in the landing's zone when the block built none | `islandNight` in `src/core/island/night.ts` | `src/core/island/night.test.ts`; level pins in `tools/level-pins.test.ts` |
| A cut station's manning (manned, half, shut) reaches the cut | `cutReading(island).stations`, `src/core/island/cut.ts` | costs.test.ts, "carry each station's manning" |
| A month's statement lead as data (largest cost, the resort that lost most, above or below the last month) | `IslandView.statement`, `src/core/island/view.ts` | costs.test.ts, "give the view the statement's lead" |
| The bill reader, a scripted player that keeps a reserve, sets the keep and steps down losing resorts | `src/core/island/reader.ts`, `READER` in `src/core/data/islandPlayers.ts` | `node tools/island-costs.ts --seeds 1-20 --players reader --cutTo 3` |

## Half done or red

The whole suite at e5b030da (main merged; this page adds no code): 334 files, 2711 tests passed, 2 failed, 7 skipped
(`npx vitest run --maxWorkers=3`). Both failures are main's newer tests meeting this branch's re-saved test parks
(R171's tower reach, `TOWER.view` [5, 7], saved again in round eighteen), and both pass on main:

- `pnpm check:first-half` fails on the move screen's framing (pen 6's sign under the caption). It is the builder's
  to mend and is not touched here.
- `src/core/testing/vagueNeverWrong.built2.test.ts` (the way lane's) fails on this branch and passes on main: "careful
  14: job at 605,332 reached only round the back". This branch carries R171's tower reach (`TOWER.view` [5, 7]), which
  changes the careful player's zoo on seed 14; the cut's mend does not open that job. Asked of the way lane.
- `tools/play/look.test.ts`, "sees a station over the jeep parked beside it": on this branch's exposed park, station
  211 is not seen from 50 m along its jeep's side. Something else stands on that line in the re-saved layout; whether
  the test's 50 m assumes main's layout or the sight rule misses is not settled. The tool is his side's.

## The next three steps

1. Land this branch on main once the two red checks above are mended: merge main, run the whole suite,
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

# Dinopark architecture

The rules are `docs/design/01-mechanics.md` (on branch `lane/design`; rule numbers below are its
section 2, r1 to r94) and the rulings R1 to R16 in `docs/design/drafts/judges/rulings.md`. This
document says where each rule lives in code, what the data looks like and why, and who builds
what. The types in `src/contract` are the contract; everything else is built against them.

## 1. The shape in one paragraph

The game is a pure state machine. `GameState` is a union of six acts (seed, demo day, build,
operations, IPO, breach, ending). `advanceGame(state, input)` in `src/core/game.ts` is the only way
to change it, and returns `{ ok, state, events }` or a refusal. The builder acts take discrete
commands; operations and the breach take one input per 30 Hz tick. Nothing in `src/core` or
`src/level` reads a clock, the DOM, three.js or `Math.random` (`src/purity.test.ts` enforces it).
Screens draw view models, which are pure functions of the state (`src/core/view`), and turn the
player's keys and clicks into the same inputs a script sends. So a whole run plays in Node
(`pnpm play:node`) and in a browser driven by `window.__dino` (`pnpm play:headless`), with the same
result.

## 2. Data shapes and why

| Shape | File | Why this shape |
|---|---|---|
| Branded ids (`PenId`, `ViewId`, `MemberId`, `SiteCell`, `Seed`, `Tick`, ...) | `src/contract/ids.ts`, makers in `src/core/ids.ts` | Numbers at runtime, so state is plain JSON; distinct at compile time, so a pen id never goes where a view id belongs. `SiteCell` is `y * 30 + x`. `MemberId` is the roster index (r3). |
| `ParkState` | `src/contract/park.ts` | Decisions only: what was placed where, the walk as an ordered cell list, the stop order, money raised and spent, what operations and the IPO recorded. Every derived fact (hungry, habitat, gate, defect found, service roads, coverage) is a pure function in `src/core/park/facts.ts`, so it can never disagree with the park. |
| `RiskRecord` | `src/contract/park.ts` | Risky acts in the order taken (r45), kept apart from the park because the breach reads them by index (r64) and the ratings read them for sweet spots (r42). `ratePark(park, risk)`. |
| `OpenPark`, `PublicPark` | `src/contract/park.ts` | A park that has every building (operations needs it), and one that has been through operations and the IPO (the generator needs it). The types make "generate a level for a park that never opened" impossible. |
| Data tables | `src/core/data/*.ts`, gathered by `rules.ts` | Every number in a table, none in logic, one file per topic so two units never edit one file. Each entry names its rule. Species and parts carry both meanings (builder and breach) side by side (`SpeciesSpec.builder` / `.breach`). |
| `Ratings`, `Factor` | `src/contract/ratings.ts` | Every number comes with the factors that made it, each naming its rule, so the builder's panel shows the breakdown line by line and a test can check the product. Never stored. |
| `OperationsState` | `src/contract/operations.ts` | The console's day, alarms and schedule. Breaches are rolled at the start of a day into a schedule, so a tick only reads it. |
| `BreachLevel` | `src/contract/level.ts` | The contract between the halves. A cell layer the rules speak in (grid, relays, packs, tour, detail) and a world layer in metres (colliders, nav spec, safe zones). The generator resolves every random draw into it (ties, the cull, strike distances, member-death rolls), so the runtime draws nothing. `LevelDraws` lets a test inject draws (section 9). |
| `BreachState` | `src/contract/breach.ts` | One snapshot plus the save (a whole snapshot, r83, r86), the hits with causes (r87, R14) and the hold in progress. Large animals' rounds are `-1`, not `Infinity`, to stay JSON. |
| `AnimalTickInput` / `AnimalTickResult` | `src/contract/breach.ts` | The seam between the two breach units: the animals read the player and return the hits that would land; breach-core decides who takes them. |
| View models | `src/contract/view.ts` | What a screen draws: entities by asset name with position, facing, clip and clip time; HUD; panels; sounds. A screen never reads `GameState`. |
| `ScreenUi` | `src/contract/view.ts` | The screens' own state (builder tool and pointer, rebuild toggle). Held by the shell, never in `GameState`, so a replay is the game inputs alone. |
| Asset names | `src/contract/asset-names.ts` | The one list of names with size, pivot, clips and what each is for. `getAsset` and `AssetDef.name` take only `AssetName`; the registry draws a labelled box of the listed size until an asset is registered. |

Randomness: never a stream in state. Every draw is `createRng(seed).fork(label)` with a stable
label (`defect:<pen>`, `day:<n>`, ...). The level holds the breach's draws.

Time: 30 ticks a second (`TICK_HZ` in `src/core/data/scale.ts`). The mechanics doc says 20 in
sections 5 and 10; the contract keeps 30 to match the existing loop (`src/game/tech/loop.ts`). Rules
speak in seconds, so the tick rate is one constant.

## 3. Module map

```
src/contract/        types only (plus the asset list): the shared language
src/core/data/       the rule tables, one file per topic; rules.ts gathers them
src/core/ids.ts      id makers, cell <-> (x, y) <-> world
src/core/rng.ts      seeded, forkable Rng
src/core/geom/       2D ground plane: shapes, collider sets, moveCircle, raycast, nav grid, findPath
src/core/park/       the builder's rules: footprints, facts, commands, regulation, pen walks, terrain
src/core/ratings/    moments, ratings, demo day, gates, drill, IPO valuation
src/core/ops/        breach chance, schedule, team route, guests hurt, standing orders
src/core/acts/       one file per act: start, advance, legal inputs
src/core/breach/     the breach runtime: start, player, hits, ending; animals/ for actors and the headline
src/core/game.ts     newGame, advanceGame (routes by act), legalInputs
src/core/view/       view models (pure); screen.ts picks the screen
src/core/scripted/   personas, bots, the paper playtest runner, runToEnd
src/level/           generateBreachLevel and the level's world geometry and indexes
src/game/            the browser: shell, screens, renderer, sound (three.js and DOM live here only)
src/gfx/             stage, lighting presets, camera rigs
src/assets/          the art kit and the registry (the asset stream's, outside these units)
src/testing/         fixtures (the document's parks, a hand-built level) and the pending-test helper
tools/               play-node, play-headless, drive, shots, tech-check
```

## 4. The act state machine

```
             presentDemo                 continue (passed)            openPark
  seed  ───────────────▶  demoDay  ─────────────────────▶ build ─────────────▶ operations
   ▲                         │                          (seriesA)                 │ days 1..6
   └──── continue (failed) ──┘                              ▲                     │ ringBell
                                                            │ bridge (first miss) ▼
                                                            └──────────────────  ipo
                                                       days 7..9 after a bridge    │ continue
                                                                                   ▼ (public or sold)
                                                          ending  ◀── ended ──  breach
```

- One advance per act: `advanceSeed`, `advanceDemoDay`, `advanceBuild`, `advanceOperations`,
  `advanceIpo`, `advanceBreach`; `advanceGame` routes and refuses input for the wrong act.
- A pen walk (`PenWalk`) is a first-person interlude inside an act, not an act: the demo walk in
  the seed act (r5), an inspection in the build act (r42), the test ride in operations (r43). While
  one runs the act takes `{ kind: 'walk', input }` and refuses commands.
- Between operations days the console offers the rebuild (r56) through the builder screen
  (`ScreenUi.rebuilding`); its commands go through `checkCommand` with round `betweenDays`.
- `legalInputs(state)` gives at least one accepted input in every act until the ending; the
  property tests and the scripted player rely on it.

## 5. Rules to code

| Rules | What | Code | Data |
|---|---|---|---|
| r1 | Acts in order | `core/game.ts`, `core/acts/*` | |
| r2 | Site, terrain | `core/park/site.ts` `generateTerrain` | `scale.ts` |
| r3 | Roster | `core/park/newPark.ts` | `risk.ts` `ROSTER` |
| r4, r39 | Seed placements, bunker | `core/park/commands.ts` (round `seed`) | `economy.ts`, `parts.ts` |
| r5, r6 | Demo walk; nothing hurts in the first half | `core/park/penWalk.ts`, `core/acts/seed.ts` | `risk.ts` `DEMO_WALK_WARNING`, `PEN_WALK` |
| r7, r8 | Demo day, cash counts | `core/ratings/funding.ts` `demoDay`, `core/acts/demoDay.ts`, `park/footprint.ts` `cashOf` | `economy.ts` `MONEY` |
| r9 to r13 | Pens, prices, errands, tiers, gates | `park/commands.ts`, `park/facts.ts` `gateOf` | `species.ts`, `parts.ts` |
| r14 to r17 | Habitat, hungry, tunnels, defects | `park/facts.ts` `penFacts`, `defectRoll` | `economy.ts` `PEN_FACTS`, `risk.ts` `DEFECTS` |
| r18, r19 | The walk, its costs | `park/facts.ts` `walkCheck`, `park/commands.ts` | `parts.ts` |
| r20 to r30 | Moments, thrill, fear, appeal | `ratings/moments.ts`, `ratings/rate.ts` | `economy.ts` `PROXIMITY`, `SIGHT`, `BONUS`, `FEAR` |
| r31 to r35 | Guests, ticket, costs, headline, valuation | `ratings/rate.ts` | `economy.ts` `GUESTS`, `MONEY` |
| r36 to r38, R10 | Regulation, stations, service roads | `park/regulation.ts`, `park/facts.ts` `serviceRoads`, `networkDistances` | `regulation.ts` (owner's sentence, dated) |
| r40, r41 | Bolt hole, strongpoint | `ratings/funding.ts` `isBoltHole`, `park/commands.ts` | `regulation.ts` `PLACEMENT` |
| r42 to r45, R2 | Risky acts and warnings | `park/penWalk.ts`, `park/commands.ts` (errand), `acts/operations.ts` (test ride) | `risk.ts` |
| r46 to r48 | Days, breach chance, the minimum two | `ops/schedule.ts` `rollDay`, `ops/chance.ts` `breachPoints` | `operations.ts` |
| r49, r50, r55, R9 | Dispatch, guests hurt, injuries, standing orders | `ops/response.ts`, `ops/orders.ts`, `acts/operations.ts` | `operations.ts` `HURT`, `STUN` |
| r51 to r54, r56 | Incidents, kills, stuns, rebuild | `acts/operations.ts` (records `OperationsEvent`) | |
| r57 to r60, R3, R6 | Drill, IPO, bridge, contain line | `ratings/funding.ts`, `acts/ipo.ts` | `economy.ts` `FUNDING` |
| r61 to r79, R5, R7, R11, R13 | The park as a level | `level/generate.ts`, `level/geometry.ts` | `level.ts`, `animals.ts` (strike draws) |
| r80 | Walking | `breach/player.ts` | `breach.ts` `PLAYER` |
| r81, r82 | Rifle, packs, flares | `acts/breach.ts` (fire, throw), `breach/animals/step.ts` (damage, lure) | `breach.ts` `AMMO`, `animals.ts` `FODDER`, `FLARE` |
| r83 | Stations | `acts/breach.ts` | `breach.ts` `AMMO` |
| r84 to r87, R12, R14 | The detail as lives, reloads, causes | `breach/hits.ts` | `breach.ts` `DETAIL_BREACH` |
| r88 to r91, R13 | The headline | `breach/animals/step.ts`, `breach/animals/spawn.ts` | `animals.ts` `HEADLINE` |
| r92 to r94, R1, R6 | Strongpoint choice, contain, the card | `acts/breach.ts`, `breach/ending.ts` | `breach.ts` `HOLDS`, `FOUNDER_SHARE` |

## 6. Lanes and units

Three lanes. Gameplay builds `src/core` and `src/level` (pure, tested in Node). Graphics builds
`src/game` and the view models in `src/core/view` (it draws only view models). Proof drives the
built game and keeps the run honest. Every unit owns its files outright; a unit that needs a
change in a file it does not own asks its owner (or the integrator) instead of editing it.

| Unit | Lane | Owns | Needs |
|---|---|---|---|
| `park` | gameplay | `src/core/park/{site,newPark,commands,regulation,penWalk,facts,footprint}.ts`, `park.test.ts`, `src/core/acts/{seed,build,demoDay}.ts`, `src/core/data/{species,parts,regulation,risk,scale,rules}.ts` | |
| `ratings` | gameplay | `src/core/ratings/*`, `src/core/data/economy.ts` | |
| `ops` | gameplay | `src/core/ops/*`, `src/core/acts/{operations,ipo}.ts`, `src/core/data/operations.ts` | |
| `level` | gameplay | `src/level/*`, `src/core/data/level.ts` | |
| `breach-core` | gameplay | `src/core/breach/{start,player,hits,ending,breach.test}.ts`, `src/core/acts/breach.ts`, `src/core/data/breach.ts` | |
| `breach-animals` | gameplay | `src/core/breach/animals/*`, `src/core/data/animals.ts` | |
| `scripted` | gameplay | `src/core/scripted/*`, `src/core/game.ts`, `src/testing/*`, `tools/play-node.ts` | park, ratings, ops, level, breach-core, breach-animals |
| `shell` | graphics | `src/game/main.ts`, `src/game/app/*`, `src/game/sound/*`, `src/game/tech/{input,loop}.ts` and tests, `src/gfx/stage.ts`, `src/core/view/{screen,cardView,sounds,cardView.test}.ts`, `index.html` | |
| `park-screens` | graphics | `src/game/builder/*`, `src/game/console/*`, `src/game/tech/builderPointer*.ts`, `src/gfx/rigs/topDown.ts`, `src/core/view/{builderView,consoleView,builderView.test}.ts` | |
| `fp-view` | graphics | `src/game/fp/*`, `src/game/render/*`, `src/gfx/rigs/firstPerson.ts`, `src/gfx/lighting.ts`, `src/core/view/{firstPersonView,firstPersonView.test}.ts` | |
| `proof` | proof | `tools/play-headless.ts`, `tools/drive.ts`, `docs/dev/headless.md`, `tools/*.test.ts` it adds | shell, scripted |

Each unit's gameplay can start at once: the fixtures in `src/testing/parks.ts` (the document's four
parks) and `src/testing/levels.ts` (a hand-built corridor level and first breach tick) stand in for
the units upstream. Only `scripted` and `proof` need others' real code to finish.

## 7. Pending tests

Each unit's tests are written. They live next to its code, declare `const LIVE = false` and use
`pending('<unit>', LIVE)` from `src/testing/pending.ts`. While `LIVE` is false a test is an
expected failure that passes only if it reached a stub (`NotImplemented`); a test that fails for
another reason, or passes, fails the suite with a message. A unit flips its own `LIVE` to `true`
when its code lands. A stub throws through `todo('<unit>: <function>')` in `src/core/todo.ts`.

| Unit | Test file | Covers |
|---|---|---|
| park | `src/core/park/park.test.ts` | Regulation overlay and sentence, open refused, placement refusals, costs, errands |
| ratings | `src/core/ratings/ratings.test.ts` | Thrill-seeker exact (seat-a's table), careful loose, demo day, gates, drill, IPO |
| ops | `src/core/ops/ops.test.ts` | Breach points, defects, hurt chance, team route, six days to the bell |
| level | `src/level/level.test.ts` | Pure, same seed same level, JSON, relays reachable on the nav grid, linear coverage at least 70%, sprawling band, section 9's level |
| breach-core | `src/core/breach/breach.test.ts` | Start, walking speeds, sprint, hits and member rolls, reload, station refill and save, relay hold, share |
| breach-animals | `src/core/breach/animals/animals.test.ts` | Spawning, call and strike distances, safe places, station and flare end strikes, headline hit, fodder leap |
| scripted | `src/core/scripted/scripted.test.ts` | Section 9's playtest as a script, whole runs per persona in a tick budget, JSON round trip, determinism, a legal input in every act |
| park-screens | `src/core/view/builderView.test.ts` | Builder entities, cash, regulation overlay, refused ghost; console view |
| fp-view | `src/core/view/firstPersonView.test.ts` | Scenery keys and assets, camera at eye height, HUD counts, night |
| shell | `src/core/view/cardView.test.ts` | Ending card share and deaths, screen routing, sounds |

Live now: `src/testing/parks.test.ts` (fixtures match the document's maps, walks are closed, JSON),
`src/contract/asset-names.test.ts` (unique names, registry sizes match the list, no literal asks
for an unlisted name), the purity test and the earlier tech tests.

## 8. Where the contract departs from the mechanics doc

- 30 ticks a second, not 20 (task decision; one constant).
- No Rng in the breach snapshot: the generator draws member-death rolls into the level
  (`memberRolls`), so the runtime draws nothing and section 9 injects them through `LevelDraws`.
- `park.stops` stores the stop order (r18 lets the player set it; seat-a's walks pass a view twice).
- Service roads pass through stations (section 8's maps draw them so).

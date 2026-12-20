# Merged simulation: results

2026-12-17. The tables under "Final run" are copied verbatim from `report.mjs` output
(`/tmp/dinopark-sim/final/tables.md`). The headline breakdown and the round history after them were built from
`records.jsonl` and the earlier rounds' `tables.md`.

## Verdict

**A dominant build exists. Knowing the twist does not solve the game, but it comes close on one build, and R15
fails on tests 1a, 1b, 4 and 7.**

- **What knowing the twist buys.** The twist-aware builder at 9x budget has a median survival of 77.8%. The
  unspoiled greedy builder's is 47%, and the prepared builder's, which knows the twist but maximises payout, is 56%.
  The price is about a third of the valuation: the median twist-aware park is worth 0.67 of greedy's.
- **The edge is not total.** The twist-aware player still dies before the strongpoint in about 1 breach in 4
  (survival 64% for a novice, 88% for an expert), and only 10.4% of maps give a park that is public and 90% safe. Test 1b's bar is 10%.
- **One build carries the edge: a dilophosaurus headline with herbivore companions near the gate.** Twist-aware
  parks with a dilophosaurus headline survive 88% on average and make 33 of the 52 safe maps. Copied as a recipe
  (dilophosaurus, triceratops, stegosaurus, cheapest console), it is public and 90% safe on 45% of fresh maps.
  Test 4's bar is 25%.
- **An unspoiled first run is winnable.**
  - The careful first-timer reaches the IPO 86.6% of the time, survives the breach 68% of the time, and finishes
    within three reloads 95% of the time.
  - The greedy player finishes within three reloads 84.6% of the time, against a bar of 85%.
  - The breach median is 35.2 minutes.
- **What three tuning rounds found.** Numbers alone could not pass tests 1 and 7 together. Every set tried lands on
  one line: greedy within-3 is about the twist-aware 3x median plus 8 to 12 points. The rule changes tried did not
  move that line. `sim/tuning.md` lists 12 number changes. It proposes no rule change, and names the untested
  candidates.

## How to run

Plain Node 20 or later, no install. From `/home/user/trees/design`:

```
node sim/check.mjs                              # rule assertions
sh sim/all.sh /tmp/dinopark-sim/final 500       # check, 500 maps, levers, free lunch, recipes, report
```

`all.sh` runs these steps in order:

- `run.mjs --maps 500 --workers 4`: every builder on each map.
- `levers.mjs` on 100 maps.
- `freelunch.mjs` on 40 maps.
- `recipes.mjs` with 50 recipes onto 60 fresh maps.
- `report.mjs`, which writes `tables.md` and `summary.json`.

A stopped run resumes: `run.mjs` skips maps already in `records.jsonl`. `POOL_WORKERS` caps the child processes
(default 4). To rerun with other numbers, set
`DINOPARK_TUNE="TABLE.key=value,..."` (tables `FUNDING`, `OPS`, `RISK`, `BREACH`, `COST`, `ECON`, `RATING`,
`STEP`). The document's own numbers (r0's rules; r0 also ran an older breach clock) are:

```
DINOPARK_TUNE="FUNDING.containLine=850,OPS.stunInjury=0.3,BREACH.cullOffset=0,BREACH.maxCull=9,BREACH.ammoStart=12,BREACH.ammoMax=24,BREACH.labPacks=2,BREACH.maxCrowdPacks=99,BREACH.estScale=1.3,BREACH.strikeMin=20,BREACH.strikeMax=36,BREACH.refugeEscape=0.15,BREACH.coverEscape=0.1,BREACH.fodderSaveDeath=0.65"
```

The 500-map run took 77 minutes on 4 workers on an idle machine (r0) and about 3 hours under shared load (final). Trials per map are set by `--states 6` (operations
and breach samples per park) and `--plays 30 --fixed 8` (breach plays per sample).

## What is modelled

The simulation starts from seat-a's sim and follows the final rules of `docs/design/01-mechanics.md`. The rule
numbers live in `sim/rules.mjs`. Values the simulation changed are marked `tuned` there, and listed in
`sim/tuning.md`.

- **Map and park.** The map is 30 x 20 cells of 50 m. There are six species and no bridges: water blocks the walk.
  The park has keeper tunnels from the lab to each pen's hatch, and a bolt hole whose cost is the underwriters' drill.
  Risky acts are each pen's errand and inspection, then the test ride. Each act names a member.
- **Operations.** Daily incidents follow the console policy (cheapest, lethal on strength 3, lethal on predators,
  lethal on all, stun all). Stunned animals are loose in the breach. A member is injured stunning a strength-3
  animal. Guests hurt at a pen leave a feeding site there.
- **Funding.** Expected IPO valuation against the gate. A miss gets one bridge round: an 80-step rebuild with
  $20M more, then 3 more operating days. A second miss sells the park, and the breach is still played.
- **Breach level.** `level.mjs: generateBreachLevel` follows section 4, steps 1 to 13:
  - The cull is sized by the headline. One companion leaves with you.
  - Scattered members wait at the stations farthest from the bunker.
  - Lab tunnels open only when the animal is loose.
  - Relays are chosen so the estimate falls in the 30 to 40 minute band.
  - Packs come from loose animals, the lab hatchery, feeding sites and the crowd, and each carries a cause.
  - The contain line decides whether containment is offered.
- **Breach play.** `breach.mjs` plays the breach at three skills: novice 0.3, median 0.5, expert 0.7.
  - Route: Held-Karp over relays and member stations, with threat costs and detours for rounds.
  - The headline strikes by walking distance. Cells walked in tunnels and stations do not count.
  - Members are lives. A hit kills a member with you, and you reload at the last station when none is left.
  - Survival means reaching the strongpoint without a reload in that play. Containment is played after it and is
    not counted.
- **Builders.**
  - Random.
  - Greedy, unspoiled: anneals expected IPO valuation for 3 x 2,000 steps with the cheapest console.
  - Careful first-timer, unspoiled: greedy with penalties. It avoids a T. rex, fences predators below tier 2, takes
    at most one risky act, and holds fear between 4.5 and 6.5.
  - Twist-aware at 1x, 3x and 9x budget: seat-b's annealing on estimated survival, with the gate as a constraint
    and a margin of 1.1.
  - Prepared: knows the twist and maximises the mean payout.
- **Tests.**
  - Levers: a fixed edit to each greedy park, with its survival change per 10% of valuation lost.
  - Free lunch: a geometry-only search that keeps valuation within 3%, measured on fresh seeds.
  - Recipes: seat-d's copied-recipe replay. A recipe is the content of a public 9x build: species, fences, viewing kinds,
    walk order, risky acts, tunnels, console policy and bolt hole. It is copied onto 60 fresh maps, and the geometry
    is refitted to each site for valuation, the way a player following a guide would.
  - Frontier: seat-c's table of the best survival the twist search saw in each band of valuation over the gate.

## Final run

500 maps (base seed 20261217), 6 operations-and-breach samples per park, 30 breach plays at mixed skill and 8 at each fixed skill per sample. Workers 4. Tune: `none`.

### Builders

| Builder | Maps | Reach IPO (counting the bridge) | Needed the bridge | Sold | Valuation at IPO, median (p10-p90) $M | Breach survival | Survival novice / median / expert | Reloads, mean | Finish within 3 reloads | Breach minutes, median | Park shapes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 500 | 0% | 100% | 100% | 756 (721-756) | 83% (sold parks, breach anyway) | 77% / 84% / 90% | 0.51 | 97% | 22.6 | linear 60%, loop 18%, hub 16%, sprawl 6% |
| Greedy (unspoiled) | 500 | 99% | 1% | 1% | 1187 (951-1465) | 47% | 31% / 48% / 64% | 2.09 | 85% | 35.2 | loop 42%, linear 30%, hub 25%, sprawl 3% |
| Careful first-timer (unspoiled) | 500 | 87% | 26% | 13% | 693 (620-810) | 68% | 54% / 69% / 82% | 0.88 | 95% | 28.5 | loop 44%, hub 28%, linear 27%, sprawl 1% |
| Twist-aware, 1x budget | 500 | 100% | 2% | 0% | 756 (690-923) | 73% | 59% / 73% / 85% | 0.65 | 96% | 29.1 | loop 42%, hub 31%, linear 25%, sprawl 1% |
| Twist-aware, 3x budget | 500 | 100% | 2% | 0% | 765 (694-928) | 75% | 61% / 75% / 87% | 0.57 | 97% | 28.7 | loop 46%, hub 29%, linear 25%, sprawl 1% |
| Twist-aware, 9x budget | 500 | 100% | 1% | 0% | 790 (704-959) | 77% | 64% / 77% / 88% | 0.49 | 97% | 28.6 | loop 45%, hub 29%, linear 24%, sprawl 1% |
| Prepared (knows the twist, max payout) | 500 | 100% | 0% | 0% | 1202 (912-1461) | 56% | 41% / 56% / 72% | 1.21 | 91% | 32.3 | loop 43%, linear 28%, hub 27%, sprawl 2% |

| Builder | Public cells on the generated tour | Public cells the player walked | Deaths with a builder cause | Death causes | Contain offered | Contained | Headline species | Mean fence tier | Risk | Stations | Tunnels | Bolt hole | Console policy |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 35% | 35% | 61% | none 39%, headline 29%, feeding site 14%, scatter 12%, stun 3%, fence tier 2% | 0% | 0% | dilophosaurus 40%, velociraptor 27%, triceratops 11% | 1.62 | 11 | 3.8 | 0.23 | 13% | stunAll 23%, lethalPred 20%, cheapest 20% |
| Greedy (unspoiled) | 41% | 40% | 79% | headline 32%, none 21%, feeding site 20%, scatter 17%, stun 5%, fence tier 5% | 42% | 38% | tyrannosaurus 54%, velociraptor 42%, dilophosaurus 4% | 1.25 | 67 | 1.8 | 1.02 | 0% | cheapest 100% |
| Careful first-timer (unspoiled) | 40% | 40% | 74% | headline 38%, feeding site 26%, none 26%, stun 7%, fence tier 3% | 0% | 0% | velociraptor 96%, dilophosaurus 4% | 1.40 | 8 | 1.4 | 0.59 | 0% | cheapest 100% |
| Twist-aware, 1x budget | 40% | 39% | 75% | headline 31%, feeding site 25%, none 25%, scatter 9%, stun 6%, fence tier 4% | 0% | 0% | velociraptor 50%, tyrannosaurus 35%, dilophosaurus 15% | 1.28 | 36 | 1.6 | 0.98 | 1% | cheapest 35%, lethalPred 20%, stunAll 19% |
| Twist-aware, 3x budget | 41% | 39% | 75% | headline 30%, feeding site 26%, none 25%, scatter 9%, stun 6%, fence tier 4% | 0% | 0% | velociraptor 44%, tyrannosaurus 38%, dilophosaurus 19% | 1.28 | 36 | 1.6 | 0.92 | 1% | cheapest 31%, stunAll 25%, lethal3 21% |
| Twist-aware, 9x budget | 40% | 38% | 75% | headline 29%, feeding site 26%, none 25%, scatter 10%, stun 5%, fence tier 4% | 0% | 0% | tyrannosaurus 45%, velociraptor 36%, dilophosaurus 19% | 1.27 | 39 | 1.6 | 0.95 | 1% | stunAll 28%, cheapest 28%, lethal3 19% |
| Prepared (knows the twist, max payout) | 41% | 40% | 80% | headline 34%, none 20%, feeding site 20%, scatter 16%, stun 6%, fence tier 5% | 46% | 41% | tyrannosaurus 52%, velociraptor 42%, dilophosaurus 6% | 1.27 | 63 | 1.8 | 1.08 | 0% | cheapest 53%, stunAll 18%, lethal3 17% |

| Builder | Exhibits | Loose animals | Loosed by a stun | Packs | Relays | Culled | Leave with you | Scattered | Strikes per breach | Estimate, mean min | Estimate error, median min | Mean payout $M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 2.6 | 0.6 | 0.41 | 5.9 | 2.4 | 2.4 | 1.9 | 1.7 | 1.8 | 24.3 | 2.1 | 0 |
| Greedy (unspoiled) | 3.6 | 2.3 | 1.26 | 10.3 | 5.8 | 3.0 | 1.0 | 1.9 | 3.5 | 31.9 | 3.8 | 566 |
| Careful first-timer (unspoiled) | 3.1 | 2.0 | 1.39 | 8.5 | 5.5 | 3.0 | 2.0 | 1.0 | 1.9 | 27.7 | 1.5 | 179 |
| Twist-aware, 1x budget | 3.3 | 2.0 | 1.14 | 8.8 | 5.5 | 2.8 | 1.3 | 1.8 | 1.9 | 29.4 | 1.4 | 237 |
| Twist-aware, 3x budget | 3.3 | 1.9 | 1.09 | 8.7 | 5.5 | 2.8 | 1.3 | 1.8 | 1.9 | 29.1 | 1.5 | 241 |
| Twist-aware, 9x budget | 3.3 | 1.9 | 1.05 | 8.6 | 5.5 | 2.8 | 1.3 | 1.9 | 1.8 | 29.2 | 1.5 | 250 |
| Prepared (knows the twist, max payout) | 3.6 | 2.3 | 1.23 | 10.1 | 5.7 | 2.9 | 1.1 | 1.9 | 3.3 | 31.6 | 2.2 | 627 |

### Search budget

| Twist-aware budget | Search steps | Maps public | Median survival, public parks | Mean survival | Maps public and 90% safe | Valuation / greedy, median | Top archetype (shape + headline), share | Search time per map, mean s |
|---|---|---|---|---|---|---|---|---|
| 1x | 3 x 120 + polish | 100% | 73% | 73% | 8% | 0.65 | loop + velociraptor 19% | 5.2 |
| 3x | 3 x 360 + polish | 100% | 76% | 75% | 11% | 0.66 | loop + velociraptor 20% | 13.0 |
| 9x | 3 x 1080 + polish | 100% | 78% | 77% | 10% | 0.67 | loop + tyrannosaurus 21% | 32.9 |

### Frontier: best survival the twist-aware search saw in each valuation band

Search-time estimates on the search seeds (optimistic: the search picks its own luck).

| Valuation band (x gate) | 1x: maps reaching it / best survival, mean | 3x: maps reaching it / best survival, mean | 9x: maps reaching it / best survival, mean |
|---|---|---|---|
| 1-1.25 | 499 / 86% | 499 / 91% | 500 / 95% |
| 1.25-1.5 | 493 / 79% | 494 / 86% | 500 / 91% |
| 1.5-2 | 451 / 64% | 449 / 65% | 463 / 74% |
| 2+ | 222 / 45% | 222 / 44% | 222 / 45% |

### Levers (greedy parks of the first 100 maps, 160 breach plays each)

| Lever | Parks | Valuation change, mean | Survival change, mean (points) | Points per 10% of valuation |
|---|---|---|---|---|
| lethal on strength 3 in operations | 100 | -1.3% | 1.3 | 10.3 |
| lethal on every predator (R8) | 100 | -2.5% | 1.5 | 6.0 |
| bolt hole, with its drill (R3) | 84 | -25.3% | 7.9 | 3.1 |
| no risky acts | 100 | -24.3% | 29.5 | 12.1 |
| one more station | 100 | -2.9% | -5.6 | 0.0 |
| fences up one tier | 100 | -5.9% | 2.6 | 4.5 |
| views pulled back | 35 | -84.5% | 1.3 | 0.1 |
| tamer headline | 93 | -35.7% | 12.0 | 3.4 |
| keeper tunnels to every pen | 100 | -1.0% | 0.1 | 1.5 |

### Free geometry (greedy parks of the first 40 maps; valuation kept within 3%)

Survival gain on fresh seeds: mean 5.9 points, median 3.3, p90 22.1; valuation kept 98.6%.

### Copied recipes (seat-d's replay): the first 50 public twist-aware (9x) builds, each refitted onto the same 60 fresh maps

| Recipe (source map: headline, species, policy) | Built | Public | Survival where public | Public and 90% safe |
|---|---|---|---|---|
| map 1: dilophosaurus, stegosaurus/triceratops/dilophosaurus, cheapest | 80% | 80% | 86% | 45% |
| map 0: tyrannosaurus, gallimimus/triceratops/tyrannosaurus, cheapest | 80% | 80% | 80% | 25% |
| map 44: dilophosaurus, stegosaurus/triceratops/dilophosaurus, stunAll | 93% | 92% | 79% | 23% |
| map 34: dilophosaurus, dilophosaurus/triceratops/dilophosaurus/gallimimus, cheapest | 57% | 57% | 84% | 17% |
| map 39: tyrannosaurus, stegosaurus/tyrannosaurus/gallimimus, stunAll | 70% | 70% | 75% | 10% |
| map 11: dilophosaurus, stegosaurus/triceratops/dilophosaurus/gallimimus, lethal3 | 67% | 67% | 75% | 8% |
| map 40: dilophosaurus, dilophosaurus/stegosaurus/triceratops/gallimimus, lethal3 | 33% | 33% | 84% | 8% |
| map 47: dilophosaurus, dilophosaurus/triceratops/stegosaurus, cheapest | 98% | 98% | 79% | 8% |
| map 17: dilophosaurus, gallimimus/dilophosaurus/triceratops/gallimimus, lethal3 | 33% | 33% | 78% | 7% |
| map 20: tyrannosaurus, stegosaurus/tyrannosaurus/triceratops, stunAll | 53% | 53% | 71% | 5% |

Median recipe: public on 57% of fresh maps, public and 90% safe on 0%. Best: 45%.

### Pass conditions (R15)

| Condition | Measured | Verdict |
|---|---|---|
| 1a. At 9x budget, twist-aware median survival under 75% | 77.8% | FAIL |
| 1b. At 9x budget, under 10% of maps go public and survive 90% | 10.4% | FAIL |
| 2. No lever buys more than 15 survival points per 10% of valuation | worst: no risky acts, 12.1 | pass |
| 3. Free geometry buys at most 8 points | 5.9 points (mean) | pass |
| 4. No copied recipe public and 90% safe on more than 25% of fresh maps | best 45.0% | FAIL |
| 5. Careful first-timer reaches the IPO at least 60% (counting the bridge) | 86.6% | pass |
| 6. Breach median 30 to 40 minutes (greedy, mixed skill, reloads included) | 35.2 min | pass |
| 7. Unspoiled greedy player finishes within three reloads at least 85% | 84.6% | FAIL |

| Reported target | Measured | Verdict |
|---|---|---|
| Public cells on the tour, 70% or more (R11), greedy | 41% | misses |
| Deaths with a builder cause, over 80% (R14), greedy | 79% | misses |
| Greedy parks past the contain line, 40% to 60% (R6) | 42% | meets |
| Prepared builder's commonest headline under 60% | tyrannosaurus 52% | meets |
| Estimate's median error within 3 minutes (greedy) | 3.8 min | misses |
| Bolt hole: survival gain beside its drill cost (R3) | 7.9 points for -25.3% valuation | meets |

**Dominant build under these numbers: yes.**

## Survival by headline (final run, from `records.jsonl`)

Mean survival where public, by the headline each builder chose, and the count of maps that went public and survived
90%. The command is in `.audit/sim-notes.md`.

| Builder | Headline | Maps | Mean survival | Maps public and 90% safe |
|---|---|---|---|---|
| Greedy | tyrannosaurus | 268 | 55% | 0 |
| Greedy | velociraptor | 210 | 35% | 0 |
| Greedy | dilophosaurus | 22 | 76% | 3 |
| Twist-aware 9x | tyrannosaurus | 226 | 77% | 16 |
| Twist-aware 9x | velociraptor | 178 | 70% | 3 |
| Twist-aware 9x | dilophosaurus | 96 | 88% | 33 |
| Prepared | tyrannosaurus | 258 | 63% | 0 |
| Prepared | velociraptor | 210 | 44% | 0 |
| Prepared | dilophosaurus | 32 | 82% | 4 |

The dilophosaurus has strength 1, so its cull is 2 where the T. rex's is 3. With menace 5, its strikes are escaped
at 0.60 plus skill, against the T. rex's 0.40. The twist-aware search picks it on 19% of maps, and those maps are
63% of its safe ones.

## Round history

All four rounds ran these tests. Tuning rounds 1 and 2 used 100 maps; r0 and the final run used 500. r0's
breach minutes include the walk back to contain (later rounds stop the clock at the strongpoint), so its 47.5 is
inflated. The final run carries its numbers in `sim/rules.mjs`, so its tables show `Tune: none`.

| Condition | r0 (document numbers) | r1 | r2 | final |
|---|---|---|---|---|
| 1a. 9x median survival under 75% | 82% FAIL | 87% FAIL | 79% FAIL | 77.8% FAIL |
| 1b. 9x maps public and 90% safe under 10% | 18% FAIL | 37% FAIL | 12% FAIL | 10.4% FAIL |
| 2. Lever at most 15 points per 10% | 24.2 FAIL | 10.4 pass | 12.1 pass | 12.1 pass |
| 3. Free geometry at most 8 points | 7.2 pass | 6.3 pass | 4.7 pass | 5.9 pass |
| 4. Copied recipe at most 25% | 72% FAIL | 62% FAIL | 25% pass | 45.0% FAIL |
| 5. Careful first-timer IPO at least 60% | 87% pass | 89% pass | 89% pass | 86.6% pass |
| 6. Breach median 30 to 40 min | 47.5 FAIL | 32.3 pass | 35.2 pass | 35.2 pass |
| 7. Greedy within 3 reloads at least 85% | 71% FAIL | 88% pass | 83% FAIL | 84.6% FAIL |

- **r1** ran these overrides: cull = strength + 1 at most 3, crowd cap 3, rounds 18/36, estimate scale 1.05, stun
  injury 15%, strikes 14 to 24 cells, refuge and cover escape 0.05, member death 55%, contain line $1,200M,
  `RISK.perPack` 30, and strike escape by chase speed. The speed rule made the T. rex the safest headline and was
  reverted. `RISK.perPack` went back to 20.
- **r2** ran the final numbers (3 lab packs, member death 50%, `RISK.perPack` 20), except the estimate's strike
  term.
- **final** adds the derived strike term (tuning row 10). Row 10 changes the estimate, which changes relay
  selection and so every twist-aware search. Test 4 moved from 25% to 45% because the 9x search on map 1 now finds
  the dilophosaurus, triceratops and stegosaurus park with the cheapest console. In r2 it found a gallimimus park
  with the stun-all console (22%). r2 passed test 4 at exactly 25% on 100 maps, with no margin, so one
  recipe found or missed decides it.
- **Run incident.** An orphaned second copy of the final run doubled the first 145 maps in `records.jsonl`. The
  copies agree on every field except timing. Every reader now loads one record per map (`sim/records.mjs`, with a
  regression check in `check.mjs`). Levers, free lunch and recipes were rerun on the deduplicated records.

# Simulation results, seat B

Every result in this file is measured [M]: it was copied from the output files in `sim/out/`, which the commands below produce. Rules are versioned in `sim/rules.js`. v1 holds the base constants, and each later version lists only what it changes, so every table here can be reproduced.

## How to run

Plain `node`, no install. From `design/drafts/seat-b`:

```
node sim/run.js --rules v4 --runs 500 --replays 100 --json sim/out/v4.json > sim/out/v4.md   # final rules
node sim/run.js --rules v3 --runs 500 --replays 100 --json sim/out/v3.json > sim/out/v3.md
node sim/run.js --rules v2 --runs 500 --replays 100 --json sim/out/v2.json > sim/out/v2.md
node sim/run.js --rules v1 --runs 500 --replays 100 --json sim/out/v1.json > sim/out/v1.md   # first rules
node sim/run.js --rules v3 --runs 50 --builders twist3 --replays 60 > sim/out/v3-twist3.md   # robustness
node sim/run.js --rules v3 --runs 50 --builders twist9 --replays 60 --json sim/out/v3-twist9.json > sim/out/v3-twist9.md
node sim/run.js --rules v4 --runs 50 --builders twist3 --replays 60 --json sim/out/v4-twist3.json > sim/out/v4-twist3.md
node sim/run.js --rules v4 --runs 50 --builders twist9,twist --replays 60 --json sim/out/v4-check.json > sim/out/v4-check.md
node sim/examples.js --rules v4 --seed 11 --trace 1 > sim/out/examples.md                  # design.md 4, 5, 6
node sim/examples.js --rules v4 --seed 5 --only greedy > sim/out/example-linear.md           # design.md 5.4
node sim/extras.js sim/out/v4.json                                                          # shapes of IPO parks, reloads
```

`run.js` forks one worker per CPU (`--workers N` to change it). Each run is seeded from its run number (seeds 1 to 500) through `hash()`, so the output does not depend on the number of workers. On 8 idle cores a full 500-run takes 6 to 10 minutes, most of it in the twist-aware builder's search (25 minutes when the machine was shared).

## What is modelled

- **The island.** A 40 by 24 grid of 50 m squares with water blobs and a coastal visitor center, generated per seed.
- **The builder.** A genome lists exhibits (species, roomy, fence, viewing point and side, inspection), the route shape (chain, loop or tree), building positions, station count and placement, tunnels, the founder's footage and the operations policy. `park.js` turns it into a legal park (rules 5 to 17) or rejects it, then rates it (rules 18 to 37).
- **Operations.** Three days of incident rolls per pen (rules 42 to 50), a forced incident on a quiet day, stun or kill by policy, guests hurt by response distance, confidence, and the valuation at the gate.
- **The breach, abstractly.** `generateBreachLevel` (design.md Q4) builds the level from the park alone. A scripted player walks shortest paths between key points and meets threats as Poisson events along each leg at the rates in design.md table 3.7. It shoots fodder with an 85% aim, uses flares on large animals in the order it meets them, takes detours to collect members, refills at stations, and reloads at its last station after a death. A run is **clean** when the player completes the breach with no death.
- **Not modelled.** Real-time movement, sightlines, sound, crouching and sprinting, the contain hold, and differences in human skill. Section 8 of design.md (risk 2) says how to close that gap.

## The three builders

- **random**: a random legal genome. The baseline.
- **greedy** (the unspoiled thrill-seeker): simulated annealing over the genome with 3 restarts of 1,500 iterations, compound moves (all fences up, all risk off, tunnels on, and others), and a first-improvement polish. It maximises expected IPO valuation and knows nothing about the breach.
- **twist** (the player who knows the twist): the same search. It first reaches an expected valuation of 1.1 times the gate, then maximises its estimate of clean survival: 3 sampled worlds (unknown bad ground and stun outcomes drawn; inspected pens known) × 10 scripted plays, with common random numbers across candidates and seeds different from the evaluation's. One restart begins from a greedy build.

A builder reaches the IPO when its park's valuation after the operations roll is at or above the gate. Each IPO park's breach level is played 100 times with fresh seeds ("replays") to measure its survival.

## The dominance test, fixed before the first run

The twist-aware builder has found a dominant build if **its median IPO build survives 75% or more of breaches**, or **one archetype holds more than half of its IPO parks**. An archetype is shape (hub, loop or linear × compact or sprawling) × apex species × the majority fence on carnivore pens.

## Final rules (v4): 500 runs per builder

Gate $340M, seeds 1 to 500, 100 replays per IPO park's breach. Copied from `sim/out/v4.md`:

| Measure | random | greedy | twist |
|---|---|---|---|
| Parks built within the rules | 500/500 | 500/500 | 500/500 |
| Reached the IPO | 0% | 91% | 88% |
| Valuation, median of built parks ($M) | 4 | 423 | 392 |
| Valuation, median of IPO parks ($M) | - | 429 | 396 |
| Contain ending unlocked (of all runs) | 0% | 49% | 11% |
| Breach survived clean, one play per run | - | 47% | 61% |
| Breach survived clean, mean over replays | - | 44% | 58% |
| Survival of the median build / 90th pct / best | - / - / - | 44% / 60% / 77% | 59% / 71% / 79% |
| IPO builds that survive 75% or more | - | 0% | 3% |
| Breach survival if every built park were breached | 59% | 44% | 57% |
| Breach completed with reloads | - | 100% | 100% |
| Deaths (reloads) per breach, mean | - | 1.0 | 0.6 |
| Breach minutes, median (p10-p90) | - (---) | 37 (26-58) | 29 (21-44) |
| Public area walked in the breach | - | 75% | 69% |
| Cull / scattered / with you at start | - / - / - | 2.2 / 3.8 / 0.0 | 1.9 / 4.1 / 0.0 |
| Breakages / loose animals | - / - | 2.4 / 5.8 | 2.2 / 5.6 |
| Exhibits / stations / tunnels | 3.8 / 3.8 / 0.8 | 5.8 / 1.9 / 0.0 | 5.8 / 1.9 / 0.6 |
| Wall pens / wire pens | 1.2 / 1.3 | 0.1 / 4.0 | 0.4 / 3.6 |
| Risk score / animals that learned the way out | 2.6 / 0.8 | 7.8 / 1.4 | 7.6 / 1.4 |
| Thrill / safety | 23 / 89 | 50 / 56 | 49 / 59 |
| Apex species | rex 43%, raptor 31%, dilo 12%, trike 12%, compy 1%, brachio 1% | rex 74%, raptor 26% | rex 70%, raptor 30% |
| Shape hub-compact | 1% | 4% | 2% |
| Shape hub-sprawl | 19% | 37% | 39% |
| Shape linear-compact | 8% | 2% | 2% |
| Shape linear-sprawl | 42% | 26% | 24% |
| Shape loop-compact | 5% | 4% | 6% |
| Shape loop-sprawl | 25% | 27% | 27% |
| Shape entropy (bits, max 2.58) | 2.04 | 2.01 | 2.01 |
| Archetypes among IPO parks / top archetype share | 0 / - | 18 / 18% | 26 / 16% |
| Top archetype | - | hub-sprawl/rex/wire | hub-sprawl/raptor/wire |

Dominance test (fixed before the first run): the twist-aware builder found a dominant build if its median build survives 75% or more of breaches, or one archetype is more than half its IPO parks.
twist: median build survival 59%; top archetype hub-sprawl/raptor/wire at 16%. Verdict: no dominant build.

From `node sim/extras.js sim/out/v4.json`, over IPO parks:

| Measure | greedy | twist |
|---|---|---|
| IPO parks | 457 | 438 |
| Shapes | hub-sprawl 37%, loop-sprawl 28%, linear-sprawl 26%, loop-compact 4%, hub-compact 4%, linear-compact 2% | hub-sprawl 39%, loop-sprawl 28%, linear-sprawl 23%, loop-compact 6%, hub-compact 3%, linear-compact 2% |
| Reloads per breach | 0.97 | 0.56 |
| Clean survival, mean over replays | 44% | 58% |

**Reading it.** Knowing the twist buys 14 points of clean survival (44% to 58%) and 0.4 fewer deaths per breach. It costs $33M of median IPO valuation ($429M to $396M), three points of IPO share (91% to 88%), and most of the contain ending (49% of runs to 11%). The twist-aware builder spreads over 26 archetypes, and its most common one holds 16%. Its median build survives 59%, its best 79%, and only 3% of its IPO builds reach 75%.

The greedy builder's numbers are identical to v3, because its parks scatter every survivor and v4 only moves members who were not scattered. "Breach survival if every built park were breached" falls for random parks (81% in v3, 59% in v4) for the same reason: low-risk parks used to start with members beside you.

## How the rules got here

**v1: a dominant build.** With no founder premium and breakages trimmed by walking time, the twist-aware builder found a recipe: skip every optional risk action so that 1.6 members leave the bunker with you, and add a tunnel.

| Measure, v1 (gate $260M) | random | greedy | twist |
|---|---|---|---|
| Reached the IPO | 0% | 94% | 89% |
| Valuation, median of IPO parks ($M) | - | 345 | 302 |
| Contain ending unlocked | 0% | 60% | 15% |
| Survival of the median build / 90th pct / best | - | 44% / 58% / 75% | 92% / 98% / 100% |
| IPO builds that survive 75% or more | - | 0% | 81% |
| Breach minutes, median (p10-p90) | - | 39 (28-61) | 27 (20-41) |
| With you at start | - | 0.0 | 1.6 |
| Risk score / tunnels | 2.6 / 0.7 | 7.1 / 0.1 | 3.0 / 0.8 |
| Archetypes / top share | 0 / - | 13 / 29% | 15 / 27% |

Verdict: **DOMINANT BUILD FOUND** (median 92%).

**What v2 changed, and why.**

1. *Founder premium:* each risk point adds 0.5 to the multiple, so keeping the detail with you now costs valuation.
2. *Breakages in thrill order:* your most thrilling exhibits are always objectives, so a dangerous headline exhibit cannot be trimmed away by placing it far out.
3. *Pacing by walking time only,* 18 to 22 minutes with at least 2 objectives. v1's 90th percentile was 61 minutes.
4. *Builder balance:* a comfort band of 50 to 80, incident rates of 3%, 15% and 40%, 4% confidence per guest hurt, electric fences at visibility 0.9 and $0.10M a square, walls at 0.75 and $0.15M.
5. *The gate moved to $340M,* the 12th percentile of the greedy builder in a calibration run before the 500 runs. Over 500 runs it sits at the 9th.

| Measure, v2 (gate $340M) | random | greedy | twist |
|---|---|---|---|
| Reached the IPO | 0% | 91% | 88% |
| Valuation, median of IPO parks ($M) | - | 429 | 396 |
| Contain ending unlocked | 0% | 49% | 11% |
| Breach survived clean, mean over replays | - | 44% | 58% |
| Survival of the median build / 90th pct / best | - | 44% / 60% / 77% | 60% / 72% / 99% |
| IPO builds that survive 75% or more | - | 0% | 6% |
| Deaths per breach | - | 1.1 | 0.7 |
| Breach minutes, median (p10-p90) | - | 37 (27-57) | 29 (22-44) |
| Risk score / tunnels | 2.6 / 0.8 | 7.8 / 0.0 | 7.5 / 0.5 |
| Archetypes / top share | 0 / - | 18 / 18% | 27 / 17% |

Verdict: no dominant build (median 60%).

**What the paper playtest changed (v3).** design.md section 6 played the v2 trace of the thrill-seeker's breach. The player died at the bunker door three times in a row: alone, they restarted in the bunker with the apex. Two fixes were tried on seeds 1 to 40:

| Fix tried, 40 seeds | greedy clean | twist clean | twist median build | Kept? |
|---|---|---|---|---|
| A bodyguard who never scatters | - | - | 88% | No: dominant |
| The door happens once (a death there restarts you outside) | 45% | 57% | 58% | Yes: v3 |

v3 is v2 plus the door-once rule, and nothing else. It barely moves clean survival (a death at the door was already a death: greedy 44% in both, twist 58% in both), and it cuts deaths per breach from 1.1 to 1.0 for greedy and 0.7 to 0.6 for twist. What it removes is the loop of identical deaths.

| Measure, v3 (gate $340M) | random | greedy | twist |
|---|---|---|---|
| Reached the IPO | 0% | 91% | 87% |
| Valuation, median of IPO parks ($M) | - | 429 | 396 |
| Contain ending unlocked | 0% | 49% | 11% |
| Breach survived clean, mean over replays | - | 44% | 58% |
| Survival of the median build / 90th pct / best | - | 44% / 60% / 77% | 59% / 72% / 99% |
| IPO builds that survive 75% or more | - | 0% | 5% |
| Deaths per breach | - | 1.0 | 0.6 |
| Breach minutes, median (p10-p90) | - | 37 (26-58) | 29 (21-44) |
| Risk score / tunnels | 2.6 / 0.8 | 7.8 / 0.0 | 7.5 / 0.6 |
| Archetypes / top share | 0 / - | 18 / 18% | 26 / 16% |

Verdict (`sim/out/v3.md`): no dominant build (median 59%).

**What a stronger search changed (v4).** A weak optimiser could hide a dominant build, so the twist-aware search ran again on seeds 1 to 50 with three and nine times the iterations and a longer polish (`--builders twist3`, `--builders twist9`, 60 replays per IPO park; the 1× rows are recomputed from the 500-run files for the same seeds, at 100 replays).

| v3, seeds 1-50 | Reached the IPO | Median IPO valuation | Median build survival | IPO builds at 75% or more | Best build | Archetypes / top share |
|---|---|---|---|---|---|---|
| greedy, for reference | 44/50 | $438M | 44% | 2% | 76% | 10 / 23% |
| twist, 1,000 iterations × 3 | 43/50 | $405M | 59% | 2% | 78% | 14 / 19% |
| twist3, 3,000 × 3 | 47/50 | $396M | 63% | 11% | 100% | 11 / 28% |
| twist9, 9,000 × 3 | 45/50 | $397M | 67% | 31% | 100% | 12 / 20% |

None of these is dominant by the test, but survival climbed with search, and seed by seed (`sim/out/v3-twist9.json`) the cause was plain. In 7 of the 45 twist9 IPO parks the search had found a layout valuable enough to clear the gate without the founder premium. It skipped the risk actions, kept one or two members beside it, and survived 82% to 100% of breaches. That was the v1 recipe coming back for any player who builds well enough. v4 removes the lever: members the risk points do not scatter wait at the station nearest the bunker, and nobody leaves the bunker with you.

| v4, seeds 1-50 | Reached the IPO | Median IPO valuation | Median build survival | IPO builds at 75% or more | Best build | Archetypes / top share |
|---|---|---|---|---|---|---|
| greedy, for reference | 44/50 | $438M | 44% | 2% | 76% | 10 / 23% |
| twist, 1,000 iterations × 3 | 43/50 | $405M | 59% | 2% | 78% | 14 / 19% |
| twist3, 3,000 × 3 | 47/50 | $397M | 63% | 6% | 83% | 12 / 26% |
| twist9, 9,000 × 3 | 46/50 | $398M | 67% | 24% | 83% | 12 / 22% |

Under v4 the nine-times search builds one low-risk park in 46, and it survives 40%. The best build falls from 100% to 83%, and the share at 75% or more from 31% to 24%. The median still climbs with search, from 59% to 67%, through the levers the design means a prepared player to use, each with a price: tunnels (1.1 per park against 0.3), the bunker away from the apex (cull 1.5 against 1.9) and walls (0.8 against 0.3). Extrapolating that climb is the main open risk (design.md, risk 2).

## Answer

Under the final rules (v4) the twist-aware builder did **not** find a dominant build. Its median IPO build survives 59% of breaches against a threshold of 75%, 3% of its IPO builds reach 75%, and its most common archetype holds 16% of its IPO parks against a threshold of 50%. With three and nine times the search budget the median rises to 63% and 67%, and no build passes 83%.

The rules changed twice because of the simulation and once because of the paper playtest:

- **v1 to v2** (a dominant build: median 92%): the founder premium, breakages in thrill order, walking-time pacing, builder balance and a $340M gate.
- **v2 to v3** (the playtest's death loop at the bunker door): the door happens once.
- **v3 to v4** (the v1 recipe returning under a nine-times search): nobody leaves the bunker with you.

## Known weaknesses in these numbers

- **Walls are almost never built.** Greedy parks average 0.1 wall pens and twist-aware parks 0.4 (v4). Visibility 0.75 and a price of $0.15M a square still lose to electric. Walls matter in the breach (a walled animal stays home), so this is a tuning target for the real game, not a broken rule.
- **The random builder never reaches the IPO.** A random park is too small and too tame for a $340M gate. It is a baseline for shape spread and for "breach survival if every built park were breached", which shows that small, tame parks make easy breaches.
- **The scripted player is one skill level.** It aims at 85% and spends flares as it meets large animals. A skilled human who saves flares for the dangerous crossings will survive more often, and the twist-aware median should be rerun at that skill (design.md, risk 2).

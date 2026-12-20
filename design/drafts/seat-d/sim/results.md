# Simulation results, seat D

Every number on this page is measured [M] by the sim in this folder unless it says otherwise. The tables are copied from the programs' own output files, which sit next to this page: `results-v3.txt`, `results-v0.txt` to `results-v2.txt`, `exploits.txt` and `examples-seed9.txt`.

## How to reproduce

Plain Node with no install; tested on Node 24. Each run uses 8 worker threads.

```
cd sim
node run.js --runs 500 --out results-v3.json > results-v3.txt              # final rules, plus the layout experiment
DINOPARK_RULES=v0 node run.js --runs 500 --no-extras --out results-v0.json  # also v1 and v2: earlier rules
node exploits.js > exploits.txt          # four fixed recipes under v0..v3, on 60 fresh islands
node examples.js --seed 9                # the three example parks and their levels in design.md
node examples.js --tables                # the rule tables, printed from rules.js
```

The v3 run took 963 s of wall time.

## What is simulated

**Islands.** Seeds 0–499 each make one 20 × 14 island.

**Builders.** Four builders play every island.
- `random` picks a valid random genome.
- `greedy` hill-climbs the expected valuation over 180 evaluations and knows nothing of the breach.
- `aware` knows the breach. It maximizes P(IPO) × P(clean breach) plus a small valuation term. It spends 200 evaluations from 24 random starts, the greedy genome, and eight "twist ideas": fortress, no T. rex, walled twin T. rex, wall all but the headliner, no risk, small and tight, corridor with a bolt hole, and max hires.
- `careful` is an extra: an unspoiled cautious player. It keeps fences at or above danger, stuns, inspects every pen, and buys a spare station. After a miss it reads the investors' memo.

**One run.** A genome becomes a park through `park.js`. Then:
1. Three operations days decide the valuation (`economy.js`). This includes escapes, stun or lethal, hidden flaws, and the underwriters' drill.
2. A miss gets the bridge round: $15M, one rebuild, and two more days.
3. A second miss restarts Series A once.
4. The park that goes forward is turned into 8 levels by `generateBreachLevel(park, risk, seed)`, a pure function in `breach.js`. The scripted player plays each level 5 times.

**What the columns mean.**
- "Breach survival" is the share of those 40 plays that reach the strongpoint with no death. It is averaged over parks that went public.
- "Finish" allows up to two deaths, because deaths reload at stations.
- Minutes are game-clock minutes, built from the step times in `rules.js`.

## Final rules (v3), 500 islands per builder

| Builder | Reaches IPO, first try | After the bridge round | After one restart | Valuation at first IPO check, median (p10-p90) $M | Breach survival | Finish (fewer than 3 deaths) | Breach minutes | Contain offered (won) | Park shapes | Layout families |
|---|---|---|---|---|---|---|---|---|---|---|
| random | 0% | 1% | 1% | 45 (0-371) | 46% | 89% | 41.9 | 0% (-) | sprawling 38%, linear 37%, compact 25% | sprawl 27%, ring 26%, line 24%, cluster 23% |
| greedy | 85% | 95% | 99% | 1091 (791-1406) | 28% | 76% | 42.6 | 55% (45%) | sprawling 72%, linear 16%, compact 11% | sprawl 36%, ring 28%, line 22%, cluster 14% |
| aware | 93% | 99% | 99% | 992 (862-1173) | 68% | 96% | 35.3 | 20% (57%) | sprawling 68%, linear 18%, compact 14% | sprawl 33%, ring 28%, line 22%, cluster 16% |
| careful | 14% | 45% | 58% | 638 (417-885) | 35% | 79% | 41.0 | 10% (43%) | sprawling 66%, linear 21%, compact 13% | ring 34%, sprawl 30%, line 22%, cluster 14% |

| Builder | Headliner | Fences on the other pens | Pens | Distinct species mixes | Stations (regulation minimum) | Detail hired | Risk acts | Bunker | Guests hurt in ops | Animals shot in ops |
|---|---|---|---|---|---|---|---|---|---|---|
| random | raptor 46%, rex 22%, trike 20%, diplo 9%, compy 3% | open 54%, mixed 28%, walled 18% | 3.0 | 129 | 3.3 (2.3) | 0.0 | 2.5 | forward 38%, middle 31%, bolt 31% | 20.9 | 1.69 |
| greedy | rex 95%, raptor 5% | mixed 54%, open 43%, walled 4% | 5.1 | 133 | 2.1 (1.8) | 0.0 | 7.9 | forward 67%, middle 30%, bolt 3% | 20.8 | 1.12 |
| aware | rex 85%, raptor 15% | mixed 53%, open 42%, walled 5% | 4.9 | 141 | 2.1 (1.8) | 0.0 | 5.4 | forward 60%, bolt 20%, middle 20% | 22.0 | 1.37 |
| careful | rex 89%, raptor 11%, trike 0% | open 49%, mixed 49%, walled 2% | 4.8 | 135 | 2.6 (1.5) | 0.0 | 6.6 | forward 72%, middle 24%, bolt 4% | 24.9 | 1.40 |

Dominance tests on the twist-aware builder (its parks that went public):

- A. Safe and public: 14% of its public parks survive 90% or more of breach plays. Best single park: 100%.
- B. One archetype: the commonest archetype (headliner/fences/shape) is rex/mixed/sprawling at 31% of public parks, mean survival 66%; 16 archetypes in all.
- C. Pareto collapse: in 4% of seeds one searched candidate was both the most valuable and the most survivable among those with IPO chance 75% or more. Mean Pareto front: 11.5 builds.
- D. Copied recipe: each of the first 50 public twist-aware builds was copied onto the same 60 fresh islands. The best one builds on 100% of them, goes public on 55%, survives 82% of plays where public, and is public and 90%-safe on 23%. The median copied build goes public on 23%.

Verdict: **no dominant build**. Rule: a dominant build exists if A is 25% or more, or B is 50% or more with 90% survival, or D is 50% or more.

| Twist-aware archetype | Public parks | Mean survival | Median valuation $M |
|---|---|---|---|
| rex/mixed/sprawling | 153 | 66% | 988 |
| rex/open/sprawling | 106 | 65% | 1014 |
| rex/open/linear | 43 | 67% | 995 |
| rex/mixed/linear | 36 | 62% | 1056 |
| raptor/mixed/sprawling | 33 | 85% | 958 |
| rex/open/compact | 32 | 60% | 1048 |
| rex/mixed/compact | 30 | 63% | 1054 |
| raptor/open/sprawling | 23 | 82% | 953 |

Many good layouts: greedy search with the layout family forced, 100 seeds. Share of seeds where each family comes within 10% of that seed's best valuation:

| Family | Within 10% of best | Best on the seed | Mean valuation $M |
|---|---|---|---|
| line | 35% | 27% | 868 |
| ring | 44% | 25% | 891 |
| cluster | 23% | 11% | 759 |
| sprawl | 51% | 37% | 965 |

Mean families within 10% of the best per seed: 1.53 of 4.

### By park shape and headliner (computed from `results-v3.json`, public parks only)

| Builder | Shape | Public parks | Clean survival | Finish | Breach minutes |
|---|---|---|---|---|---|
| greedy | linear | 80 | 29% | 79% | 41.1 |
| greedy | sprawling | 358 | 28% | 75% | 43.4 |
| greedy | compact | 57 | 25% | 77% | 39.9 |
| aware | linear | 91 | 66% | 96% | 35.0 |
| aware | sprawling | 336 | 69% | 96% | 35.9 |
| aware | compact | 70 | 64% | 95% | 33.0 |
| careful | linear | 55 | 34% | 80% | 40.6 |
| careful | sprawling | 201 | 35% | 78% | 41.6 |
| careful | compact | 35 | 40% | 83% | 38.4 |

| Builder | Public parks | Breach minutes p10 / median / p90 | Mean risk | Parks 90%+ safe | Rex on top: clean / median $M | Raptor on top: clean / median $M |
|---|---|---|---|---|---|---|
| greedy | 495 | 33.9 / 41.7 / 52.8 | 7.9 | 1% | 26% / 1136 (474) | 72% / 925 (21) |
| aware | 497 | 28.8 / 34.7 / 42.1 | 5.4 | 14% | 65% / 1008 (425) | 84% / 946 (72) |
| careful | 291 | 33.2 / 40.7 / 49.5 | 6.3 | 0% | 35% / 942 (290) | 75% / 987 (1) |

## Did the twist-aware builder find a dominant build?

**No, not under the final rules.** The test is fixed in `run.js`. A dominant build exists if any of these holds:
- **A.** 25% or more of the twist-aware builder's public parks are 90% safe.
- **B.** One archetype covers 50% or more of those parks at 90% survival.
- **D.** A copied recipe is public and 90% safe on 50% or more of 60 fresh islands.

Under v3 the readings are A 14%, B 31% (at 66% survival), and D 23%. Test C, Pareto collapse, occurred on only 4% of islands.

**Yes, under the earlier rules, and the rules were changed.** Each earlier rule set below is replayed at 500 islands with the final tuning, so the rows differ only in the named rules.

Replayed this way, only v0 trips the test. Under the tuning of the day, v1 and v2 also tripped it, through test D: the walled twin T. rex recipe reached 53% of fresh islands in calibration batch 5, and the bolt-hole recipe dominated in batch 7 (`../notes.md`).

The aware builder finds narrow recipes like those only on some islands, so a 500-island average can hide them. The exploit table below therefore replays each recipe directly, and it shows each rule change closing its recipe.

| Rules | What differs | Aware IPO first / after restart | Aware median valuation $M | Aware clean | Greedy clean | A | B (archetype, survival) | D | Dominant? |
|---|---|---|---|---|---|---|---|---|---|
| v0 | up to 4 paid hires; walls hold a T. rex; no drill; gate $1,000M | 93% / 100% | 1182 | 83% | 40% | 44% | rex/mixed/sprawling 37%, 82% | 50% | yes |
| v1 | hires cut; walls hold a T. rex; no drill; gate $1,000M | 95% / 99% | 1181 | 68% | 27% | 15% | rex/mixed/sprawling 39%, 65% | 25% | no |
| v2 | hires cut; no wall holds a T. rex; no drill; gate $1,000M | 95% / 99% | 1180 | 67% | 27% | 14% | rex/mixed/sprawling 39%, 64% | 25% | no |
| v3 | final: v2 plus the underwriters' drill; gate $850M | 93% / 99% | 992 | 68% | 28% | 14% | rex/mixed/sprawling 31%, 66% | 23% | no |

What changed, in order, and why:
1. **v0 → v1: paid bodyguards cut.** The detail is now a fixed six. With hires, the twist-aware builder bought lives. In the v0 replay, 44% of its public parks are 90% safe, and its best copied recipe is public and 90% safe on 50% of fresh islands.
2. **v1 → v2: no wall holds a T. rex.** A second T. rex behind a wall sold its full thrill at fear 4 and was never loose in the breach.
3. **v2 → v3: the underwriters' drill, and the gate retuned from $1,000M to $850M.** Response time per tile rose to 10 s at the same step and is kept in every replay. A bolt-hole bunker with a guard posted on the T. rex hid the slow response from the valuation. The drill times a response from the bunker that ignores posts, and the gate moved down because the drill lowers every valuation.
4. **Tuning and playtest fixes inside v3.** These are kept in all four replays:
   - Herbivores got more dangerous loose: triceratops 18% / 50% lethal and diplodocus 10% / 35%, with a 60% charge chance.
   - Scattered members wait farthest from the bunker first.
   - Fodder packs spawn outside their own pen.
   - Pads go only to viewing points that face loose animals.
   - The bunker-breaker never strikes underground or at a station.

## The exploit recipes, replayed under every rule set

These are the recipes the twist-aware builder found while the rules were still breakable. Each cell is public % / clean survival where public / public and 90% safe %. Each recipe is copied onto the same 60 fresh islands (seeds 300000–300059).

| Recipe | v0 | v1 | v2 | v3 (final) |
|---|---|---|---|---|
| twin T. rex, one walled, one hire | 77% / 91% / 60% | 83% / 83% / 45% | 83% / 54% / 0% | 83% / 54% / 0% |
| twin T. rex, one walled, four hires | 5% / 98% / 5% | 83% / 83% / 45% | 83% / 54% / 0% | 83% / 54% / 0% |
| twin T. rex, one walled | 52% / 88% / 30% | 52% / 88% / 30% | 52% / 61% / 0% | 50% / 62% / 0% |
| bolt hole, guard on the T. rex | 70% / 86% / 35% | 70% / 86% / 35% | 70% / 86% / 35% | 12% / 93% / 10% |

## Caveats

- **Pillar 2 is not absolute.** 14% of the twist-aware builder's public parks are 90% safe. The best copied recipe is public and safe on 23% of fresh islands. Knowledge buys clean survival (28% → 68%) for about 9% of the median valuation.
- **The careful first-timer struggles to reach the breach.** It goes public 14% of the time first try, 45% after the bridge and 58% after one restart. The greedy unspoiled player reaches 85% / 95% / 99%.
- **The scripted breach player is a floor, not a human.** It fetches the nearest member first, fixes the nearest breakage first, and ignores the growl warning.
- **Many good layouts is only partly met.** 1.53 of 4 layout families come within 10% of each island's best valuation.
- **The sim's builder places parts constructively from a genome.** It uses layout families, anchors, a shortest-path route and greedy station cover. A human places freely, so shape spreads are a lower bound on variety.

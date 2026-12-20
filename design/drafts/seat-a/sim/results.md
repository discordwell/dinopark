# Simulation results

Every number here comes from the files in `sim/out/`, written by the commands below.
The final run is run C: 500 seeded runs for each builder on the rules in `design.md`.
Runs A and B are kept in `sim/out/runA-*` and `sim/out/runB-*` because section 5 cites them.

## 0. How to run it

Plain Node 18 or later (tested on v24), no install. From this folder:

```
node sim/run.mjs 500 8            # 500 runs x 4 builders on 8 workers, about 13 minutes
node sim/levers.mjs sim/out/records-500.json 100
node sim/freelunch.mjs sim/out/records-500.json 40
node sim/examples.mjs > sim/out/examples.md     # the parks and levels of design.md 4 and 5
node sim/playtest.mjs 0.5 12                    # beat traces for design.md 6
```

`run.mjs` writes `sim/out/run-500.txt` (the three tables below), `records-500.json` (one
record per run) and `summary-500.json`. Run `i` draws map seed `hash(20261216, i)`, so
every run can be replayed alone.

## 1. What is modelled

- **Site.** A 30-by-20 grid of 50 m cells, with one river, two ridges and four forest
  patches drawn from the map seed.
- **Builder.** `sim/park.mjs` turns a genome into a `ParkState` and enforces every
  placement rule:
  - pens may not touch;
  - decks stand at the fence;
  - the walk is a shortest path through the viewing points in the chosen order;
  - stations are added until every walk cell is within 500 m along the paths;
  - the strongpoint stands 500 m from the bunker;
  - the budget, the seed round and the demo gate are checked.
- **Ratings.** `sim/ratings.mjs` computes moments, thrill, fear, appeal, guests,
  revenue, operating cost, the multiple and the valuation, using rules 12 to 29.
- **Operations.** Six days of breach rolls, each answered stun or lethal, with incidents,
  kills, injured members and the bridge round (rules 39 to 45). The "unspoiled" console
  policy stuns whenever stunning is worth more in valuation. The "prepared" policy
  always shoots a strength-3 animal.
- **Generator.** `generateBreachLevel(park, risk, seed)` in `sim/level.mjs` is a pure
  function (rules 46 to 51).
- **Breach.** `sim/breach.mjs` holds the scripted player. It plans a threat-weighted
  route through the relays, detours to stations when the next leg needs more rounds
  than it carries, and plays every fight, territory crossing, headline visit, save and
  reload (rules 52 to 57).
- **Player skill.** Skill moves pack lethality and the large-animal evade chance.
  "Mixed skill" draws skill from a triangular distribution on 0.3 to 0.7.
- **Scoring.** Every park is scored on 200 breach seeds of mixed skill. It is scored
  again at fixed skills 0.3, 0.5 and 0.7 on 100 seeds each.
- **Survival.** Survival is the share of breaches finished without a single death of
  the player. Reloads end that run's clean survival.

The four builders:

| Builder | What it does |
|---|---|
| Random | Draws a legal park at random: 2 to 6 exhibits, random tiers, views, order, buildings and risky acts. It re-rolls only the part a rule rejects. |
| Greedy | Hill-climbs on expected IPO valuation: 3 restarts of 250 steps, then a polish. It knows nothing about the breach and plays the unspoiled console. |
| Twist-aware | Starts from the greedy park and hill-climbs on breach survival over 20 search seeds, subject to expected IPO valuation at least 1.05 times the gate (300 steps). It plays the prepared console. |
| Prepared | Starts from both and maximizes expected payout, which is valuation times founder share. This is the player who wants money and knows the twist. |

The brief asks for three builders. The fourth, prepared, is there because "survive
best" is not what a real second-time player wants. It is reported alongside the others
and is not used in place of any of them.

## 2. Main results (run C, final rules)

IPO gate $600M, 500 runs per builder, base seed 20261216, 764 s on 8 cores.

| Builder | Reach IPO | Valuation at IPO, median (p10 to p90) | Breach survival | Contain | Mean payout | Park shapes |
|---|---|---|---|---|---|---|
| Random | 0% | none reach it (median of all parks $31M, best $226M) | 99% if breached anyway | n/a | $0 | linear 58%, hub 18%, loop 15%, sprawl 8% |
| Greedy | 94% | $834M ($661M to $1,096M) | 64% | 25% | $346M | linear 38%, hub 31%, loop 27%, sprawl 4% |
| Twist-aware | 98% | $717M ($644M to $834M) | 77% | 36% | $382M | linear 37%, loop 31%, hub 28%, sprawl 4% |
| Prepared | 99% | $745M ($651M to $911M) | 76% | 35% | $402M | linear 34%, loop 33%, hub 29%, sprawl 4% |

| Builder | Survival at skill 0.3 / 0.5 / 0.7 | Survival across maps p10 / median / p90 | Finish within 3 reloads | Breach minutes, mean (p10 to p90) | Exhibits | Stations | Mean fence tier | Risk |
|---|---|---|---|---|---|---|---|---|
| Greedy | 47% / 64% / 79% | 41% / 67% / 82% | 90% | 33.7 (29 to 39) | 3.3 | 1.9 | 1.24 | 61 |
| Twist-aware | 61% / 78% / 90% | 68% / 78% / 85% | 95% | 32.8 (29 to 37) | 3.3 | 2.1 | 1.26 | 58 |
| Prepared | 60% / 76% / 89% | 67% / 78% / 85% | 95% | 32.9 (29 to 37) | 3.3 | 2.1 | 1.27 | 57 |

Further measurements from `records-500.json`:

- **Park shapes.** Shapes are classified by the walk's geometry: elongation of at least
  2.5 is linear, a bounding box of at least 45% of the site is sprawl, backtracking of
  at least 40% is hub, and anything else is a loop. Bounding-box share, median (p10 to
  p90): greedy 27% (16% to 45%), twist-aware 27% (16% to 44%), random 32% (15% to 54%).
  The twist-aware park keeps the greedy park's shape on 74% of maps.
- **Headline species.**
  - Greedy: velociraptor 38%, tyrannosaurus 36%, spinosaurus 19%, dilophosaurus 7%.
  - Twist-aware: within 2 points of greedy for every species. It keeps the greedy
    headline on 94% of maps.
  - Random: the dilophosaurus leads at 34%.
- **Species mixes.** Greedy parks use 87 distinct species sets and twist-aware parks
  use 80. The most common twist-aware set covers 6% of parks.
- **Bridge round.**
  - Greedy: 9% of parks need it, and 4% reach the IPO through it.
  - Twist-aware: 7% need it, and 5% reach the IPO through it.
  - The builders do not rebuild in the bridge round (a player may), so these IPO shares
    are a floor.
- **Breach length.** Only 1% of breaches run under 25 minutes. Over 40 minutes: greedy
  7%, twist-aware 3%. The generator's estimate averages 25 minutes against 33 measured.
  The estimate leaves out detours to stations and reloads.
- **Breach contents.** Greedy breaches average 9.9 packs, 4.6 relays and 2.9 loose
  animals. Twist-aware breaches average 8.8 packs.
- **Keeper tunnels.** 0.9 per greedy park. This is the measurement behind cutting them
  first.

## 3. Dominance tests

The question is whether a player who knows the twist can build a park that is both
rich and safe. The brief asks for a plain verdict, so the threshold for each test was
set before run C:

| Test | Dominant if | Run C | Verdict |
|---|---|---|---|
| Twist-aware parks that reach the IPO and survive 90% or more, mixed skill | more than 10% of maps | 1 of 471 maps (0.2%) | pass |
| Same at median skill 0.5 | more than 10% of maps | 3% | pass |
| Twist-aware valuation over greedy valuation, median | above 0.95 with a survival gain of 10 points or more | 0.89, gain 13.4 points (per map p10 / median / p90: -2 / +9 / +36) | pass |
| Maps where twist-aware keeps 90% of greedy valuation and gains 5 points or more | more than 50% | 18% | pass |
| Prepared builder's most common headline species | more than 60% | 38% (velociraptor) | pass |
| Prepared builder's most common park shape | more than 60% | 34% (linear) | pass |
| Most common twist-aware species set | more than 60% | 6% | pass |
| Prepared payout over greedy payout, median | (reported, not a test) | 1.06 | |
| Free geometry: mean survival gain at 97% of valuation, same content | more than 8 points | 2.6 points (section 4) | pass |
| Best lever, survival points per 10% of valuation | more than 15 | 9.6, the bolt-hole bunker, which buys 0.7 points (section 4) | pass |

**No dominant build was found in the final rules.**

- **What knowing the twist buys.** About 13 points of survival for about 11% of
  valuation. Containing more often lifts mean founder share from 44% to 54%. The net
  is a 6% higher median payout.
- **Where the twist-aware search falls short.** It never reaches 90% survival on more
  than a sliver of maps.
- **What it does not change.** The species and shapes stay the greedy builder's. The
  danger the investors pay for is the danger that walks into the bunker.

## 4. Levers and free lunch

`levers.mjs` takes 100 greedy parks, pulls one safety lever at a time, ignores the
budget, and measures the lever against 200 breach seeds. The lever's cost shows as the
change in expected IPO valuation, and its gain as the change in survival.

| Lever | Parks | Valuation change, mean | Survival change, mean (points) | Points per 10% of valuation |
|---|---|---|---|---|
| lethal on strength 3 in operations | 100 | -1.8% | 0.7 | 4.0 |
| bolt-hole bunker | 100 | -0.8% | 0.7 | 9.6 |
| no risky acts | 100 | -23.5% | 19.9 | 8.5 |
| one more station | 100 | -4.7% | 1.8 | 3.8 |
| fences up one tier | 95 | -8.4% | 5.6 | 6.7 |
| views pulled back | 32 | -79.0% | 20.4 | 2.6 |
| tamer headline | 99 | -23.2% | 9.2 | 4.0 |

What each lever does to the greedy park:

- **Lethal on strength 3 in operations.** The prepared console policy. The T. rex and
  spinosaurus are shot, never stunned.
- **Bolt-hole bunker.** The bunker moves to the nearest legal cell at least 7 cells
  from every predator pen.
- **No risky acts.** No inspections, no errands, no test ride.
- **One more station.** One more station, at the first legal cell beside the walk.
- **Fences up one tier.** Every pen's fence goes up one tier, where it can.
- **Views pulled back.** Every deck and glass tunnel becomes a platform, and every
  viewing point stands at least one cell from the fence. Only 32 parks stay legal.
- **Tamer headline.** The headline species is swapped one step down the menace ladder.

Every lever costs valuation, and none buys survival at a rate above 10 points per 10%
of valuation. The cheapest per point is the bolt-hole bunker, but it buys under one
point. The largest single lever is giving up the risky acts: 19.9 points for 23.5% of
valuation, which drops a typical $834M park to about $640M, close to the gate. The
twist-aware builder mixes partial versions of these and lands at 13.4 points for 11%.

`freelunch.mjs` starts from 40 greedy parks and searches only moves that leave content
alone:

- bunker, strongpoint, lab and station positions;
- walk order;
- one-cell pen nudges;
- viewing-point sides.

Each move must keep valuation at 97% or more and keep the same station count. The
gain is measured on 200 fresh seeds.

Over 40 maps the free survival gain is 2.6 points mean, 2.5 median and 9.5 at p90, at 98.9%
of valuation [M]. Before change 5 in section 5 the same search found 11.7 points.

## 5. What the simulation made me change

Each row is a rules version, the measurement that condemned it, and the change.
Batches of 40 runs were used for quick checks and 500 for the reported runs.
"Greedy / twist" is mean breach survival.

| # | Version | Measured | Change |
|---|---|---|---|
| 1 | Station guards counted as detail lives; the cull scaled with the bunker distance | On map 0 the twist-aware park kept greedy content at the same valuation ($684M against $686M) and raised survival from 47% to 89% by putting a station next to the bunker. That is dominant. | Stations became ammunition and saves only. The detail is the five people you start with. |
| 2 | Coverage measured in straight lines | One station covered most parks, so stations were not a choice | Coverage is measured along the walk and service roads (rule 30) |
| 3 | Scattered members waited where the risky act happened | 40 runs: greedy / twist 49% / 71%, value ratio 0.92, rich-and-safe on 62% of maps. Survival correlated -0.69 with packs fought before the scattered members were found, so it hinged on layout trivia. | Every pack waits at a relay. Scattered members rejoin at relays 1 and 2 (rule 47). The lab is not a relay. The cull is fixed at one. The bunker's distance prices operations (rule 42). |
| 4 | Detail of 5 with low lethality | 40 runs: 73% / 89%, value ratio 0.97, twist-aware at 90% or more on 54% of maps | Raised pack lethality |
| 5 | Free-lunch search after change 3 | Geometry alone bought 11.7 points, then 7.3 after the fixes. By category: bunker 9.9, lab 7.7, strongpoint 6.3, pen 6.1, view 4.6, station 1.0, order 0.1. The forward-bunker risky act let players buy risk score with bunker placement. | Removed the forward-bunker risk. Free geometry fell to 4.2 points mean (median 4.5, p90 14.5) at 98.1% of valuation. |
| 6 | Run A (500 runs) | Greedy 92% IPO, $837M, 61% survival. Twist-aware 97%, $711M, 78%. Twist-aware at 90% on 1% of maps. | None. This was the first passing run. |
| 7 | Paper playtest 1 | The headline at 50% per relay repeated the boss beat two or three times. At 0.21 minutes per cell the breach ran 21 minutes. | The headline comes at relays 2 and last (rule 52). The pace is 0.3 minutes per cell. The player no longer stacks two station stops. |
| 8 | Gate $450M with change 7 | Twist-aware at 90% on 36% of maps: dominant | Kept the gate at $600M |
| 9 | Gate $600M with change 7 | Twist-aware at 90% on 11% of maps | Pack lethality base 0.10 to 0.13, fodder save death 60% to 65%. Retest: 0%. |
| 10 | The careful persona at $600M | Reached $449M | Added the bridge round: $20M, a rebuild and three days (rule 45). The owner's "if it sucks too much you can try again." |
| 11 | Run B (500 runs) | Greedy 94%, $834M, 60%. Twist-aware 98%, $712M, 77%. 0% of maps at 90%. Gain 17.0 points at ratio 0.88. | None |
| 12 | Paper playtest 2 (`playtest.mjs`) | The scripted player used each station once, ran dry at the thrill-seeker's finale relay and reloaded 15 minutes back. | The player returns to a station when the next leg needs more rounds than it carries. On that park survival went from 37% to 50% and minutes from 42 to 33. Run C is the result. |

Run C against run B: greedy survival rose 4 points (60% to 64%), twist-aware stayed at
77%, and the gain fell from 17.0 to 13.4 points. The smarter player helps careless parks
most, which narrows the gap that knowing the twist opens.

## 6. Limits

- **Abstract fights.** A fight is one roll with a lethality that depends on skill and
  rounds. Real aiming, cover and sound are not modelled. The skill range 0.3 to 0.7 is
  a guess [J] until human playtests calibrate it.
- **Sim parks are small.** The builders find 3.3 exhibits per park on a $130M budget,
  because the multiple rewards one close headline more than a long walk. A human may
  build bigger and lower-rated parks. The random builder's parks (2.5 exhibits, 3.8
  stations) never reach the gate.
- **Sim builders do not rebuild after a missed IPO.** The careful first-timer in
  `examples.md` does, and reaches $778M.
- **Twist-aware search budget.** The search uses 20 search seeds and 300 steps. A
  longer search on the example map (400 steps, in `examples.mjs`) reached 83%. A
  stronger optimizer could find more. Risk 3 in `design.md` is the guard against that.

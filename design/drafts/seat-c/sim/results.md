# Seat C simulation results

Every number in this file is measured by the simulation unless it is marked (d)
for derived. The rule constants themselves are judgment, and `rules.js` holds
them all.

## Verdict

**On the final rules (v19, 500 seeds x 200 trials), the twist-aware builder did
not find a dominant build.** All three tests pass. Test A passes on 4 of 500
seeds (0.8%, against a 5% limit), test B has a median valuation ratio of 0.73
(limit 0.90), and test C's top archetype is 39.4% of picks (limit 60%).

**On the first rules (v1), it did find a dominant build:** test A passed on 200
of 500 seeds (40%). The rules changed eighteen times between v1 and v19; the
table at the end of this file lists every change.

| Builder (v19, 500 seeds) | Reach IPO | Valuation median (p10-p90) | Clean breach survival, given IPO | Finished within 3 reloads | Shapes: compact / linear / sprawling |
|---|---|---|---|---|---|
| Random | 0.5% | $460M (103-925) | 24.7% | 81.6% | 20.4% / 23.8% / 55.8% |
| Greedy | 100.0% | $2,609M (2,244-3,042) | 17.4% | 71.6% | 0.4% / 22.4% / 77.2% |
| Twist-aware | 97.5% | $1,881M (1,685-2,220) | 66.4% | 98.8% | 1.6% / 24.0% / 74.4% |
| Careful (extra) | 53.2% | $1,511M (1,246-1,912) | 33.4% | 83.8% | 1.0% / 22.6% / 76.4% |

The random builder reaches the IPO in 0.5% of trials, so its survival figure
comes from 462 breaches on only 6 of 500 seeds. The full table's "Survive if
breached anyway" column (54.0% for random) plays the breach after every trial,
whether or not the park went public.

## How to reproduce

```
cd sim
node seatc-run.js v19 500 200   # the final run: 1,352 s on 8 shared cores; writes out/v19.json and out/v19.md
node extras.js v19 60           # operations, bridge round, the empty-gun beat
node examples.js v19 3 200      # the example parks and levels in design.md, sections 4 to 6
node seatc-run.js v1 500 200    # the first rules, where the twist-aware builder found a dominant build
```

The simulation needs plain Node, with no install. Every seed is deterministic,
and the same seed and rules give the same tables.

## What is simulated

- **The builder.** Every rule from 1 to 29 in design.md: the island, the offer,
  pens with fences and viewing points, the route through the pen order, the
  stations the regulation needs, tunnels, the bunker and the strongpoint, the
  budget, and the ratings.
- **Operations.** Three seasons of incidents, hidden faults, response times,
  injuries, stun or lethal (whichever is cheaper), reputation, and the
  valuation. The IPO line is $1,500M, and the contain line is $2,000M.
- **The breach.** `generateBreachLevel` and a scripted player, `playBreach`. The
  player plans with Dijkstra over danger-weighted squares and walks to the
  nearest useful target: a keeper room, a waiting member, or a locker when it
  is low. It rolls every encounter, fights, uses darts, saves and reloads, and
  plays the contain fight whenever it is offered.
- **Not simulated:** the bridge round (estimated, marked d), the live console
  view, the harmless signs (rule 66), and any human skill.

## The builders

| Builder | What it does |
|---|---|
| Random | The first valid random park: 3 to 6 pens, random fences, views, walk-ins, tunnels, bunker, strongpoint and VIP tour. |
| Greedy | Maximises mean valuation over 8 operations rolls, with no knowledge of the breach: 4 restarts x 250 hill-climbing steps. It stands in for the thrill-seeker. |
| Twist-aware | Maximises P(reach the IPO and survive the breach) over 20 trial seeds, with valuation as a tie-break. It starts from its own greedy park, a fortress version of that park (predators moated, everything else walled, no risk, bunker far away) and 3 random parks, and climbs each for 400 steps. |
| Careful (extra) | Greedy under a first-timer's constraints: no Decks, a Wall or Moat on every animal of Danger 5 or more, Fear of 8 or less, a walk into the seed pen only, and no VIP tour. |

The searches use trial seeds 100000 and up. The final numbers use trials 1 to
200 for every pick, so no builder is scored on the rolls it searched.

## Dominance tests

These tests were fixed before the first run. The twist-aware builder found a
dominant build if any one of them holds:

- **A. Safe and sufficient:** on 5% of seeds or more, its pick reaches the IPO
  in at least 95% of trials and survives at least 90% of breaches.
- **B. No price for knowing:** its median valuation is at least 90% of the
  greedy valuation on the same seed.
- **C. One answer:** one archetype (shape and headliner) makes up at least 60%
  of its picks.

Shapes are classified as follows. A park is compact if its bounding box covers
less than 30% of the island. Otherwise it is linear if its long axis is at
least twice its short axis, and sprawling if not.

## Final rules, v19: 500 seeds x 200 operations-and-breach trials per pick

IPO line $1500M. Contain line $2000M. All numbers below are measured by the simulation.

| Builder | Valid | Reach IPO | Valuation median (p10-p90) $M | Survive breach, given IPO | IPO and survive | Survive if breached anyway | Contain offered | Contained | Breach min | Route seen | Detail at start | Lethal saves |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 500/500 | 0.5% | 460 (103-925) | 24.7% | 0.1% | 54.0% | 0.0% | 0.0% | 44.4 | 58.1% | 2.50 | 2.40 |
| Greedy (valuation, no breach knowledge) | 500/500 | 100.0% | 2609 (2244-3042) | 17.4% | 17.4% | 17.4% | 96.1% | 52.6% | 48.0 | 49.1% | 1.00 | 2.54 |
| Twist-aware (max P(IPO and survive)) | 500/500 | 97.5% | 1881 (1685-2220) | 66.4% | 64.7% | 66.5% | 33.4% | 23.2% | 35.6 | 36.7% | 1.18 | 1.87 |
| Careful first-timer (extra) | 500/500 | 53.2% | 1511 (1246-1912) | 33.4% | 17.7% | 34.7% | 11.6% | 6.1% | 39.9 | 50.3% | 3.00 | 2.21 |

Winnability with reloads (a death reloads at the last station touched, with the state you had there):

| Builder | Mean reloads per breach | Finished within 3 reloads | Play minutes incl. reloads |
|---|---|---|---|
| Random | 1.96 | 81.6% | 57.7 |
| Greedy (valuation, no breach knowledge) | 2.86 | 71.6% | 63.0 |
| Twist-aware (max P(IPO and survive)) | 0.50 | 98.8% | 38.0 |
| Careful first-timer (extra) | 1.88 | 83.8% | 51.5 |

### Park shapes and choices

| Builder | Compact | Linear | Sprawling | Pens | Route tiles | Stations | Tunnels | Risk | Wire / Wall / Moat | Overlook / Rail / Deck | Headliners |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 20.4% | 23.8% | 55.8% | 3.5 | 51 | 2.1 | 0.20 | 1.26 | 36.0% / 31.7% / 32.3% | 35.5% / 30.9% / 33.7% | raptor 29.2%, allo 20.8%, rex 20.4%, dilo 18.8%, trike 6.6%, compy 4.2% |
| Greedy (valuation, no breach knowledge) | 0.4% | 22.4% | 77.2% | 5.5 | 76 | 1.9 | 1.39 | 6.86 | 70.7% / 23.2% / 6.1% | 29.3% / 37.3% / 33.4% | rex 54.0%, allo 32.6%, raptor 12.8%, dilo 0.6% |
| Twist-aware (max P(IPO and survive)) | 1.6% | 24.0% | 74.4% | 4.8 | 67 | 2.4 | 1.67 | 5.02 | 61.4% / 33.3% / 5.3% | 28.0% / 38.3% / 33.7% | rex 54.2%, allo 30.6%, raptor 14.8%, dilo 0.4% |
| Careful first-timer (extra) | 1.0% | 22.6% | 76.4% | 4.7 | 68 | 1.8 | 0.90 | 1.00 | 25.1% / 67.5% / 7.4% | 12.1% / 87.9% / 0.0% | rex 61.8%, allo 26.8%, raptor 10.8%, dilo 0.6% |

### Dominance tests (twist-aware picks)

| Test | Rule | Measured | Verdict |
|---|---|---|---|
| A. Safe and sufficient | a pick reaches the IPO in at least 95% of trials and survives at least 90% of breaches, on 5% of seeds or more | 4 of 500 seeds (0.8%) | pass |
| B. No price for knowing | median twist-aware valuation is at least 90% of the greedy valuation on the same seed | median ratio 0.73 | pass |
| C. One answer | one archetype (shape + headliner) is at least 60% of picks | top: sprawling + rex at 39.4% | pass |

**Verdict for v19: the twist-aware builder did not find a dominant build.**

Top archetypes: sprawling + rex 39.4%; sprawling + allo 22.8%; linear + rex 13.8%; sprawling + raptor 11.8%; linear + allo 7.4%; linear + raptor 2.8%.

| Twist-aware sub-choice | Share of picks | Greedy share |
|---|---|---|
| headliner behind a moat | 1.4% | 1.4% |
| every pen walled or moated | 0.4% | 0.0% |
| no Decks | 1.8% | 1.4% |
| zero risk | 0.0% | 0.0% |
| bunker 800 m or more from the headliner | 21.8% | 24.8% |
| at least one tunnel | 94.6% | 91.6% |
| more stations than the greedy pick | 41.8% | 0.0% |

| Valuation band (x IPO line) | Seeds where search reached it | Best survival found there, mean over those seeds |
|---|---|---|
| 1.00-1.25 | 500 | 86.9% |
| 1.25-1.50 | 499 | 76.3% |
| 1.50-2.00 | 428 | 54.7% |
| 2.00+ | 27 | 35.7% |

### Extra measurements (`extras.js`): 500 seeds x 60 trials per pick

| Builder | Incidents per operations | Lethal is the cheaper call | Mean reputation | IPO, first attempt | IPO within the bridge round (d) |
|---|---|---|---|---|---|
| Greedy | 2.65 | 36.1% | 0.883 | 100.0% | 100.0% |
| Careful | 1.83 | 26.2% | 0.927 | 53.2% | 62.0% |
| Twist-aware | 2.19 | 33.7% | 0.906 | 97.5% | 99.8% |

The bridge-round column is derived: 1 - (1 - p)^2 per seed, where p is the measured first-attempt IPO share, assuming the second window is independent and the park is unchanged.

| Builder | First lethal hit lands with empty guns, rules v19 | Same parks and rules without the keeper-room locker |
|---|---|---|
| Greedy | 14.9% | 32.5% |
| Careful | 15.4% | 33.9% |
| Twist-aware | 6.4% | 21.3% |

## The first rules, v1: 500 seeds x 200 trials

IPO line $1500M. Contain line $2000M. All numbers below are measured by the simulation.

| Builder | Valid | Reach IPO | Valuation median (p10-p90) $M | Survive breach, given IPO | IPO and survive | Survive if breached anyway | Contain offered | Contained | Breach min | Route seen | Detail at start | Lethal saves |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 500/500 | 0.2% | 309 (34-697) | 49.5% | 0.1% | 73.0% | 0.0% | 0.0% | 37.1 | 53.4% | 0.00 | 0.51 |
| Greedy (valuation, no breach knowledge) | 500/500 | 99.8% | 2393 (2007-2846) | 24.8% | 24.8% | 24.8% | 88.0% | 16.5% | 34.9 | 40.3% | 0.00 | 1.38 |
| Twist-aware (max P(IPO and survive)) | 500/500 | 99.5% | 2015 (1733-2372) | 86.9% | 86.5% | 86.9% | 53.2% | 41.3% | 31.8 | 36.5% | 0.08 | 1.30 |
| Careful first-timer (extra) | 500/500 | 51.2% | 1516 (1214-1901) | 49.8% | 25.5% | 53.8% | 11.0% | 3.4% | 31.1 | 42.4% | 0.27 | 0.59 |

**Shapes and choices, v1**

| Builder | Compact | Linear | Sprawling | Pens | Route tiles | Stations | Tunnels | Risk | Wire / Wall / Moat | Overlook / Rail / Deck | Headliners |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Random | 20.2% | 23.6% | 56.2% | 3.5 | 51 | 2.1 | 0.20 | 1.25 | 35.9% / 31.8% / 32.3% | 35.5% / 30.6% / 33.9% | raptor 29.0%, rex 20.8%, allo 20.8%, dilo 18.8%, trike 6.4%, compy 4.2% |
| Greedy (valuation, no breach knowledge) | 0.6% | 24.2% | 75.2% | 5.6 | 77 | 1.9 | 0.94 | 6.85 | 75.0% / 20.5% / 4.5% | 24.3% / 43.7% / 31.9% | rex 40.4%, allo 29.6%, raptor 23.6%, dilo 6.2%, trike 0.2% |
| Twist-aware (max P(IPO and survive)) | 0.4% | 24.4% | 75.2% | 5.2 | 72 | 2.2 | 1.33 | 5.39 | 73.0% / 23.0% / 4.0% | 24.2% / 45.5% / 30.2% | rex 36.2%, allo 30.6%, raptor 22.2%, dilo 8.6%, trike 2.2%, compy 0.2% |
| Careful first-timer (extra) | 0.2% | 24.6% | 75.2% | 4.8 | 72 | 1.9 | 0.54 | 1.00 | 40.2% / 53.4% / 6.4% | 14.1% / 85.9% / 0.0% | rex 49.6%, allo 26.0%, raptor 21.2%, dilo 2.8%, trike 0.4% |

**Dominance tests, v1**

| Test | Rule | Measured | Verdict |
|---|---|---|---|
| A. Safe and sufficient | a pick reaches the IPO in at least 95% of trials and survives at least 90% of breaches, on 5% of seeds or more | 200 of 500 seeds (40.0%) | DOMINANT |
| B. No price for knowing | median twist-aware valuation is at least 90% of the greedy valuation on the same seed | median ratio 0.85 | pass |
| C. One answer | one archetype (shape + headliner) is at least 60% of picks | top: sprawling + rex at 26.2% | pass |

**Verdict for v1: the twist-aware builder FOUND a dominant build.**

In v1 the members posted on risky errands missed the cull, so the twist-aware builder took enough risk to post every member away from the bunker, and it never walked into its own headliner's pen. The cull killed nobody it needed.

## What changed, and why

Each version was checked on 24 seeds x 100 trials unless noted. "Twist" is the
twist-aware builder's clean survival given the IPO, and "A" is the number of
seeds that pass test A. `rules.js` gives each change in full.

| Version | Change | Why (from the previous version's run) | Twist | A | Greedy survival / reloads | Careful survival |
|---|---|---|---|---|---|---|
| v1 (500 seeds) | First rules | | 86.9% | 200/500 | 24.8% | 49.8% |
| v2 | The cull kills wherever members are; detail fixed at 6; every pen breaks | Posted members dodged the cull; greedy hired 2 | 90.2% | 16/24 | 15.5% | 71.3% |
| v3 | Threats x2, lockers 12, one member always stays with you | 1 to 2.4 lethal hits a breach; ammo never ran out | 81.5% | 7/24 | 1.1% | 16.0% |
| v4 | Cull set by the headliner; bunker distance moves to operations response | Bolt-hole bunkers cut the cull for free | 84.3% | 10/24 | 12.1% | 40.7% |
| v5 | Fear is the average scare, not the maximum | One headliner carried Fear for tame parks | 83.7% | 8/24 | 7.6% | 37.9% |
| v6 | Tunnels carry their pens' animals; stalker base rate; scatter per 2 risk | Tunnels were stalker-proof corridors | 68.8% | 1/24 | 1.7% | 31.4% |
| v7 | Spectacle follows Danger; habituation x1.25; reloads measured | A Brachiosaurus Deck park survived 93% | 66.7% | 1/24 | 8.9% / 11.2 | 34.8% |
| v8 | Softer carcass and gunfire, lockers 18 | 11 reloads for the thrill-seeker | 77.5% | 3/24 | 14.3% / 7.8 | 45.1% |
| v9 | A member waits if you reload alone; lockers back to 12 | Reloads repeated the same death | 75.5% | 2/24 | 12.3% / 8.7 | 40.8% |
| v10 | Fodder attacks capped at 15% per 50 m; empty-gun fights land 45% | Stacked packs meant an attack every two squares | 79.6% | 4/24 | 22.8% / 3.9 | 58.9% |
| v11 | Home animals ambush once; the cull becomes a species number | Walls made small predators vanish; Allosaurus bought a life | 70.3% | 0/24 | 16.1% / 5.6 | 41.1% |
| v12 | Every encounter capped at 15% per 50 m | The thrill-seeker met everything at once | 75.1% | 1/24 | 21.3% / 4.6 | 46.6% |
| v13 | Stalker base 1.5% | Test A on the edge | 73.8% | 0/24 | 19.3% / 5.1 | 44.4% |
| v14 | Restored keeper rooms save the game | 97-minute breaches with reloads | 73.8% | 0/24 | 19.3% / 3.0 | 44.4% |
| v15 | Staff locker of 6 shells per keeper room (paper playtest) | Empty-gun first hits in 31% of thrill-seeker breaches; a 12-shell bunker locker failed A on 2/24 | 81.0% | 3/24 | 28.4% / 2.2 | 58.1% |
| v16 | Stalker base 1.8% | v15 failed test A | 75.5% | 0/24 | 24.1% / 2.4 | 53.9% |
| v17 (96 seeds) | A kill costs 2.5 reputation; an injury 0.6, not 1 | The scripted operator chose lethal at 100% of incidents | 74.6% | 7/96 | 24.7% / 2.2 | 41.3% |
| v18 (96 seeds) | Velociraptor and Dilophosaurus cull 3; stalker base 2.0% | Test A failed on 7/96; 5 of the 7 had raptor or Dilophosaurus headliners | 70.7% | 4/96 | 21.9% / 2.4 | 37.3% |
| v19 (96 seeds) | Dilophosaurus hits land 14%, Compsognathus 7% | Test A thin at 4/96; twist parks were 27% Dilophosaurus | 66.1% | 1/96 | 19.9% / 2.6 | 35.6% |
| v19 (500 seeds, final) | none | | 66.4% | 4/500 | 17.4% / 2.9 | 33.4% |

There are two lessons. First, one difficulty dial cannot both hold the safest
park that reaches the IPO under 90% and keep the thrill-seeker's breach
playable. What worked was to compress the dangerous top (the encounter cap,
softer carcasses and gunfire), to lift the floor where only quiet parks feel it
(the stalker's base rate, home ambushes, tunnels that carry their pens, the
cull), and to move winnability into reloads, which do not change clean
survival. Second, a change made for one reason moves the twist-aware builder.
Both v15 (a fix for the paper playtest) and v17 (a fix for operations) reopened
test A, and each needed a breach change to close it again.

## Caveats

- The twist-aware search is a hill climb on 20 trial seeds. On the same seed,
  its survival moves by up to ten points between rule versions from search
  noise alone, which is why test A was checked on 96 seeds before the final
  run. A stronger search could find builds this one misses. The frontier table
  above shows the best survival the search saw in each valuation band, as an
  upper bound on what it found.
- Clean survival assumes the scripted player's skill. Risk 3 in design.md
  covers how to recalibrate it against people.
- The careful builder is a stand-in for a first-time player, not a model of
  one. It never adds a Deck to reach the IPO line, and a person would.

# Changes the merged simulation asks of `docs/design/01-mechanics.md`

2026-12-17. Written by the merged simulation (`sim/`). It does not edit the mechanics document. Each row names the
rule or table, the value in the document, the value the simulation now runs, and the measurement behind it.

Runs, all under `/tmp/dinopark-sim/`:

- **r0**: the document's numbers, 500 maps.
- **r1**: tuning round 1, 100 maps.
- **r2**: tuning round 2, 100 maps.
- **final**: tuning round 3, 500 maps. It uses the r2 numbers plus one stale constant fixed (row 10).

The proxy sweeps between rounds use `exp/exp3.mjs`, which reruns the twist-aware search at 3x on 40 maps of r0. They
are logged in `.audit/sim-notes.md`.

## Number changes

| # | Rule or table | Old | New | Measurement |
|---|---|---|---|---|
| 1 | Rule 60, table 3.1: contain line | $850M | $1,200M | r0: the median greedy IPO is $1,187M, and 94% of greedy parks pass $850M. R6 wants about half. At $1,200M, 42% pass (r1, r2) and 42% pass in the final run (500 maps). |
| 2 | Rule 55, table 3.4: a member is injured stunning a strength-3 animal | 30% | 15% | r0: the "lethal on strength 3" lever buys 3.1 survival points for 1.3% of valuation, 24.2 points per 10%. That fails test 2. Most of the gain is the member who is not injured. At 15% it buys 9.9 (r1), 10.4 (r2) and 10.3 (final) points per 10%. |
| 3 | Rule 63, table 3.7: the cull | the headline's strength, less 1 for a bolt hole | the headline's strength plus 1, at most 3, less 1 for a bolt hole | r0: the dominant copied recipe is a dilophosaurus headline with a triceratops and a stegosaurus. Its cull is 1, and it is public and 90% safe on 72% of fresh maps (test 4 fails). The twist-aware edge is mostly lives: a raptor culls 2 and a T. rex culls 3. Without the cap of 3, a T. rex culls 4 and the greedy park leaves with its companion only: the proxy's greedy within-3 falls to 0.64 to 0.74. With the change, the best recipe is public and 90% safe on 25% of fresh maps in r2 (test 4 passes, at the bar), and 45% in the final run (test 4 fails; see "What the final run adds"). Per R4, the companion is unchanged. |
| 4 | Rule 67 and rule 83, table 3.7: rounds at the start and after a station | 12 and 24 | 18 and 36 | The greedy tail (r0, maps 33, 16 and 22) is a first relay holding three to six packs before any station: compies, two hungry raptor packs of strength 3 and a hunting pack. That needs 30 rounds. With 12 rounds the player fires dry, at 65% lethal a fight, and reloads 5 to 17 times. On the proxy, 18/36 moves greedy within-3 from 0.69 to 0.74 and the twist median by +0.00. |
| 5 | Rule 78, table 3.7: crowd packs | one per $150M of IPO valuation | one per $150M, at most 3 | r0: greedy parks carry 13.6 packs to the twist-aware 9.4, and the feeding site causes 44% of greedy deaths. On the proxy, a cap of 5 lifts greedy within-3 from 0.69 to 0.84 and leaves the twist median at 0.80. Cost, seen in r1: a cap lets the twist search go richer (valuation over greedy 0.64 to 0.73). With the cull change and the lab change, r2 holds it at 0.68. |
| 6 | Table 3.7: lab hatchery packs | 2 | 3 | This raises the floor of danger that no build avoids. Proxy: twist 3x median 0.69 to 0.75 together with row 7, and greedy within-3 0.81 to 0.86. Cost: hatchery packs carry no builder cause, so greedy deaths with a cause fall from 84% (r1) to 79% (r2), under R14's 80%. |
| 7 | Rule 84, table 3.7: a member dies taking a hit from fodder | 65% | 50% | See row 6. This is the change that pays for the greedy reloads. Members save more hits, which helps a park with many packs (greedy) more than a park with few. |
| 8 | Rule 89, table 3.7: strike distance | 20 to 36 cells | 14 to 24 cells | r0: the twist-aware breach walks about 35 cells and sees 1.3 strikes, against fork C's target of 2 to 3 for the median breach. Final: 1.8 strikes per breach for the twist-aware 9x and 3.5 for greedy. |
| 9 | Table 3.7 and section 4 step 9: the estimate's scale | 1.3 | 1.05 | r0: the estimate is 11.2 min off for greedy and 6.4 min for twist-aware, because 1.3 came from seat-a's measured-over-estimated ratio and this simulation already counts the replays that ratio stood for. At 1.05, r1's error is 2.4 min. |
| 10 | Table 3.7 and section 4 step 9: the strike term of the estimate | tour cells / 28 | tour cells / the mean strike distance (19 under row 8) | 28 was the mean of 20 to 36. It went stale when row 8 changed (r2's error rose to 5.3 min). The simulation now derives it. Final: a median error of 3.8 min for greedy (target 3) and 1.5 min for the twist-aware builders. Greedy breaches reload most (2.1 a breach against 0.5 for the twist-aware 9x), and the estimate does not count reloads. |
| 11 | Section 3.8 (new numbers): strike escape for a station, the strongpoint or an open hatch within 3 cells when the call sounds | not in the document (the simulation started at +0.15) | +0.05 | The document gives only the flare's +0.2. With +0.15 for refuge and +0.10 for forest cover, a dilophosaurus strike was escaped at the 0.95 clamp and a T. rex strike at 0.85. That makes the strikes toothless and the dilophosaurus recipe safe (r0). |
| 12 | Section 3.8 (new number): strike escape with forest within 2 cells (rule 91's broken line of sight) | not in the document (the simulation started at +0.10) | +0.05 | Same as row 11. |

## Rule changes

None adopted. The simulation finds that numbers cannot pass tests 1 and 7 together, and the rule changes it tried did
not help either.

- **What numbers cannot do.** Every set tried on the proxy lands on one line. Greedy's chance of finishing within
  three reloads is about the twist-aware 3x median survival plus 0.08 to 0.12. Passing both tests needs a gap of at
  least 0.10 at 9x budget, where the twist-aware search gains a further 2 to 8 points over 3x. Points measured as
  greedy within-3 / twist 3x median:
  - document numbers: 0.74 / 0.79
  - 300 per pack, 4 lab packs: 0.86 / 0.83
  - cap 3, cull capped at 2: 0.94 / 0.88
  - cap 3, cull strength + 1 at most 3: 0.81 / 0.69
  - the same plus 3 lab packs and member death 50%: 0.86 / 0.75
  - the same with member death 55% and 30 risk per hunting pack: 0.89 / 0.81
- **Rules tried on the proxy and dropped.** None moves the line:
  - a relay you turn on saves the game: greedy within-3 +0.00;
  - a reload always gives you one member: +0.02;
  - at most two packs at one relay: +0.02.
- **Rule tried in round 1 and reverted.** The strike's escape chance was set by the headline's chase speed in table
  3.5, not by menace. That makes the 5 m/s T. rex the easiest headline to escape. The twist search moved to the
  T. rex (55% of its builds), its median survival rose to 87%, and 37% of maps went public and 90% safe. It inverts
  tie 1 of section 8.
- **What a rule would have to do.** Two findings say what a rule would have to change:
  - The twist-aware builder's advantage is lives: it picks a headline that culls fewer members.
  - The unspoiled greedy player's failures are a handful of maps where hungry raptor packs and the crowd stack on
    the first relay before any station.

  A rule that charges the first, or spreads the second across the tour by time rather than by relay, is the next
  thing to test. Neither is tested here.

## What the final run adds

Test 4 failed again in the final run, at 45%, after passing r2 at exactly 25%. The winning recipe is the r0 family:
- a dilophosaurus headline, a triceratops and a stegosaurus;
- the cheapest console;
- valuation near the gate.

Row 10 changed the estimate, which changes relay selection and so every twist-aware search, and the 9x search on
map 1 found this park.

Across 500 maps:
- twist-aware 9x parks with a dilophosaurus headline survive 88% on average, against 77% for a T. rex and 70% for a
  raptor;
- they make 33 of the 52 maps that go public and survive 90%;
- even greedy parks with a dilophosaurus headline survive 76%.

The dilophosaurus has strength 1, so its cull is 2 where the T. rex's is 3. With menace 5, its strikes are escaped
at 0.60 plus skill, against 0.40 for the T. rex.

The three tuning rounds are spent, so the following candidates are named and not tested:
- a floor of 3 on the cull for every headline (it weakens R4's "the cull is sized by the headline");
- dilophosaurus menace 6 or 7 in table 3.5;
- fewer awe points for the dilophosaurus, so a dilophosaurus park reaches the gate less often.

Each would close the safest corner. None would close the line described under "Rule changes".

## Measured but not changed

- **Public cells walked (R11).** About 40% against the target of 70%. In the breach, open ground is walkable at the
  cost of a path (section 4: "a step costs 1 on path, open ground ..."), so the generator's tour cuts across the
  site and leaves most of the walk behind. Choosing relays cannot fix this. The candidate number is section 4's
  step cost for open ground: 1 now, 2 so that tours follow the walk. It was not run.
- **The greedy builder is stronger than seat-a's.** Annealing at 3 x 2,000 steps reaches a median IPO of
  $1,187M, about 2 times the gate. Seat-a's hill climb reached $834M. At 3 x 500 steps the same search found $685M to
  $1,017M on the first four maps. The gate is therefore easy for an optimised unspoiled player. The careful
  first-timer reaches it 87 to 89% of the time.

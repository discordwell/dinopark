# Judge report: the engineer and the clock

2026-12-16. I ranked by simulation results before opening any `design.md`, read no `notes.md` and no other judge's report, and reran every simulation with plain Node 24 on copies in `/tmp/judge-buildable/`.

## 1. Ranking by simulation alone (written before the prose)

1. **seat-a.** Greedy: 94% IPO, 64% clean survival. Twist-aware: 98% IPO, 77% survival, at 0.89 of the greedy valuation. Ten thresholds were fixed before the final run, plus a lever table and a free-geometry search. An unspoiled player finishes 90% of breaches within three reloads, in 33 minutes.
2. **seat-b.** Greedy 44% clean survival, twist-aware 58%, at 0.92 of the valuation. At 9 times the search budget, median survival climbs from 59% to 67% and 24% of IPO parks reach 75%: open, and stated. Breach p90 is 58 minutes.
3. **seat-d.** Greedy 28%, twist-aware 68%. The copied-recipe test and exploit replay are the best adversarial tests here. But 14% of twist-aware parks are 90% safe, and the careful builder goes public first try only 14% of the time.
4. **seat-c.** It passes its tests, but the unspoiled greedy builder survives 17% clean, finishes 72% within three reloads, and plays 63 minutes with reloads. Nineteen rule versions sit just under test A.
5. **seat-e.** The "search" picks the best of 96 or fewer random proposals. The twist costs 3.4% of valuation for 11.5 points of survival. The bolt-hole refit escapes on 1,507 of the 1,549 sites where it lists (97%). Its dominance test, one shape winning on every matched site, cannot fail.

**Where the prose changed this ranking.** The order held. The gap between seat-b and seat-d narrowed: seat-b's apex "hunts across the whole park" (rule 57), which needs a real-time pursuer AI, while seat-d's rules 56, 62 and 64 turn directly into real-time triggers. seat-e's design says "No rescue is decided by drawing a random hit in the browser" (section 5), but its simulation decides every contact with a random draw, so it does not test the game the design describes.

## 2. Do the results reproduce?

| Draft | Command | Wall time here | Result |
|---|---|---|---|
| seat-a | `node sim/run.mjs 500 8` | 205 s | `summary-500.json` byte-identical. The table matches except the timing line. |
| seat-b | `node sim/run.js --rules v4 --runs 500 --replays 100` | 435 s | `v4.md` identical |
| seat-c | `node seatc-run.js v19 500 200` | 620 s | `v19.md` identical |
| seat-d | `node run.js --runs 500` | 277 s | `results-v3.txt` identical except the wall-time line |
| seat-e | `node run.js 6400` | 42 s | identical except blank lines |

I also reran seat-a's `levers.mjs 100` and `freelunch.mjs 40`, and seat-d's `exploits.js`. All three outputs are identical to the files in the tree. All five simulations are deterministic and reproduce. One small defect: seat-e's `results.md` says to run `node design/drafts/seat-e/sim/run.js` from the checkout root. That path does not exist. The file is under `docs/design/drafts/`.

## 3. Does each simulation model its design, and is its search real?

| Draft | Rules modelled | Twist-aware search | Can it find a dominant build? |
|---|---|---|---|
| seat-a | Rules 1–57 in `park.mjs`, `ratings.mjs`, `level.mjs`, `breach.mjs`. The generator is a pure function and tries every relay order. | Hill climb from the greedy park only. 300 steps of 1–3 mutations, accepting ties, on the same 20 seeds it optimises. | Partly. It has one start point and it overfits noise. It was never rerun at a larger budget. The lever table and `freelunch.mjs` partly make up for this. |
| seat-b | Rules 5–81, including the bunker door that happens once and density scaling. | Simulated annealing, 3 restarts × 1,000 steps. Compound moves (no risk, all carnivores walled, tunnels on) cross plateaus, and a full-neighbourhood polish follows. Common random numbers. Checked at 3× and 9× the budget. | Yes. It is the strongest search of the five, and it is the only draft that shows survival still climbing with more budget. |
| seat-c | Rules 1–71, but `generateBreachLevel(park, rating, hidden, seed, R)` does not match the frame's contract. | 5 starts (greedy, a fortress, 3 random) × 400 steps on 20 seeds. The objective is P(IPO and survive). It records the best survival found in each valuation band. | Yes, within its noise. The draft says survival on one seed moves up to 10 points from search noise alone. |
| seat-d | Rules 1–64. Only pack placement is random in the generator. | 200 evaluations from 24 random starts, the greedy park and 8 hand-written exploit recipes. The best recipes are then copied onto 60 fresh islands. | Thin per island (200 evaluations, and greedy gets 180). The recipe replay is a real adversarial test. |
| seat-e | Junction-level rolls. No reloads, no patrols, no sight lines, no noise. | Picks from 48 random proposals plus their refits, scored on 12 seeds each. No mutation. | No. It can only find what random sampling happened to draw. |

## 4. Can a two-hour game be built and tested headless from the draft?

| | seat-a | seat-b | seat-c | seat-d | seat-e |
|---|---|---|---|---|---|
| Species | 8 | 6 | 7 | 5 | 4 |
| Part types | 13 | 14 | 12 + 2 acts | 10 | 9 |
| Numbered rules | 57 | 81 | 71 | 64 | 44, plus rules written as prose |
| Ratings in the valuation chain | 10 | 11 | 10 | 7 | 8 |
| Risk acts | 3 | 3 | 2 | 3 | 3 |
| Distinct systems (my count) | 14 | 16 | 17 | 13 | 15 |
| Act minutes (seed / build / ops / breach / end) | 10+2 / 40 / 18 / 33 (29–39) / 5+5 = 113 | 10 / 35–45 / 15 / 37 (26–58) / 5 = 102–132 | 10 / 40 / 18 / 48, or 63 with reloads / 5 = 121–136 | 10 / 40 / 18 / 42 (34–53) / 5 = 115. A bridge round adds 12 and a Series A restart adds 40. | 10 / 40 / 17 / 35 / 5 = 107 |
| Fits the frame (95–120)? | Yes, measured | Median yes, p90 no | No | Greedy yes. The careful player no. | Yes on paper. The breach time comes from an abstract runner. |
| Breach in real time | Packs wait at relays. The headline comes at fixed relays. Territories use 4% per cell. | Poisson rates per 50 m. The apex hunts the whole park. | Probability fields, capped at 15% per 50 m | Packs at fixed tiles, a charge on entering a zone, the breaker on a timer | AI patrols with sight lines and noise |
| `generateBreachLevel` from the text alone | Yes. Gaps: the tour order for the estimate, and which relay to drop. | Mostly. The "planned walk" order is undefined. | No. Step 8 runs the scripted player 200 times. Spawns are probabilities, not actors. | Yes. The "fight-free tour" order is undefined. | Fault placement yes. Patrols and geometry no. |

**Scripted players.** Every draft has headless players for both halves. Both halves are easy to script in seat-d (a standing console order, rule 43; a timed stalker, rule 56) and seat-a (packs at relays, the headline at relay 2 and the last, rules 51–52). seat-e's section 7 has the cleanest test contract. seat-b and seat-c need a pursuer AI their simulations lack, so a scripted player would meet a different game from the one measured.

**Expensive in three.js with no server:**

- seat-b's whole-park apex hunt (rule 57) and seat-e's sight-line and noise patrols: navmesh pursuit with tuning no simulation touched.
- seat-e's contact sheet: render-to-texture gallery previews, a ghost party, physical shutters.
- seat-a's glass tunnel through an occupied pen (rule 16), and keeper tunnels in every draft (underground art).
- seat-c's contain fight with three waves (rule 70).

**Hidden complexity that will surface as bugs:**

- seat-a: reveal and lull count walk cells (rules 19, 21), so one path edit swings thrill. One pack per $150M (rule 51) makes a $1M step add a pack.
- seat-b: rule 77 fills objectives "while the planned walk stays within 18 to 22 minutes" without saying the walk's order. Rule 64 scales encounters by walkable area.
- seat-c: the encounter cap (rule 54) has no real-time equivalent. Tunnels carry animals (rule 55). There are two kinds of save and lockers that open once.
- seat-d: the underwriters' drill (rule 44) and Series A restarts from a save (rule 45).
- seat-e: the worst-point coverage formula, signposts that break ties by stake age (rule 9), and reveals scored on the last two links traversed.

**Clearest things to measure: seat-a.** Its risk 3 names two numbers that can fail a build: "fail the build if a lever buys more than 15 survival points per 10% of valuation or free geometry buys more than 8 points". Both are scripts that already run (`levers.mjs`, `freelunch.mjs`). seat-d's copied-recipe test is second. seat-c's table of best survival per valuation band is third.

## 5. Each draft through my lens

**seat-a (8/10).**

- Best: a cheap breach, measured inside the frame. Packs wait at relays (rule 51), the headline comes at the second and last relay (rule 52), and the generator trims relays to a minutes band (rule 50). Every threat sits at a known cell that a test can assert on.
- Worst: the twist-aware search is weak. It starts only from the greedy park and accepts ties on the 20 seeds it scores. Section 4.3's 400-step search reached 83% on one map, and nobody reran it at a larger budget.
- Defects:
  - The estimate omits station detours: 25 minutes estimated against 33 measured. Rule 50 enforces its 25–40 band on the wrong number, and the twist-aware hub (5.4) runs 24 minutes.
  - Rule 55 reloads "at your last station" but says nothing for a death before the first station.
  - Section 6 says the thrill-seeker's level "is in 5.2". It is 5.3.

**seat-b (7/10).**

- Best: it has the most honest search, and its double meanings work in the breach. An animal stunned in operations learns the way out and roams (rules 48 and 60). Breakages sit at keeper gates (rules 77–80), which answers O32 and O33 together. The contain ending goes to 49% of greedy runs and 11% of twist-aware runs, so the unspoiled player gets a reward the prepared player gives up.
- Worst: the breach clock. The draft's own act table says 20 to 60 minutes, and p90 is 58. The apex hunting the whole park is the costliest AI in any draft.
- Defect: survival still climbs with search budget (59%, 63%, 67%); risk 2 states it, unresolved.

**seat-d (6.5/10).**

- Best: it is the smallest game and the easiest to turn into code: 5 species, 10 parts, a 20 × 14 grid. The breaker strikes every 13 − danger/2 walking minutes and growls a minute before (rule 56). Tunnels form one hub from the lab (rule 62). The generator rolls dice in one step only (9.4).
- Worst: the clock and the unspoiled player.
  - The careful player reaches the IPO on its first try 14% of the time and needs a Series A restart 42% of the time. That restart costs about 40 minutes.
  - The third death ends the run (rule 60), and 24% of unspoiled greedy breaches end that way.
  - The cull takes 4 of 6 with a T. rex (rule 47), and greedy parks have a T. rex 95% of the time, so the player almost always starts the breach alone.
  - The `Detail hired` column is a leftover of a cut rule.

**seat-c (5/10).**

- Best: every pen is a keeper room (rule 48), the strongest answer to O17. Its table of best survival per valuation band is a good measurement.
- Worst: it punishes the unspoiled player. The greedy builder survives 17% clean, plays 63 minutes with reloads, and finishes only 72% within three reloads. Its breach rules are probability fields that a real-time game cannot reproduce.
- Defect: the generator's signature breaks the frame's contract, and design step 8 makes the generator run 200 simulations.

**seat-e (3/10).**

- Best: two parts worth taking. Fault placement enumerates muster station × fault pair and keeps the plan that visits the most public stakes (section 5). Section 7 gives a tick, command and snapshot replay contract.
- Worst: its simulation proves nothing about twist resistance. There is no search, the dominance test cannot fail, and the bolt-hole refit escapes 97% of the time when it lists. Its rules are not plain sentences (rules 18, 22, 31). Its builder has three galleries on 7 to 11 stakes, which is too small for players to think the builder is the whole game.

## 6. Verdict: seat-a is the base

seat-a is the base. It is the only draft where all four of these hold:

- its numbers reproduce byte for byte;
- the measured breach sits inside the frame (33 minutes, p10–p90 29–39);
- an unspoiled player finishes 90% of breaches within three reloads;
- every breach threat sits at a known cell, which is the cheapest first-person half to build and to test.

It also ships the lever and free-lunch scripts with failure thresholds. Its weak search is a fault in the simulation, not the rules, and seat-b's search fixes it.

## 7. Grafts

1. **From seat-b, the search.** Replace seat-a's `twistBuild` (a hill climb from the greedy park) with seat-b's annealer: 3 restarts, one from the greedy park, compound moves (no risk acts, all fences up one tier, a bolt-hole bunker, tunnels on), and a full-neighbourhood polish. Add 3× and 9× budget runs on 50 maps. Pass condition: at 9×, twist-aware parks that reach the IPO and survive 90% stay under 10% of maps, and median survival stays under 85%.
2. **From seat-b, stunned animals get out.** Add to rule 48: "An animal stunned in operations is loose in the breach whatever its fence." The stun-or-lethal choice then means something in the first-person half (O34, O35). Rerun the lever table: lethal on every predator becomes a lever, and it must stay under 15 points per 10% of valuation.
3. **From seat-b, the door happens once.** Add a rule: "Until you reach a station, a death reloads you outside the bunker door with what you had there." This closes seat-a's gap in rule 55.
4. **From seat-d, tunnels as a hub.** Replace rule 34 with seat-d's rules 18 and 62. A tunnel runs from the lab to one pen. It opens only when that pen's animal is loose, and nothing attacks underground. The tunnel graph becomes a star, and seat-a's first cut moves from tunnels to graft 6. O33 then holds.
5. **From seat-d, recipe replay.** Run `exploits.js` against seat-a: copy the best twist-aware parks onto 60 fresh maps under every rules change, and fail the build if any recipe is public and 90% safe on more than 25%. Run it in CI next to `levers.mjs` and `freelunch.mjs`.
6. **From seat-d and seat-c, the console cut.** Name the live console as the first cut, before tunnels. Its replacement is an incident card with stun and lethal buttons and seat-d's standing order (rule 43). The headless player uses the standing order from day one.
7. **From seat-e, the test contract (section 7, second paragraph).**
   - Every input becomes a command into the core, which advances by explicit ticks.
   - Take snapshots at the IPO cut and at the first station.
   - The acceptance script places a park, walks into the demo pen, answers both operations days, takes the IPO, restores the relays and leaves.
   - Replay its transcript without the renderer and compare the final detail roster, relays, rounds and ending.
8. **From seat-c, the frontier table.** Report the best survival the search found in each valuation band (1.0–1.25, 1.25–1.5, 1.5–2, and over 2 times the gate). It shows whether danger and survival still trade off at the top.
9. **From seat-e, coverage as a tie-break.** When rule 50 must drop a relay, drop the one whose loss keeps the most distinct walk cells on the tour, among the drops that bring the estimate inside the band. This serves O17.

## 8. Rejects

- **From the base, seat-a:**
  - Cut the species from 8 to 6: drop the brachiosaurus and the spinosaurus, with the "tall" and "swimmer" quirks (rule 10). Each costs a model, animations and a breach role.
  - Drop bridges (rule 13) and keep the river as an obstacle.
  - Fix the generator's minutes estimate: add a station-detour term, fitted to the scripted player, so rule 50 bounds the measured time.
- **seat-b:** the whole-park apex hunt (rule 57), the 0.5 multiple per risk point founder premium (seat-a already prices risk), and "nobody leaves the bunker with you" (rule 55 in v4). That rule leaves O12 without its first beat.
- **seat-c:** every pen breaks (rule 48, too costly in minutes), the 15% encounter cap (rule 54), the three-wave contain fight (rule 70), and putting the lab inside the bunker.
- **seat-d:** the third death ends the run (rule 60), the Series A restart (rule 45), and a cull of ceil(danger/3).
- **seat-e:** the contact-sheet presentation, sight-line and noise patrols, money in thousands, three galleries, and the three listing floors.

## 9. Owner rows

- **seat-a.** O14 is partly met. Scattered members rejoin on their own at relays 1 and 2 (rule 47), so the player does not "find" them. O33 is at risk because tunnels are the first cut (graft 4 fixes this).
- **seat-b.** O12 is contradicted in the escape sequence. The player faces the apex at the door alone, and no detail member can take that hit. O29 is strained by a 58-minute p90 breach.
- **seat-c.** O22 is partly met: the unspoiled player survives 17% clean and needs 63 minutes. O29 is broken. O23 is read another way, with the lab in the bunker and the visitor centre fixed.
- **seat-d.** O12: the player in practice starts alone. O22 and O24: 14% of careful players reach the IPO on the first try, and the third death loses the run. O29 breaks once a Series A restart happens.
- **seat-e.** O2: knowledge is almost free. O9: the bolt hole has no cost when the park goes public, and it escapes 97% of the time. O26: three galleries. O31: darts only, so there is no shooter.

## 10. Questions only a prototype or a simulation can settle

1. **Where scattered members wait.** In seat-a's simulation, compare relay rejoin with seat-b's and seat-d's "station farthest from the bunker first". seat-a rejected waiting at risk sites over layout trivia (correlation −0.69); remeasure it for stations.
2. **Grafts 1 and 2 together.** Does seat-a still pass its ten tests with a 9× search and with stunned animals loose?
3. **Per-cell territory rolls against real time.** Prototype seat-a's 4%-per-cell territories beside seat-d's charge-on-entry in three.js with the headless player: which matches simulated survival, and which can players read?
4. **Is the walk-order builder fun for 40 minutes?** Measure reorders, minutes to operations and the most common layout's share (seat-a risk 1).
5. **Skill calibration.** Fit the fight lethality and the evade chance to logged human first-person play, then rerun the dominance tests.
6. **Where the IPO gate sits.** What share of unspoiled careful players reach the IPO by minute 70? seat-a's careful persona needed the bridge round.

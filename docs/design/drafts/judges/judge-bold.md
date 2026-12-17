# Judge report: the player's lens

Judge: bold (the player). I wrote the ranking below from the `sim/results.md` files before opening any `design.md`. I read no `notes.md` and no other judge's report. To test whether each builder collapses into a formula, I ran each greedy builder on 20 seeds from a copy of its simulation outside the tree. Those counts are marked "probe". The sample is small, so it only checks the 500-run tables.

## 1. Ranking by simulation alone (written before the prose)

| Rank | Draft | Why, from `results.md` only |
|---|---|---|
| 1 | seat-a | Greedy survives 64% and twist-aware 77%. Knowing the twist buys 13 points for 11% of valuation. Only 1 map in 471 is both rich and 90% safe. It also runs a lever table and a free-lunch search, and free geometry buys only 2.6 points. It is the most adversarial test of pillar 2. The greedy parks are small (3.3 exhibits). |
| 2 | seat-b | Greedy 44% clean, twist-aware 58%, at 8% of valuation plus most of the contain ending (49% to 11%). Its stronger-search check is honest: 9 times the search lifts the median to 67%. Greedy builds 0.1 walls per park, so one fence tier is dead. |
| 3 | seat-c | The dominance tests pass, but the unspoiled thrill-seeker survives 17% clean, averages 2.9 reloads and 63 minutes, and finishes within 3 reloads only 72% of the time. Knowledge buys 49 points. The rules went through 19 versions to get there. |
| 4 | seat-d | Knowledge buys 40 points (28% to 68%) for only 9% of valuation. 14% of aware parks are 90% safe, and one copied recipe is public and safe on 23% of fresh islands. Greedy puts a T. rex on top 95% of the time. Only 1.53 of 4 layout families come within 10% of the best. |
| 5 | seat-e | The twist-aware builder escapes 93% of breaches at 97% of the greedy valuation. Every other draft's test would call that dominant. Unspoiled players escape 82% on the first try. The "builders" pick from 48 random proposals per site, and the dominance test only fails a shape family that wins on every site. |

## 2. Where the prose moved the ranking

**seat-a falls from first to second.** The builder is the best of the five. The breach is the most scheduled. Rule 52 sends the headline "at the second relay and at the last relay", so a prepared player knows the exact beat. Rule 47 makes scattered members rejoin on their own at relays 1 and 2, which the player must restore anyway. Nobody is found. They jog in. The cull is one member. The §6 playtest is a simulation trace with timestamps ("3:36, station, 24 rounds, saved") and admits one dull beat. In 38% of greedy parks the headline is a velociraptor pack (`results.md` §2). So the scheduled "boss" is a fodder pack and the biggest animal in the park is a stegosaurus.

**seat-b rises to first.** Its breach is the only one where I can name, beat by beat, the builder choice behind each threat, and the draft names them too (§6, "What the ten minutes show"). Rule 48 says a stunned animal "learns the way out", and rule 60 says it then roams the whole park. In operations the player sees "raptor stunned, 1 guest hurt" three times, because stun is the cheaper call (Q3). At minute 9:30 of the breach those three raptors come out of the dark. A player will tell that story.

**seat-c holds third and seat-d fourth.** seat-c's breach rules frighten, but its unspoiled run is brutal. seat-d has the second-best paper playtest but the most solved builder. **seat-e stays last, with the best single image of the five.**

## 3. Each draft through the player's lens

### seat-b, breach first: score 8

**Best.** The breach opens by killing people the player knows:

- The apex comes through the bunker wall. Rule 53 sets the cull from the apex, the bunker's distance from its pen and its fence.
- Okafor, Reyes and Lindqvist die holding the door.
- The radio roll call (rule 56) names every survivor and the station where each one waits. Nobody is with you (rule 55).
- You face the apex alone at the door. Rule 54 lets you pass it once, and a death there restarts you outside.

The apex frightens by the rules, not just the adjectives. Rifle fire does not stop it (rule 68). Every hit is lethal (72). It hunts the whole park (57), its footsteps carry 60 m (69), and only a flare improves your 55% escape (table 3.5). Fence tier turns into place by a rule anyone can repeat (58): wire roams, electric lurks within 200 m, a wall keeps the animal home with its keeper gate inside the occupied pen (O33). Scavengers feed at your viewing points in proportion to their capacity (63): "where 500 guests a day watched the Tyrannosaurus". The decision at 4:15 in §6 is the best one in any draft. You can fix the T. rex gate 250 m away with one life, or walk 1,100 m west for two more lives first. Both answers are sound, and both come from the park.

**Worst.** The builder's content side is close to solved:

- Greedy parks build walls 0.1 times per park. My probe found 1 wall in 120 pens. The wall beat, "the animal is home, go into its house", almost never happens to a player who chases the meters.
- In the probe, every one of 20 greedy parks held both dilophosaurus and raptors. The three §4 personas end at thrill 52.0 to 52.3, multiple 13.7 and risk 7. The careful park after its bridge round and the thrill-seeker's park hold the same five species.
- Risk is maxed by both builders (7.8 and 7.6), so "with you at start" is 0.0 for both. The cowboy gradient survives only as which station your people wait at.
- Rule 73 wounds a member out against fodder rather than killing them. Most saves are fodder, so most saves are not deaths. The owner asked for "usually at the cost of their own life" (O13).

### seat-a, builder first: score 7

**Best.** The tour-sequence builder, rules 17 to 24. Novelty decays: the first sighting of a species counts in full, the second half, later ones a quarter (18). A reveal after 5 quiet cells earns ×1.25 (19), the finale ×1.5 (20), and a lull of more than 12 cells costs 3 thrill (21). Fear is the mean of the three scariest moments, banded from 4 to 7 (22, 23). Terrain quirks (rules 8 to 10) and the path-measured 500 m rule (30) round it out. This is the only builder where the order of the walk is the puzzle, the RollerCoaster Tycoon feeling of O25. The probe found 15 distinct species sets in 20 greedy parks. The §1 deck-for-glass swap is a placement decision with more than one good answer. The lever table and the free-lunch search (`results.md` §4) are the best regression harness in the set.

**Worst.** The breach is a schedule (rules 47 and 52, above). The greedy parks are 3.3 exhibits, because "the multiple rewards one close headline more than a long walk" (`results.md` §6). For the formula hunt: tier 1 fences on 75% of pens (probe 45 of 60), an inspection on 97% and an errand on 95% of pens, the test ride on 19 of 20 parks, and the headline at a deck or in glass. The unspoiled player is never punished for this. The breach's 64% survival is the tamest of the four rigorous drafts.

### seat-c, twist resistance: score 6

**Best.** The breach meanings are the bluntest of the five:

- Every pen is a keeper room you must enter (rule 48), so the level covers every exhibit (O17).
- Home animals ambush you at the door (52).
- Carcass sites gather at the decks where guests died (53).
- Gunfire draws the headliner (56), so the shotgun has a price.
- The VIP tour sends two members to the headliner's pen (39).
- The contain ending is a fight: hold the strongpoint against three waves (70).

**Worst.** The unspoiled first run (O22). The thrill-seeker survives 17% clean and needs a mean of 2.9 reloads. The careful builder clears the IPO on its first attempt 53% of the time. Stun against lethal has no breach consequence, which is the owner's "fake mechanics" worry (O35). The formula: guests are the least of 80 per route square, capacity and demand (rule 26). Greedy routes average 76 squares, just over the 75 that cap guests at 6,000, and that is why 77% of greedy parks sprawl. The probe adds the VIP tour on 20 of 20 parks and wire plus a deck on the headliner.

### seat-d, the smallest game: score 5

**Best.** Rule 56. The bunker-breaker strikes after every 8 walking minutes, never underground or at a station, and its growl sounds one walking minute before each strike. That turns dread into a plan: refill first, or meet it at a tunnel exit with full darts (§6 at 9:54). Members are invisible until a lethal hit, when one appears (§9.5), which is the owner's O13 almost word for word. Posting a member at a pen makes that pen's response instant in operations and scatters that member in the breach (rules 23 and 48). That is a clean double meaning.

**Worst.** Rule 32 multiplies the valuation by the danger of the top animal. A park without a T. rex needs 67% more profit (table A), so the T. rex is mandatory (95% of greedy parks; 19 of 20 in the probe). The fear band gives each species a fixed answer that a player can look up (§9.1). My degenerate build is the draft's own twist-knower (§4): one walled T. rex for the multiple, herbivores everywhere else, and the station and strongpoint beside the lab. It survives 86% clean and finishes 100% of the time. Rule 60 makes the third death end the run, so 24% of unspoiled thrill-seekers lose a two-hour run near its end.

### seat-e, the contact sheet: score 3

**Best.** Your guests' photographs are the map. Each viewing point prints a frame in the builder. In the breach you orient by the strip of prints with the lights out (§1, §5). Big animals are dodged by reading tells and breaking line of sight, not by a dice roll (rules 33 to 35 and §5): "its tail or snout appears at the end of the gallery before its body commits to a lane." Of all five drafts, this is the idea a player would most likely retell.

**Worst.** The game around the image:

- Three prints and 7 to 11 stakes. No one would mistake that builder for the whole product.
- Rules a player cannot act on, such as rule 9 ("the older survey stake first") and rule 20.
- A simulation whose "optimizers" only choose among 48 random proposals.
- 82% first-try escapes for the unspoiled player, too tame for an owner who called earlier work too tame.
- Twist-aware 93% at 97% of the price, which every other draft's test would call dominant.

## 4. Defects

| Draft | Where | Defect |
|---|---|---|
| seat-b | `results.md`; rule table 3.6 | Walls are dead: 0.1 per greedy park, 1 in 120 in the probe. The "home animal, gate in an occupied pen" beat almost never happens. |
| seat-b | rules 32, 55; `results.md` | Risk is maxed by both builders, and nobody ever leaves the bunker with you, so the scatter no longer scales with cowboy play. It only changes which station your people wait at. |
| seat-b | rule 73 | Fodder saves wound and never kill. That departs from O13's "usually at the cost of their own life". |
| seat-b | rule 64 | The roaming-rate multiplier (250 ÷ walkable squares) is invisible to the player, so a compact park's harder breach has no cause the player can see. |
| seat-a | rules 47, 52 | Scattered members rejoin on their own and the headline arrives on a schedule. Nothing is found, and the boss is predictable. |
| seat-a | rule 28 with `results.md` §2 | In 38% of greedy parks the headline is a velociraptor, so the bunker-breaker is a fodder pack (O11 "biggest", O31 "big dinos"). |
| seat-a | §6 setup | It cites "its level is in 5.2"; the thrill-seeker's level is 5.3. |
| seat-a | §5.4 | The twist-aware breach runs 24 minutes, under the frame's 30 to 40. |
| seat-c | rule 37 | Stun against lethal changes nothing in the breach. |
| seat-c | `results.md`, risk 1 | The thrill-seeker's breach runs 63 minutes with reloads, which breaks the frame's breach length and O29. |
| seat-c | §4 thrill-seeker | It says "walk-ins everywhere but the Tyrannosaurus", but the probe's greedy builder walked into the T. rex pen in 12 of 14 parks that had one. The example is not representative. |
| seat-d | rule 32 | Valuation × top danger makes the T. rex mandatory. The builder's headline is solved. |
| seat-d | rule 57 | Darts drop anything, the T. rex with 5 darts out of 6 carried. Every strike is a dart tax. |
| seat-d | rule 60 | The third death ends the run, a loss in the last half hour for 24% of unspoiled thrill-seekers. |
| seat-e | `results.md` | The dominance test needs a family to win on every site. Measured: 93.4% survival at 96.6% of the greedy price. |
| seat-e | rules 3, 9, 12, 20 | They are not plain one-sentence rules a player can act on, which the brief requires. |

## 5. Owner rows broken

| Draft | Row | How |
|---|---|---|
| seat-e | O2 | Knowing the twist costs 3% of valuation and buys 11.5 points of survival, to 93%. |
| seat-e | O26 | Three prints is not a builder players will think is the game. |
| seat-d | O2 | Partly met: knowledge buys 40 points for 9%, and the herbivore-plus-one-rex recipe survives 86% clean. |
| seat-d | O22 | Partly met: the third death ends the run, so 24% of unspoiled thrill-seekers lose it. |
| seat-c | O35, O34 | Stun against lethal is a valuation-only choice with no breach meaning: a fake mechanic. |
| seat-c | O22, O29 | Unspoiled thrill-seekers survive 17% clean and spend 63 minutes in the breach. |
| seat-a | O14 | Scattered members come to you at relays 1 and 2, so "you have to find your extra lives" is not met. |
| seat-a | O11 | Partly met: the bunker-breaker is a raptor pack in 38% of parks. |
| seat-b | O13 | Read another way: fodder saves wound and never kill. That is defensible, but the base should change it (graft 7). |

## 6. Verdict: seat-b is the base

The owner said earlier work was too tame, and seat-b's breach pops. Every hit costs a named person, the biggest animal cannot be shot, and the player crosses their own park alone to collect their lives. The console's cheapest habit, stunning, walks back in as raptors. Its simulation is second only to seat-a's and honest about its open risk (the 9× search). Its builder is the weaker half. seat-a's builder, the best in the set, grafts in as rating rules without touching seat-b's breach generator. The reverse graft would replace most of seat-a's breach.

## 7. Grafts into seat-b

1. **The walk sequence (seat-a rules 18 to 21).** Replace seat-b rule 20's build-up ×1.15 with:
   - reveal: ×1.25 for a view reached after 5 or more route squares without a view;
   - finale: ×1.5 for the view with the greatest walking distance from the visitor center;
   - lull: −3 thrill for each route stretch of more than 12 squares without a view.

   Keep seat-b rule 21's repeat decay. Then rerun seat-b's dominance test at 1× and 9× search.
2. **The lever and free-lunch harness (seat-a `levers.mjs`, `freelunch.mjs`, risk 3).** Port both to seat-b's sim and fail the rules change if any lever buys more than 15 survival points per 10% of valuation, or free geometry buys more than 8 points.
3. **Death telemetry (seat-a risk 2).** Tag every death with the builder choice that put the threat there: apex, fence tier, stun history, scavengers at a view, or scatter. Target: more than 80% of deaths carry a builder cause.
4. **Founder share as the score (seat-a rule 57).** The ending card shows the valuation and the share kept: 100% on contain, 35% on escape, 10 points less per death, never below 5%.
5. **Gunfire draws the apex (seat-c rule 56).** A shot raises the apex's find rate 1.5 times for the next 150 m. Also take seat-c rule 66: a harmless sign (tracks, a call, a carcass) on every square where the find chance is 5% or more.
6. **The roll call names the act (no rule change).** Each scattered member's roll-call line names the risk act that sent them: "Abara, from the raptor-pen inspection, at the west station."
7. **Fodder saves usually kill (O13; seat-a rule 54).** Change seat-b rule 73 so a member who stops fodder dies 65% of the time and is wounded out otherwise.
8. **The contact sheet (seat-e §1, §5).** Each viewing point stores a camera pose and renders a print in the builder preview. The breach HUD map is the strip of prints in route order, and each breakage is marked on its print. Add `views[].camera` to `ParkState` and `objectives[].printId` to `BreachLevel`.
9. **A growl warning (seat-d rule 56), as a tell, not a timer.** Keep seat-b's find rate, but pre-roll the distance to the next find and play the apex's call when 150 m (one walking minute) remain.

## 8. Rejects

- **From the base:**
  - the invisible density multiplier (rule 64): show it in the builder or drop it;
  - wall pricing as tuned: walls need a visibility or price that gets them built in at least a third of greedy parks before the dominance test is rerun.
- **From seat-a:**
  - the scheduled headline (rule 52);
  - the automatic rejoin at relays (rule 47);
  - a cull of one.
- **From seat-c:**
  - "every pen breaks" (rule 48) at 6 or 7 pens, which is where its 48-minute breaches come from;
  - the 19-version tuning constants (stalker base, caps) carried over as-is;
  - the lab inside the bunker.
- **From seat-d:**
  - valuation × top danger (rule 32);
  - darts that drop the apex (rule 57);
  - the third death ending the run (rule 60).
- **From seat-e:**
  - the bid economy, the rule prose and the simulation. Only the contact sheet and the line-of-sight tells survive.

## 9. Forks for a prototype or simulation

1. **The apex at eye level.** Compare seat-b's random finds with a growl cue against seat-e's line-of-sight tells in a greybox with five testers. Measure "heard it before I saw it" and whether testers judged their deaths fair.
2. **seat-b with the walk-sequence graft.** Does greedy content diversity hold (top species set under 40%), and does the 9× twist search stay under a 75% median?
3. **Contain requires no kill in operations (seat-e rule 43) against stun teaching the way out (seat-b rule 48).** A simulation must show whether stun becomes dominant for players who want to contain, or whether the roamers it creates put contain out of reach.
4. **Where scattered members wait.** Compare the farthest station (seat-b) with the station nearest the risky act (seat-c rule 47) for exploitability in the sim (seat-a found the second kind exploitable) and for legibility with people.
5. **Whether the builder holds 40 minutes.** Only humans can answer this. Count rebuilds, walk reorders and minutes in Series A, then ask after the cut: "Did you think the builder was the game?"
6. **The gate for human first-timers (seat-b risk 1).** The careful persona misses by $116M on its first valuation. Only playtests can set the gate.
7. **Navigating by the contact sheet.** Can players find a breakage from its print alone, in the dark?

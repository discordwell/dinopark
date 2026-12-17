# Judge report: the owner's rows

Judge: the owner lens. I scored each draft against `docs/design/owner-ledger.md`, rows O1 to O35. I read each draft's `sim/results.md` before its `design.md`. I did not read any `notes.md` or any other judge's report.

## 1. Ranking by simulation alone

I wrote this ranking before I read any prose.

1. **seat-a.** It has the most disciplined simulation. Four builders ran 500 times each. The dominance thresholds were fixed before run C. The twist-aware builder gains 13.4 survival points for 11% of valuation and reaches 90% survival on 1 map in 471. A lever table prices each safety lever. A free-lunch search shows that geometry alone buys only 2.6 points. Breaches run 33 minutes, with p90 at 39.
2. **seat-b.** It reran the search at three and nine times the budget, found the v1 recipe coming back, and closed it in v4. The weakness is that the median still climbs with search (59% to 67%), and the greedy breach runs to 58 minutes at p90.
3. **seat-d.** It replays its exploit recipes on fresh islands under each rule set, which is the best test of a copied recipe. Its twist resistance is weaker than a's or c's: 14% of twist-aware public parks are 90% safe, and the best copied recipe is public and safe on 23% of islands. The careful first-timer goes public on only 14% of first tries.
4. **seat-c.** Its twist resistance is strong: test A passes on 0.8% of seeds, and the twist-aware builder keeps only 0.73 of the greedy valuation. But it took 19 patch versions to get there. The greedy builder's clean survival is 17.4%, with 2.86 reloads and 63 minutes of play. The build the game rewards most is punished hardest.
5. **seat-e.** Its dominance test only asks whether one *shape family* wins on every site. The twist-aware builder escapes 93.4% of the time at 96.6% of the greedy valuation, which seat-c's test B would call dominant.

## 2. Where the prose changed the ranking

Final ranking through my lens: **seat-d, seat-a, seat-b, seat-c, seat-e.**

- **seat-d rises from third to first.** It is the only draft that maps every owner line to a rule (§0). Its answers hold up when checked row by row:
  - The coward's bolt hole is the owner's sentence turned into rules (r21, r44, r47). The bolt hole saves one member from the cull. At the IPO, the underwriters' drill counts the guests a full-attendance response from the bunker would hurt. So the bolt hole is "great until … it goes public and now the dinosaurs are eating guests".
  - Keeper tunnels open into the pen only when its animals are loose (r62). Packs spawn outside their pen so that "nobody's home" stays true (playtest fix 2).
  - The detail is invisible until a lethal hit, then appears (§9.5). That is the owner's "simply appear".
- **seat-a falls from first to second.** It has the best simulation and the best builder, but it quietly reads four rows another way:
  - Scattered members rejoin on their own at relays 1 and 2 (r47), so nobody is *found* (O14).
  - Contain is gated on how the breach went, not on the first half (r56, O16).
  - The bolt hole buys 0.7 survival points, so it is never "great" (O9).
  - Keeper tunnels are the first cut and have no cage entrance (O33).
- **seat-b, seat-c and seat-e keep their places.** Seat-b cuts the console first and sends nobody out of the bunker with you. Seat-c's prose shows how much patching the numbers needed. Seat-e's rules are not plain sentences.

## 3. The owner-row table

The table excludes word count. Each cell gives a verdict and the rule or section that holds it. **A** means answered, **P** partly, **C** contradicted, and **R** read another way.

| Row | seat-a | seat-b | seat-c | seat-d | seat-e |
|---|---|---|---|---|---|
| O1 build then escape, first person | A §1, r46 | A r1, r51 | A r40, r45 | A r1, r46 | A r26-27 |
| O2 tradeoffs against twist-knowers | A Q6, lever table | A Q6, founder premium, v4 | A Q6, ratio 0.73 | A §9.6, exploit replays | P: knowing the twist costs 3.4% of valuation for +11.5 points, to 93% |
| O3 most dangerous park you can survive | A r28, multiple from headline menace × closeness | A r32 | A r29, headliner multiplier | A r32, valuation × top danger | P: the bid pays a safety sweet spot at 64, not danger |
| O4 small breaches contained and expensive | A r39-43 | A r42-49 | A r30-38 | A r34-42 | A r20-23 |
| O5 security team run from the console | A r41, dispatch | P: the nearest team goes on its own, and the console is the first cut | P: incident cards, and the live console is the first cut | A r38-43, the jeep, posts, standing order | A: choose the responder and trace the leg (r21-22) |
| O6 the console is no longer safe | A r46 | A r52 | A r45 | A r46 | A r27 |
| O7 risks seen only in the pens | A r37, defect | A r39, bad ground | A r17, fault | A r22, flaw | P: signatures, but an inspection shows nothing |
| O8 says risky, isn't; risk makes phase 2 harder | A r36-38, r47, r51 | A r41, r55 (after v4 nobody leaves with you either way) | P: risk scatters (r46), but the game never calls the walk-in risky, and r16 tells the player it is safe | A r22-24, r48, r52, "labels dangerous" | A r17-18, one escort fewer per signature |
| O9 bolt hole punished when public | P: distance raises incidents (r42), and the bolt hole buys 0.7 points | P: cull minus one (r53), with the cost leaking through station response (r46) | P: only an operations response cost (r33), and its breach benefit was removed in v4 | A r21, r44, r47: one member saved, priced by the IPO drill | P: the refit escapes 97% but seldom lists, so the punishment comes before going public |
| O10 the detail goes first | A, five members | A r71, six | A r46, six | A r47, six | A, captain plus three |
| O11 the apex claws into the bunker; reach a strongpoint | A r46, r33 | A r52, r54 | A r45, r67 | A r46, r63 | A r27, r42 ("largest", not "angriest") |
| O12 the detail jumps in during the escape | A r54, usually one member leaves with you | P r73, but r54 sends you out alone | A r62, one always stays (r46) | P r59, but after the 4-member cull and the scatter nobody is with you | A r39 |
| O13 the squad appears and dies for you | A r54 | A r73 | A r62 | A r59, invisible until hit | A r39 |
| O14 cowboy moves scatter the squad; find them | P r47: they rejoin at relays 1-2 on their own | A r55-56, roll call | A r46-47 | A r48, farthest station first | A r38, posts |
| O15 initial cull; no deaths offscreen | A r46, r54 | A r53, r75 | A r45, r62 (r65 adds a free member) | A r47, r59 | A §5 |
| O16 contain only if the first half went well | P r56: gated on the breach (no death, two members) | A r36, strong IPO | A r68, $2,000M | A r33, $1,100M | A r43, warrant |
| O17 experience as much of the park as possible | A r50, a relay per exhibit, five at most | P r77, the top-thrill exhibits within an 18-22 minute budget | A r48, every pen | A r50-51, every exhibit plus pads | A §5, fault pair chosen for coverage (79%) |
| O18 creative, fun choices | A Q1, ordered walk | A Q1 | A Q1 | A §9.1, per-species fear sweet spots | P: three galleries |
| O19 each exhibit an experience | A, moments | A r10 | A r9 | A r14, r50 | A, prints |
| O20 stations: optimise, then regret | A r30, r53 | A r16, r70 | A r58-59 | A r17, r61, playtest 7:54 | A r37 |
| O21 500 m regulation | A r30, along paths | A r16 | A r11, verbatim | A r16, straight line | A r13, along paving |
| O22 unspoiled and prepared both playable | A, careful player bridges to $778M; greedy 64% | A, bridge; 100% complete with reloads | P: greedy 17% clean, 63 minutes | P: careful 14% first try; the third death loses the run | P: the prepared side is near solved (93%) |
| O23 seed, then Series A for one DVE | A r2, r4 | A r3, r5 | P: lab inside the bunker, visitor centre not placed | A r4-8 | A r1-2 |
| O24 a bad build can be tried again | A r45, bridge, then sale | A r37 | A r41-42 | A r45, bridge, then restart | A r25 |
| O25 like an RCT coaster | R ordered walk, defensible | R branching route, defensible | R pen order, defensible | R drag the route longer, weakest | R drawn boardwalk with a ghost party, closest |
| O26 proximity and location bonus | A table 3.2, hungry, ridge | A r11, r19 | P: proximity only, plus blur | A, gap, home terrain, rock | A, proximity, ground, reveal |
| O27 some-but-not-too-much danger | A r23, band 4-7 | A r25-26 | A r25 | A r27, r30 | A, safety premium |
| O28 data model leaves room for later rounds | A §7 | P: not addressed | A `dves[]` | A `parts[]`, `rounds[]` | A, experience IDs |
| O29 a couple of hours | A, 115 min | P: breach p90 58 min | P: 63-minute breaches | A, 108-115 min | A, 107 min |
| O30 trimming is key | A, cut list | P: the cut-first is the console | P: 19 patch versions | A §10 | P: fiction layer |
| O31 fodder raptors and big dinos to avoid | A | A r67-68 | A r60-61 | A r52-54 (darts drop large animals) | P: darts only, no shooter |
| O32 breakages before the door; plot your route | A r50, the walk is the route | A r76-77 | A r48-49 | A r50 | A r29-30, two faults |
| O33 cage into the keeper tunnels; nobody's home | P r34, cut first, no cage | R: tunnel from a staff building to an in-pen gate, defensible | A r13, r52 | A r62, opens only when the pen is empty | A r36 |
| O34 mild breaches as a little RTS, stun vs lethal | R, one choice, defensible | R | R, RTS rejected | R, one decision | A, responder, route, refund |
| O35 feed the expectation, subvert it | A Q3 | A Q3, stun teaches the way out | A Q3 | A §9.3, posts | P: asserted, not set up |
| **Tally (A / P / R)** | **29 / 4 / 2** | **25 / 7 / 3** | **25 / 8 / 2** | **31 / 2 / 2** | **25 / 9 / 1** |

No draft gets a clean C, but seat-c's O8 comes closest. Its rule 16, printed as manual text, tells the player the walk-in "cannot hurt you", and nothing in the game ever claims it can.

## 4. Best and worst of each draft

**seat-d (8/10).**
- Best: §0 maps every owner line to a rule. It is also the only draft that answers O9 the way the owner wrote it, through the bolt hole and the IPO drill (r21, r44, r47).
- Also strong: r62 for O33, and members who are invisible until they appear (§9.5) for O13.
- Worst: O22. The careful first-timer goes public on 14% of first tries. Rule 60 ends the run on the third death, which loses 24% of greedy breaches after about 100 minutes of play.
- Second worst: O12. A T. rex culls 4 of 6 (r47), and the survivors are scattered (r48). The playtest at 0:00 opens with "You are alone", so nobody jumps in during the escape sequence the owner described.

**seat-a (7/10).**
- Best: the builder and the proof behind it. The ordered walk has reveal, finale and lull (r19-21), which is the closest thing to a coaster's sequencing. The lever and free-lunch tests (results §4) are the only machine-checkable guard against a prepared player's free lunch.
- Worst: four owner rows are read away. r47 (O14) and r56 (O16) are the worst, then O9 and O33. Its rule count is also high. Hungry adjacency, habitats, three species quirks, escort fees, vet radius, defects and the founder share all cost complexity the owner did not ask for.

**seat-b (6/10).**
- Best: the link from the console to the breach. A stunned animal "learns the way out" and roams in the breach whatever its fence (r48, r60), so the stun-versus-lethal choice has a cost in person (O34, O35). The radio roll call (r56) is the cleanest way to tell the player where to find lives (O14). Its contain gate is a strong IPO (r36), which is O16 taken literally.
- Worst: it names the operations console as the first cut (O5, O34). It sends nobody out of the bunker with you (r54, O12). It visits only the top-thrill exhibits (r77, O17).

**seat-c (5/10).**
- Best: every pen breaks, and its keeper room is at the pen's centre, with an ambush if the animal is home (r48, r52). That is O17 and O33 at full strength. Rule 11 quotes the regulation verbatim.
- Worst: a 19-version patch stack. It holds an encounter cap, gunfire draw, staff lockers, tunnels that carry animals, harmless signs, a three-wave contain fight and an offer of 5 of 7 species. The thrill-seeker's breach is 17% clean and 63 minutes long, so O22 and O29 fail for the player the game rewards.

**seat-e (3/10).**
- Best: the generator picks the pair of faults that sends the player across the most public stakes, which raised coverage from 71% to 79% (§5, O17). Its console is the only one that lets the player choose a responder and a route (O5, O34).
- Worst: it breaks the brief's plain-sentence rule. Rules 31 and 44, and most of §3 and §5, are prose that no manual could print.
- Also weak: the DVE is three galleries (r5). The only weapon is a dart carbine (O31). The twist-aware builder is near dominant (O2).

## 5. Defects found

1. **All five drafts leak the twist in the manual.** seat-a r3, seat-b r41, seat-c r16 and seat-d r7 print "nothing can hurt you" as manual text, which spoils O8's "the game says it's risky". Seat-e r3 does the same in milder words ("protected throughout preview"). The rule belongs in the design and must not appear in any player-facing string.
2. **seat-d r16 measures the 500 m regulation in a straight line.** Seat-a's run history (results §5, change 2) measured that straight-line coverage lets one station cover most parks, so stations stop being a choice. Seat-d's greedy parks buy 2.1 stations against a regulation minimum of 1.8.
3. **seat-d r47 and r48 together leave nobody with you at the bunker** in nearly every greedy park. Seat-d also names a soft spot: when every station stands near the bunker, scatter costs nothing (§8).
4. **seat-d r60, the loss on the third death,** is an ending the owner did not ask for, and it lands at minute 100 or later.
5. **seat-a r47** makes scattered members walk to you. **seat-a r56** gates contain on the breach, not on the first half.
6. **seat-a §5.4.** The twist-aware hub's breach runs 24 minutes, below the 30-to-40 target. The five-relay cap in r50 causes it.
7. **seat-b r53 and r46.** The bunker's distance cuts the cull for free, because operations responses come from the nearest station *or* the bunker. Seat-c measured exactly this exploit (its v4, "bolt-hole bunkers cut the cull for free").
8. **seat-b.** The twist-aware median climbs with search budget (59% to 67%), and the greedy breach reaches 58 minutes at p90.
9. **seat-c.** Greedy clean survival is 17.4% with 63 minutes of play. r65 hands back a free member on a lone reload, which breaks the owner's count of lives. Moving the lab into the bunker and fixing the visitor centre departs from O23.
10. **seat-e.** The dominance test checks only shape families. The twist-aware builder escapes 93.4% of the time at 96.6% of the valuation. "Largest breeder" (r27) replaces the owner's "biggest, angriest".

## 6. The base

**seat-d.** It keeps 31 of 35 rows outright, more than any other draft, and it reads O25 and O34 another way in defensible terms. Its rows are the ones the other drafts drop: O9, O14, O16, O33. It is the smallest rule set (64 rules, five species, ten parts). Its §10 cut list follows O29 and O30 most closely. Its simulation passes its own fixed dominance test, and it is the only one that replays exploit recipes on fresh islands. Its defects (O12, O22, the regulation's distance measure) can be fixed inside its structure. Seat-a's would mean rewriting four owner rows.

## 7. Grafts into seat-d

1. **From seat-a, r30 and results §5 change 2.** Replace d's r16 with: "Every route tile must be within 500 m of a station, measured along the route and the station's service road." Rerun d's dominance tests A, B and D.
2. **From seat-a §4.1.** On an IPO miss, the bridge-round card names the two largest gaps between this park and the gate, in dollars. Add this to d's r45. It aims at the careful first-timer's 14% (O22, O24) and changes no number in the rules.
3. **From seat-a's `sim/levers.mjs` and `sim/freelunch.mjs`.** Port both into d's sim with seat-a's thresholds. The build fails if any lever buys more than 15 survival points per 10% of valuation, or if content-free geometry buys more than 8 points. Run both on every rules change.
4. **From seat-b r48 and r60.** "A stunned animal learns the way out and roams in the breach whatever its fence." This replaces d's r41, where a stun closes the exhibit for half a day. It gives the operations choice its breach consequence (O34, O35).
5. **From seat-b r56.** "A radio roll call names every survivor and the station where each one waits." Add this to d's r48 (O14).
6. **From seat-b r54.** "A death at the bunker door restarts you outside it." Seat-d starts most players alone next to the breaker, so this prevents the death loop seat-b found.
7. **From seat-c r11.** Show the regulation to the player as the owner's sentence, with the typo fixed: "Regulations require a security station located within 500m of all public areas." Mark it in code as owner wording with a dated comment.
8. **From seat-e §5.** Choose d's pads (r51) by the number of distinct public tiles the planned walk visits, not "farthest first". Report the share of public tiles walked as a sim output, with a target of 70% or more (O17).
9. **From all five (defect 1).** Rules that say a first-half act cannot hurt the player are designer-only. The in-game text calls those acts dangerous, as d's §9.7 already intends.

## 8. Rejects

**From the base, seat-d:**
- r60's "the third death ends the run". Reload at the last save without limit (seat-b r74).
- r43's "smart" standing order as a player option. Keep it for the headless player only, because O5 asks the player to command the team.
- The order of cuts in §10. Cut padding breakages first and the live console second, because O5, O34 and O35 all rest on the console.
- r10 and r28, the "big" footprint. It is unasked complexity (O30), and home terrain already carries welfare.

**From the other drafts:**
- seat-a r47, rejoining at relays. It breaks O14.
- seat-a r56, the breach-gated contain. It breaks O16.
- seat-a r57, the founder-share payout. It is unasked complexity.
- seat-a r9 and r10, hungry adjacency and the species quirks.
- seat-a r11, the escort fees.
- seat-b r64, the density factor.
- seat-b r11, panoramas.
- seat-b r7 and r22, roomy pens.
- seat-b's v4 rule that nobody leaves the bunker with you.
- seat-c's v10 to v19 patch stack: the encounter cap, gunfire draw, staff lockers, tunnels that carry animals and the three-wave contain fight.
- seat-c r3, the species offer.
- seat-c's lab inside the bunker.
- seat-e's fiction layer: contact prints, the hand crank and the folded map.
- seat-e's three listing floors, refund holds and reversal capacity.
- seat-e's dart-only arsenal.

## 9. Forks only a prototype or simulation can settle

1. **One member at your side (O12).** Seat-b and seat-d both found that keeping one member with you made the build dominant. Seat-a and seat-c keep one and pass. Simulate d with "one member always leaves the bunker with you" against tests A, B and D. If it fails, look for a cheaper compensation, such as a shorter strike interval.
2. **The careful first-timer's path to the breach (O22).** With grafts 1 and 2 applied, measure with unspoiled testers how many reach the IPO within 75 minutes. The target is 60% or more. Otherwise lower the gate and rerun.
3. **The effect of path-measured coverage on station count and twist-aware survival.** This needs a simulation rerun.
4. **Builder variety (O18, O25, pillar 1).** Greedy parks put a T. rex on top 95% of the time, and only 1.53 of 4 layout families come within 10% of the best. Simulate seat-a's reveal and finale bonuses (a r19-20 only) on d's route and see whether families and headliners spread.
5. **The console (O5, O34).** Prototype d's live jeep against an incident card, and against seat-e's choice of responder, to see which one plants the expectation the cut subverts.
6. **Human skill.** Every simulation's hit and evade chances are guesses. Fit them from the prototype and rerun the dominance tests at the top skill band.
7. **Breach length.** Seat-d's greedy median is 41.7 minutes. Check it against testers and apply d's own trigger in §8, risk 3.

## 10. Unasked complexity by draft (O29, O30)

| Draft | Systems or rules the owner did not ask for that cost complexity |
|---|---|
| seat-a | Hungry adjacency (r9); habitat (r8); tall, swimmer and clever quirks (r10); escort fee and errand waiver (r11, r36); vet radius (r35); novelty, reveal, finale and lull, four modifiers (r18-21); hidden defects (r37); test ride (r38); a $150M-per-pack crowd rule (r51); headline at fixed relays (r52); founder-share payout (r57); sale on the second miss (r45); glass tunnels; eight species |
| seat-b | Roomy pens (r7, r22); panoramas (r11); build-up bonus (r20); founder premium per risk point (r32); founder's footage (r40); bad ground (r39, r59); density factor (r64); flares; door once (r54); full refunds (r4); daily upkeep; lurk, roam and home zones; gate notice odds (r80); repair noise (r79) |
| seat-c | Species offer (r3); seed Spectacle sets the budget (r4); blur (r21); pacing clamp (r22); VIP tour (r39); console knockout near the bunker (r34); strongpoint distance in injuries (r36); 15% encounter cap (r54); tunnels that carry animals (r55); gunfire draw (r56); staff lockers (r59); free member on a lone reload (r65); harmless signs (r66); three-wave contain fight and the overrun ending (r70-71); two weapons; seven species |
| seat-d | Big footprint (r10, r28); home terrain (r11); rock view factor (r26); second view at half (r29); attendance ramp (r34); standing orders (r43); stun closes the exhibit (r41); pads (r51); growl (§6); third-death loss (r60) |
| seat-e | Reversal capacity (r12); right-angle reveal (r10); older-stake tie-break (r9); coverage-front formula (§3); refund holds (r22); latch-strain forecast (§3); three listing floors (r24); a warrant that forbids lethal clearance (§3); shutter-handle isolation (r31); sound propagation (r33); contact prints, folded map and hand crank |

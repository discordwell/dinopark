# Engineer's judgement: who can ship it

Lens: does the sim run and match the design, and what does the design cost against the builder as built (`src/core` 16,940 lines).

## What I ran

Each `node sim.mjs`, one at a time, diffed against the saved output. All five run (A 53 s, B 8, C 5, D 25, E 6). Each output is identical to the saved one except the run time, and E's is byte-identical. Every number I checked in the designs matches the output; the one slip is C's "6.3 s" run time. No draft loses on honesty. All five are real grid models, not formulas wearing a grid. Caveats for all: minutes come from guessed seconds per action, and A sets that guess per player (18 s money, 34 s advisor), so A's "14.5 against 22 minutes" is mostly the guess. Night danger is invented everywhere, and no animal moves.

## One fact that changes the plan

The owner's first ask needs no redesign. `src/testing/parks.ts` already holds five prebuilt parks (`PLANS.THRILL_SEEKER`, `CAREFUL`, `LINEAR`, `SPRAWLING`, `TWIST_AWARE`), and `generateBreachLevel(park, risk, seed)` takes a `PublicPark`. `?attack=now&park=careful` on the current core is half a day and should ship tonight. B ("`parks/*-7.json`") and E ("the sim's `parks/advisor.json` … as the layouts") tie the test parks to sim JSON. That JSON is an occupancy grid, not a `ParkState`, so the owner would wait for the redesign before he can test the night. A and E at least put the job "first".

## Scores

**E, Front and back (stars): 7.5.** The rules are the cheapest to make legible. Three stars are three distance checks: "a pale path tile touches the pen", "within 14 lane steps of a keeper yard", "no lane, keeper yard or security station within 2 tiles". The gate sign's next-want icon replaces most of the advisor. It reuses `service-road` as the lane, `tunnel.keeper` as the underpass and `station.ammo` as the armoury. New art is one yard and three icons. Costs: `park.walk` becomes two stored tile sets (a save change; service roads are derived today) and the generator gets six levers. 14.5 agent-days is believable. Its faults are measured and admitted. "10% on the goals separates easy from hopeless" (advisor misses 0.18 rounds at −10% and 3.69 at +10%). The careful player has "build phases with no sensible move 43%", 34% because no pen fits. Stars do not separate the players: "59 to 63% of pens at three stars". These are tuning and land problems, not structure.

**A, Front and back (exposure): 7.** Same idea as E, closer to the build: the seat, strongpoint, sirens, bridge and contain survive. It costs more in the UI. Pens turn ("Turn it with R"), the ghost has two ends, and the exposure rule is one A calls "the hardest rule to read": a staff cell 2 away counts "when … the halfway cell (rounded toward the walk) is not a pen, building, forest, ridge or hedge". That rule separates nobody: 24 exposed walk cells at the median for all three players. "Runs ever stuck 95%" for the careful player. 13.5 agent-days is fair.

**D, Seen and unseen: 6.5.** The most honest estimate ("about 16"). Line of sight is cheap to compute but dear to show. "A gold line to each pen it would see, a red line from each guest cell that would see it, a blue ring for its reach" is a new overlay system in `builderView.ts`, and D itself fears "Line of sight may read as fiddly". The sim confirms its own first risk: the optimiser's first bells are "Series A 100%, Series B 100%". The owner's "I was never near failing" stands for a skilled player.

**B, Themed districts: 6.** The cheapest core to compute: adjacency to a 2×2 plaza plus tag counts. But "about 8" agent-days ignores what B tears out: "fence tiers as a choice", "keeper tunnels", "habitat, hunger and hidden defects", "the fear band and the multiple", and "the four-day week becomes continuous days". Each of those is read by `generate.ts`, the bots or the console. Deleting the fence tiers removes the night's "who is loose" and the owner's shoot-yourself-in-the-foot choice. In the sim, "A wanted part had no legal spot" in 50 to 64% of games, and the follower is "listed below the goal 92%". The careful park's night passes "64%" of pens, against R99.

**C, Charter: 4.5.** Cheapest and smallest (8.5 agent-days), and its own sim shows it is not a game. "Only chapter 3 is ever missed (17%)". Chapters take 0.7 to 3.5 minutes. The whole half is "11 to 13 minutes". "Land is ample, so the owner's retrofit squeeze … is weak." It also deletes the seat risk, the week, the drill and the bridge, which the generator's `risk` input depends on.

## Ranking

E, A, D, B, C.

## Best idea from each draft that did not come first

- **A:** "every round start saves" and `?attack=now` alone uses the last autosave. The owner can test the night on his own park too.
- **D:** "A works moves for $1M". This is the cheapest fix for E's land lock, which the bots cannot reroute around.
- **B:** "A well-secured park is aimed 10% above the middle, a careless one 10% below". It is the only draft whose corrected danger ends with the careful park hardest (37.5 against 34.0), as the owner asked. The other four keep the order.
- **C:** each round's objective is a demand from a named outside party with a deadline ("THE MINISTRY … Inspection: day 3"). Direction for the cost of a card's text.

## Flaws that would sink a draft

- **C:** its sim proves the first half is too easy and too short to be "a full game in its own right".
- **B:** deleting fence tiers guts the night's loose-animal logic and the foot-shooting choice. The 8-day estimate counts none of the rework that deletion forces.
- **E and A, if left untuned:** the land cliff ("no pen fits anywhere" in up to 34% of phases) will read to a person as the game refusing clicks, which is the walk wall again.

## What the final design should be

1. **Ship the attack now, on the current core (0.5 days).** `?attack=now&park=<plan>` uses the existing `PLANS`, plus A's autosave at each round start. Once the new core lands, point it at the new bots' parks.
2. **Core: E's three stars** (Seen, Kept, Unspoilt), with the path and lane laid automatically, strips opening by round, and the next-want icon on the gate sign. Keep A's kept systems (seat, strongpoint, sirens, bridge, contain) instead of E's deletions to limit churn. Add D's $1M move for buildings and pens, and retune the goals off the cliff (re-run E's `GOALS=` sweep until ±10% moves misses by less than one round).
3. **Rounds** carry C's named-party demands as the objective line.
4. **Night:** E's levers, aimed as B aims them (secure +10%, careless −10%).
5. **Order:** rules and bots first (the sim ported as the test oracle), then the builder UI, then the generator. About 13 agent-days, four elapsed in parallel lanes. New art: keeper yard, three icons, the stamped letter.

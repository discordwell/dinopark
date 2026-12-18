# Engineer's judgement: the night's core, round 3

Lens: does each sim play its design's rules, can the real pure core measure its targets, and what does it cost in
the night as built (`src/core/breach` 2,099 lines, `src/level` 1,918, data 1,037, `src/game/fp` 2,444, `breachBot.ts`
961 [research: inventory section 7]). [ran]: my run of the draft's `sim.mjs`. [probe]: that sim run once from a pipe
with one line changed, nothing written. [research] names the file. Sizes in agent-days are my guesses.

## What I ran

Each `node sim.mjs` from its own folder, one at a time, on this shared machine [ran]:

| Draft | Seconds | Design says | Printed table against design.md |
|---|---|---|---|
| A, short of rounds | 4.2 | about 5 | identical |
| B, the hunter | 8.6 | 8 to 11 | identical |
| C, the rifle | 22.3 | nothing | identical |
| D, Wake | 8.2 | about 6 | identical (both tables) |
| E, inside out | 16.6 | nothing | identical |

All five read the six parks, walk the parks' own edges at 3 m/s and settle fights with aim and counts; B (1 s ticks,
movers on the graph) and D (fights stepped at 0.1 s) model time most closely. Every skilled player decides: A prices
each course in seconds, B times its moves against the hunter, C and D play each option 40 and 16 times on a copy, E
scores goals in minutes and men. Every first-timer mostly follows the lead with dice. The faults are in some columns.

## What the real core can measure before any screen changes

`node tools/night-trace.ts ... json` already prints minutes, deaths, the detail dead, the first animal near, the
longest quiet, rounds left, armed at, ran dry, shots and strikes [research: night-trace.ts lines 256-261], which
covers every draft's minutes, losses, rounds, dry nights, men, first weapon and quiet. No draft's decision share is
measurable: `breachBot.ts` logs no choices. D's definition (two or more options, none better in every cost) is the
one a tick bot can compute. B, C and E set the band by playing the night before serving it. A real night costs about
3 s in the core (27 s for nine [research: inventory m1]); by my count of their loops that is about 840 nights a park
for B, 1,100 for C and 200 for E, ten minutes to an hour at the cut, or a second model of the night in `src/level`.

## Ranking: D, A, E, C, B

**D, Wake (7).** Its sim is closest to the core. Sight at 18 m dark and 36 m lit, warning at 1.5 s, waking at 5 s,
R125's 2 s stand and R123's 6 s busy window are the built numbers. It keeps more code than its labels say: the
truce clocks in `attend`, saves and reloads in `hits.ts`, stations as refuges, flares, large animals, sprint, crouch
and the map's blue ink. It deletes the power chain (`power.ts`, the dark stations and the door's relay in
`generate.ts`), the 45 s and 5 s holds and the horn's search, the strike by cells walked, contain, R117's truce
packs and the 65%/85% rolls. Its headline goes to the last noise, a change of target in `stepHeadline`, which already
walks to a flare or its pen. Its band is a weighted danger sum pulled 80% to the middle, today's shape, and needs no
oracle. Faults in its evidence: "fights the player caused" is counted on the same line as every fight (sim line
296), so it is 100 by construction, and the charges of large animals and the headline go through another function
and are never counted. The first weapon is a constant (20 s, 32 s). Rounds left 0 follows from racks at 1.0 of the
need and a siren that wakes everything still asleep. First to fail is content: its generator places 6.6 to 8 compy
packs a night on the reference parks and 1 to 2 raptor packs [probe, 20 seeds], and compies take no member. D says
it: "A night of pests may not frighten." Its table shows 130 to 219 s with no decision on every column. Both are band
weights and cheap to move. Size: about 11.5 agent-days (steps below). New art: brass on the rifle, rounds standing on
a rack's shelf, eyes on a sleeping pack, a siren. It puts `gate.keeper`, `building.yard` and `prop.sign.scene`, which
the kit has, to work.

**A, short of rounds (6.5).** The clearest shortage, and a skilled player that truly prices each course. It keeps the
opening, the map, the horn and the large animals as ground. It deletes the door's relay, the long holds, dark
stations, flares, saves and waking, the sight clocks, the loudness of shots and sprints, compy packs and the rolls.
Its truce is a cell rule (a pack sees you in its cell or a lit cell beside it) with no first-person form, so the core
would keep its clocks and retune them. Two columns are set by hand, one is loose. The first shot is a scripted lone
raptor at 45 s (`BAND.firstAt`). The quiet column stays under 90 s because a director puts a pack ahead after 40 s
with nothing seen. A skilled choice counts as real when the gap between options is within the whole cost of the best;
its stricter hard column reads 42 to 63% skilled and 19 to 31% first-timer [ran]. The first-timer loses 0 of 20 on
all three reference parks. With the director's mercy to an empty rifle removed it loses 0, 3 and 3 there, and 5 to
11 on the six-round parks [probe]. A night is lost with men still waiting in stations (rule 4 counts only the men
with you): R116 records that failure. It shows a waiting member behind a station's panes, against the owner's words
in R108. First to fail is the director, as A says: "The simulation has no lines of sight, so it cannot tell whether a
player would catch a pack appearing." Size: about 13 agent-days. New art: the brass row, brass on a rack seen through
station glass, the heavy gun and its shells, the job boxes. Keeper bodies and the lit handlamp are in `dressing.ts`.

**E, inside out (6).** The best answer to what the park does. Kept hunters sleep at their own back gates, a scene's
pens share a floodlight, an armoury's shells are the one answer to a stegosaurus. A down is caught by the nearest
waiting man, the one version of waiting men that never loses a night with men alive. Its fight rule gives the rifle a
mechanical reason to fire in the light: a raptor is in sight about 3.5 s before it lands on lit ground and 0.5 s in
the dark. It keeps the opening, map, lead, R121's racks, large animals, the endings and sprint. It deletes the door's
relay, holds and horn, dark stations, flares, crouch and saves, and lights the guest path from the cut, which changes
the look the strangers met. Two throws a pen double the switches. Its quiet column misses (74 to 111 s on the
reference parks, 110 to 170 on the six-round parks) and its timelines hold minutes of breaker, walk, breaker. The
first-timer's counted choices are about half goals the lead picked (6.6 to 8.2 a night [ran, `CAUSES=1`]); E: "The
first-timer follows the lead through most of her counted choices." First to fail is its band, about 200 real nights
at the cut as written. Size: about 14 agent-days. New art: a floodlight mast and a breaker box, which E names.

**C, the rifle (5).** The cheapest, and it keeps the most: opening, map, lead, flares, large animals, the headline's
strike by cells walked as the stalker, the strongpoint and the endings. It deletes saves, dark stations, sprint and
the sight clocks, which become notice rates (40% in the lamps, 25 in the dark, 12 crouched). A rate rolled as you
pass is a die the player cannot see; the core would have to make it a clock again. Its evidence is plain against
it: the skilled player ends the reference nights with 7 or 8 rounds, spends 0 men on five of six parks and passes
100% of packs [ran]. That is "never short of anything" for any good player, and C names the cause: "One band, set by
the first-timer." Its band plays about 1,100 nights a park at the cut. Size: about 9 agent-days. New art: red lamps on
the relay box, a rack's count in a frame.

**B, the hunter (4).** The richest model and the dearest build. Its own rule, "Only the headline kills.", leaves the
rifle killing nothing on any row (kills 0); the owner asked for "fodder velociraptors that jump at you". It deletes
the packs, the truce and warnings, the compies, saves and the large animals' attacks, most of `animals/step.ts`
(1,002 lines), and builds a hunter that hears every hold, trails, rests, learns and is shot to a stop; today the
headline is no actor and cannot be shot. Its quiet column counts every second the hunter rests or feeds as heard.
Counted by distance alone, the six-round parks run 115 to 168 s against the printed 42 to 130; the reference parks
stay 0 to 56 s [probe]. Its logged decisions include "keeps on" and the lead's relay. Its band searches 18 settings
on 40 nights each at the cut. First to fail is the hunter on the real nav: a triceratops that trails, trots home and
feeds is new pathing and animation that a person judges by eye. Size: about 17 agent-days. New art: a feed bell, the
hunter's trot, search and feeding.

## The winner: D, and why

D wins on evidence and cost together. Its sim runs on the core's own numbers, so its table is the nearest to what
`night-trace` will print once the rules land. Its targets are night-trace's columns plus one decision log. Its band is
a formula in today's shape. It keeps what already works in code (truce clocks, saves, stations, flares, large
animals) and deletes what all five drafts delete. Its loop gives the rifle the job the inventory says it lacks: a
first shot at a sleeping pack chooses where and when the fight starts. Its faults are band weights and one counter.

## What to combine

- **From A:** the shortage made visible. Brass on the rifle and on each rack, racks at 0.75 of the need, and K of M
  jobs (all but two) as the route choice. Keepers' bodies with 2 rounds on the long walks use dressing the kit has.
- **From C:** red lamps on the box, one per pack in earshot, read before the hold; called packs come one at a time.
- **From E:** the window to shoot set by sight, lit against dark. If men wait at stations at all, E's rule that a down
  is caught by the nearest waiting man, who is spent.
- **From B:** the headline's rest after a stop as a window for a job or a rack; a noise near a loose animal feeds it.
- **For D itself:** raptor packs at the jobs, compies as noisemakers that shriek and run, and D's decision definition
  written into `breachBot.ts` and `night-trace.ts` as the common measure for whatever wins.

## What must not survive

- A band that plays the night at the cut (B, C, E). Tune a formula offline with the core's scripted players, as 04 did.
- Columns met by construction: D's fights-caused counter and constant first weapon; A's scripted raptor at 45 s and
  its director standing in for the quiet measure; B's resting hunter counted as heard; A's loose test for a real choice.
- Men waiting in stations who do not count when you die (A, C, D). R116 quotes the stranger: "death with no screen, no
  word and no detail member, just the door plaza again". A member seen behind panes (A).
- Notice dice in place of sight clocks (C).
- "Only the headline kills." (B), and with it the deletion of the pack and truce code.
- A director's mercy that keeps every first-timer alive on the reference parks (A), and a night of compies (D).

## Does the night need a new core?

Partly. It needs a core sentence that tells each lane what a minute is for. It does not need a rebuild. All five
drafts keep the loop the night has: walk to a job, the job's noise brings a pack, shoot it or a man pays, refill at a
station, reach the strongpoint. They agree on six changes, and each is data or a deletion in a named place: the rifle
in the first minute (all five; `AMMO`, `DOOR`), dark stations and the power chain gone (all five; `power.ts`,
`generate.ts`), holds of 3 to 30 s for today's 45 (all five; `HOLDS`), a hit that always costs a man (all five; the
rolls in `hits.ts`), racks at 0.75 to 1.0 of the need for today's 1.5 (A, D, E; `BAND.ammo`), and the strike by cells
walked replaced by a pull from noise or lamps (A, B, D, E; `stepHeadline`). The inventory shows the built night fails
as tuned: skilled players end with 9 to 12 rounds and 0 to 2 lives spent, behind a 45 s hold and a lead to one
station. What is new is reading: counts the player can see (brass, a rack's rounds, red lamps, the faces row) and a
band whose packs are raptors. Mend it under D's sentence and measure each step with `night-trace` before the screen
changes. Only B needs a rebuild, and B is last.

## Building D in the existing code, each step ending in a check

1. Power chain and door's relay deleted; rifle, 6 rounds, flare by the map. Check: armed at 40 s or less on all
   nine `night-trace all all` nights; `firstRifle.test.ts` rewritten. 1 day.
2. 6 s holds in any order, horn search gone, a done job lights 72 m, the last job's siren. Check: rulings tests and
   night-trace minutes. 1.5 days.
3. All asleep at the start; a noise wakes all in earshot. Check: `truce.test.ts`, `warnFirst.test.ts` on R1, R2. 1.5.
4. The headline walks to the last noise. Check: a test that it never reaches you without one. 1.
5. A member always dies and kills what struck; two downs lose; the woken stay awake. Check: `detail.test.ts`,
   `secondDeath.test.ts`. 1.
6. The band: tour, raptors by the jobs, compies on long legs, racks. Check: the six parks' table against the sim. 2.
7. `breachBot.ts` weighs hold, shoot first and flare and logs decisions. Check: D's targets in night-trace. 2.
8. Screen: brass, a rack's rounds, sleeping eyes, the siren, C's red lamps. Check: the look tools' captures. 1.5.

About 11.5 agent-days, steps 1 to 7 in the pure core before any screen changes. A's K of M board adds half a day.

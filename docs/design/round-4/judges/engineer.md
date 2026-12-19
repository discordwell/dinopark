# Engineer's judgement: from a zoo to experiences, round 4

Lens: does each sim play its design's rules from the research's parks, or does a hand-set number make the table; do
its players decide; does the table move as claimed when one number moves; and the cost in `src/core/frontback` (4,090
source lines) and the builder's screen (3,786) [research: builder.md 5]. [ran]: my run of the draft's `sim.mjs` from
its folder, one at a time. [probe]: a /tmp copy with one number changed, or the draft's own flag. Days are guesses.

## What I ran

| Draft | Seconds | Printed table against design.md | Night facts given to `proxy.mjs` |
|---|---|---|---|
| A, 06 with numbers | 4.7; `--ablate` 28 | identical, ablation too | every ground's raptors 12 to 36 m off the walk (line 42); walk clamped to 1,500-2,100 m (line 732) |
| B, from the night | 0.7 | identical | grounds 12 m, pens 96 m, large animals 24 m (lines 396-401); cut day and Act spots copied from today's game (69-70) |
| C, drive, hunt, ride | 10.0 | identical | rule 12's jobs chosen, the walk routed on paths, lanes and the lit track, each pair's distance measured (743-796) |
| E, the ground only | 21.0 | identical | jobs chosen, a straight-line walk, each pair's distance measured (432-480) |

All four read the end-of-round-3 parks and `rounds.json`, play rounds 4 to 6 day by day with the Act and the stars,
and call the proxy at the cut. Each has a follower, an optimiser, a careful player, a pens-only player and a
first-timer, and in each the optimiser ranks moves by guests a dollar. Five findings hold across all four:

1. Every floor rests on one change to rule 12: the night's walk goes through every ground. Without it A's floor is 0
   of 20 on every player [ran: `--ablate`], and C's careful player falls from 25 in reach to 13, with 12 of 20 parks
   under 22 [probe: no forced far-gate job]. It is a change to `band.ts` (565 lines), and the first thing to build.
2. The follower's 60 to 80 percent is tuned, and on a knife-edge in every draft. A fifth to a quarter off a raptor's
   guests (A 40 to 30, B 40 to 32, C 24 to 18, E 50 to 40) moves the follower's rounds 4/5/6 from 70/65/80 to 25/40/50
   in A, from 65/75/60 to 55/30/30 in B, from 75/65/70 to 30/60/40 in C, and from 80/70/70 to 60/30/15 in E [probe,
   each]. The sims show that asks can be found, not where they lie; `core-table` on 200 seeds must set them again in
   the real core.
3. The length row measures the clock. Rounds 1 to 3, from the same follower files, take 6.2 minutes in A (8 s a
   click), 30 in C and 72.5 in E (stranger I's own minutes) [ran]. Only a comparison on one clock says anything: B 64
   minutes for rounds 4 to 6 against 71 for today's, C 28 against 41.
4. The night row cannot separate them. In reach 24 to 34, first-timer nights lost 8 to 18 of 100, 10 of 12 targets
   met, and the same two missed everywhere (need.md 6 and 8). The proxy is good to about a factor of two.
5. The sixth thing, the drag, is a storyboard in all four. No sim can show it; a stranger must.

## Ranking: C, A, B, E

**C, the drive, the hunt and the ride: first.** The truest sim, and the only draft the brief lets win: fixed point 11
says "nothing that deletes the tower can be the round's result", and C keeps the tower. Its night facts come from the
park it builds; it stakes the Ice Age on its own land and cuts by part or bell; it buys towers and scores them with
R145's large and colossal. It shows 1 (no scripted park under 22, each logging where its raptors live), 2 (follower
75/65/70, pens alone 0), 3 (both ways on 20 seeds: breeding wins 7 and 3, buying 12 and 14), 4 (the only draft
measuring the half with three experiences and towers: 59 minutes on its clock, today's rounds 4 to 6 at 41) and 5.
One number is set by construction: owned on the ground is 2.5 a cell of length times the persona's fixed drag (10,
11, 10, at least 9), and the lodge keeps 22. With the raptor's draw cut to 18 the count stays 31 and the follower's
round 4 falls to 30 percent [probe]. The floor holds because it is built into the drag, and the players never choose a
size. Its careful player meets round 5 on time on 0 of 20, a scripted wait for $15M over the tyrannosaur. It keeps
`scenesOf` and the bonus, re-keyed to built towers; only `SCENE_NAME`, the advisor's scene line and
`LETTER_NOTE.tourism` go. Its two gates match `grounds.ts` on main (front on the path, back on the lane), and the lodge
uses `certify`. It needs land: on 30 columns with parcels at 24/26/29 the follower meets 45/40/15 percent, 14 of 20
cuts come at the bell, and one park gets no ground [probe: `--cols 30`]. Size about 15.5 agent-days (steps below).
Art: the most, about 18 pieces, six of them tower looks, with a hunting party walking behind a guide and saddled
animals carrying guests. First to fail: the land, and with it the site at 40 columns.

**A, 06 with numbers: second.** The best-kept evidence. Every change the sim forced is listed and taken back one at a
time; I reran `--ablate` and it matches. Its players choose by gain or gain a dollar, the optimiser sizes a ground to
the gap, and buy against breed is played both ways from round 5 on every seed (breeding wins 15, 10 and 12 of 20). It
shows 1, 2 (70/65/80), 3 and 5. Its 4 is the 8-second clock: 14.5 minutes for the half. Two numbers are set by hand:
every ground's raptors sleep 12 to 36 m off the walk wherever the walk goes, and the walk is clamped into the band. A
says the first itself: "Read the other way, 0 of 20 parks reach the floor, whatever they own". It moves as it claims:
at 30 guests a safari raptor the follower meets 25/40/50 and two optimiser parks pass 40 in reach; with pens at 0.9 a
round, pens alone meet round 4 on 55 percent [probe]. It deletes scenes (written before fixed point 11, not marked
down; the tower costs about 1.5 days to bring back). Site 38 columns: its own ablation gives 20/5/35 on today's parcels
and 45/40/65 re-cut. Size about 14 days, 15.5 with the tower. Art: two eggs, a buying card, a safari truck, a lodge
with a hide, a stable and saddles for three kinds, a hatchery with its board, a poster, an arrow, a strip floor.
First to fail: the walk through two or three grounds as well as the jobs runs past 2,100 m on the larger site; the
band drops a ground and in reach falls to 10 (its row "rule 12 unamended").

**B, from the night backwards: third.** The fastest sim and the clearest reasoning from need.md; it keeps 30 by 20,
so it touches neither `SITE` nor the night's generator. More of its table is set by hand than in any other draft:
every distance to the walk, and the cut's day and the Act's buildings copied from the same park in today's game, so
round 6's land and the Ice Age are not played. The pens-only floor is the lenders' 24 raptors; with `--lenders=0` that
park holds 2 in reach [probe]. Breeding barely matters: "Bred raptors barely reach the night: a median of 0 or 1 bred
by the cut", the money is a few $M, and with the draw at 32 breeding wins 12 of 18 and 17 of 20 where it won 7 and 10
[probe]. Its readable cause is good: under a rival's bid of 35 percent buying won 9 of 12, at 55 and over breeding won
11 of 16 [ran: `--breed`]. It shows 1 (pens-only by the lenders), 2 (65/75/60), 3 weakly, 4 on stranger I's clock
with no tower, and 5. It deletes scenes. Size about 12.5 days, 1.5 of them the lenders. Art: 11 pieces, among them a
plant-eater carrying guests in four kinds. First to fail: the lenders, who lay raptors the player did not choose and
take down the player's pens.

**E, the ground and nothing else: fourth.** The cheapest to build (about 8.5 days: a ground, a stretch, breeding, a
"+" on the sign, a licence card), the least new art (6 pieces), the site kept, and night facts measured. It cannot be
the result. "There is no riding of animals, no taming and no hunt." stands against the owner's "They want to, like,
tame and ride dinos. They want to shoot them (raptors are great for this).", which the round may not overturn, and it
deletes the tower. Its floor is the licence: owned 30 [27-30] is the cap of 30. At a cap of 40 the follower owns 33,
the careful player 39, and the follower meets round 6 on 100 percent; with the draw at 40 owned stays 30 and the
follower falls to 60/30/15 [probe]. Asks of 1,800, 2,300 and 2,550 make rounds 5 and 6 pens behind a greyed "+".
Its first-timer is the follower with a $1M slip one click in ten. It shows 1 (by the cap), 2 for the follower only
(the optimiser meets round 6 on 70, under 04's 85), 3 (breeding 40, buying 20 of 60), 4 (113 minutes on stranger I's
clock, one experience, no tower) and 5. First to fail: the licence card, a rule the player has to read.

## Winner: C

C is the only draft whose night is measured from the park it builds, the only one that plays round 6's land and the
cut on its own map, and the only one that measures the half with the tower and three experiences. Its ground is the
core's ground, and it keeps the scene code where the others delete it. Its faults are a count fixed by the drag, a
careful player scripted out of round 5 (an afternoon each in the sim), and land, the cost to settle before any growth.

## What to combine into C

- From A: the ablation harness as the synthesis sim's rule (every number the sim moved, taken back one at a time), and
  A's player who sizes a ground to the gap, so the count is the player's choice and still has to reach the floor.
- From B: the stable on a plant-eater pen the park already has, in place of a second ground. It saves about 40 cells
  and the plant-eater ground's art, and is the first thing to try for keeping 30 columns. The rival's bid as a stamp
  on the egg's price, the one cause of buy against breed a player can read.
- From E: buying with the "+" on the ground's sign in place of a separate card, the far fence dragged to stretch, and
  E's clock: stranger I's measured rounds 1 to 3, with today's rounds 4 to 6 on the same clock beside the new ones.
  From B and E both: the night's kills gone from the grounds the next morning, so the morning has a thing to rebuild.

## What must not survive

- Distances to the walk set by hand (A's 12 m for every ground and its clamped walk; B's 12 m and 96 m, its copied
  cut day and Act spots). The synthesis routes the walk on the park, as C and E do.
- A count fixed by a constant (C's drag length per persona, E's licence cap as the floor); B's lenders and their
  crew taking down pens, which are rule 12's raptors from nowhere moved into the day.
- E's day with no hunt, ride or taming; the deleted tower of A, B and E; minutes at a guessed seconds a click set
  against 04's 15 to 25 (A's 14.5, E's 24 at the drafts' pace).
- Asks tuned on one sim kept as rules. `core-table` on 200 seeds sets them once the rules are in the core.

## 06 section 7, decision by decision

1. Zoo first, one experience a round: stands. All four keep the zoo; A's ablation shows two grounds in one round drop
   the careful player to 0 percent in round 5 and put 4 of its parks under the floor.
2. The ride and the hunt together: overturned, on the same ablation. The hunt goes in round 5 beside the tyrannosaur,
   where a lodge certified as the armoury meets s.11 cheaply; the ride goes in round 6 (A, C).
3. Where the tower is taught: 06's lean stands, round 2 at the owner's moment (C). Keeping `scenesOf` costs less than
   deleting it and its tests, but rounds 2 and 3 must be measured with towers: "Rounds 2 and 3 now have towers and were
   not simulated with them." (C).
4. Tame animals harmless at night: stands for animals tamed on a ride. Plant-eater pens are the night's 3 to 5 large
   animals (need.md 2); a stable on a pen (B) takes one out, which the night's table must show.
5. The lodge's racks as the night's rounds, the lodge as the armoury: stands. The lodge is a station kind with a rack,
   its rounds still set by rule 12 (1.6 a raptor awake, no rack over 12), and `certify` already exists.
6. Rivals as a letter, an egg price and a pen that draws less: stands. The fading pen is one multiplier in `readPark`
   (A, B, C use it; E does the work with asks up to 2,550). The price's trend must differ by seed, or buy
   against breed is no choice. First place is one line in a letter.
7. The night adds nothing, even on a thin park: stands. Every scripted builder reaches the floor in all four sims; the
   pens-only park's thin night (2 to 8 in reach) belongs to a player who missed rounds 4 to 6.

## Building C in the code, each step ending in a check and a playable publish

1. Night first: `band.ts` takes each raptor ground's far gate as a job and walks its lit track; no adding hand. Check:
   `night-trace` and `core-owned` on the three late test parks (main's `LATE_PARK`), 22 to 34 in reach. 1 day.
2. The rounds' numbers and the fading pen, the yawn on the sign. Check: `core-table` rounds 1 to 3 unchanged;
   `check:first-half` passes. 0.5.
3. The ground as an act (drag from a front gate, 2.5 raptors a cell of length, guests a head, stars, s.7 over the
   track) and eggs (price by seed, the crate of 12, hatching overnight). Check: frontback tests, `core-trace`. 2.
4. Scripted players drag to the gap and stock; land checked on 30 columns. Check: `core-table` on 200 seeds, follower
   60 to 80, pens alone 0 in round 4. 2.
5. The screen: the drag, the red, the "+", the advisor's lines; `check:first-half` lines 214, 383 and 387 re-keyed;
   `spoilers.test.ts` over every new line. 2.5.
6. The hunt: the lodge as a station kind, permits, the take over 22, certify at $4M. Check: `core-table` round 5. 1.5.
7. The ride and the hatchery. Check: `core-table` round 6; buy against breed both ways on 200 seeds. 2.
8. The tower from round 2, the owner's line, R145's marks. Check: `fbScene` tests, rounds 2 and 3 re-measured. 1.5.
9. Only if step 4's land fails: `SITE` to 40 columns. It is read by 26 non-test files, on 67 lines by width or height
   [ran: grep]; a cell id is `y * width + x`, so the research parks and every fixture shift; `distancesTo` in
   `src/level/generate.ts` scans every cell for each step (lines 251-271), 600 cells to 800, 1.8 times the work a call;
   the night grows from 720 to 960 m across, and the night's map and the builder's framing change shape. 2.5.

About 15.5 agent-days with the larger site, 13 without. Steps 1 to 4 run in the pure core; their publishes play as
today's game with the new numbers, and the screen changes from step 5.

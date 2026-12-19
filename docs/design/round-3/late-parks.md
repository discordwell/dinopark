# The late test parks, grounds read (core nine, gameplay fifteen)

The night on core nine's late test parks (compact, sprawling and exposed own 40, 43 and 52 raptors, 22 of them on two
grounds each) with the grounds read as src/level/ownedNight.test.ts builds the night (`night-table --grounds`, until
`parkStateOf` carries them), the band's pull 0.5 (R134, as core sets it next), as published since the owner's rulings
(the rifle at the door, a hit of your own first, a man only for a hurt player). lane/oracle e152b95e (lane/gameplay
2ffdbf25 with core 60f1a92b), 20 night seeds a row, both profiles, no order (the six-round parks have no grounds and
are the band tables' rows); dinopark-w1 at 3 processes, 18 min. Judged against 05 section 8 as amended (men lost
skilled 0 or 1, first-timer 1 or 2).

- **The late parks are quiet nights.** Idle minutes 54 to 84% for the skilled player and 30 to 70% for the first-timer
  (target 10%), the longest stretch with nothing at stake 141 to 860 s (target 90). The band places 32, 26 and 32 raptors
  awake (`tools/core-owned.ts`; the same at pull 0.3 and 0.5), but the skilled player meets 1.2 to 1.4 packs a night on
  compact and sprawling and passes 99% of the packs it meets on exposed, where it fires 0.1 shots a night.
- **Nobody is hurt and no man is lost.** Men lost: 0 by median on every row, 0.00 to 0.15 a night by mean (first-timer
  target 1 or 2). Hits on you: skilled none; first-timer 0 to 0.6 a night, of which 0.05 to 0.45 mended before a second
  came. No first night is lost in 120.
- **Rounds are left over.** The skilled player ends with 11 or 12 rounds (target 4); the first-timer runs dry in 1 to 8
  nights of 20 (target half).
- **Met:** the first shot within 120 s on 4 rows (11 to 16 s on compact and sprawling), first nights lost on all 6, minutes
  on 5, kills on 5. The table's 61 of 120 counts the six-round rows too, which have no grounds.
- **R139:** 20 hits in the 120 late nights, 4 bare.
- **Read:** the grounds' 22 raptors stand in their grounds and the walk does not pass them; on these parks the night needs
  the grounds' packs to come to the walk (a ground's gate on the path is a job place: its horn could call them), or the
  walk to pass the grounds. Gameplay's own 10 seeds (lane/gameplay a05c13b3) agree: first-timer men 0.0 to 0.3, idle 56 to 90%.

## The late test parks, grounds read (core nine, gameplay fifteen), as published, pull 0.5

05's held decisions (Addendum 12, 14): every switch off (as published since the owner's ruling of 2026-12-19). The band's pull (R134): 0.5 (--pull). The night reads the park's grounds (--grounds).

Printed by `node tools/night-table.ts` (240 nights, 19 min): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **61 of 120** row targets. The sim on 05's parks meets 93 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 70 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-1, ft 1-2) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 11 met (77 / 17) | 6% **miss** (55% / 53%) | 81% **miss** (0% / 11%) | 860 **miss** (56 / 111) | 0/20 met (1/100 / 1/100) | 17.9 **miss** (10.2 / 16.3) | 12 **miss** (2 / 4) | 0 met (0 / 0) | 10% **miss** (26% / 15%) | 8 met (6 / 9) |
| compact | first-timer | 14 met (11 / 11) | 24% **miss** (56% / 47%) | 56% **miss** (4% / 18%) | 257 **miss** (73 / 150) | 0/20 met (2/100 / 5/100) | 17.6 met (8.4 / 16.5) | 4/20 **miss** (46/100 / 47/100) | 0 **miss** (2 / 1) | 39% met (10% / 24%) | 8 met (8 / 9) |
| sprawling | skilled | 13 met (105 / 9) | 11% **miss** (62% / 79%) | 84% **miss** (2% / 9%) | 552 **miss** (77 / 102) | 0/20 met (2/100 / 0/100) | 10.4 met (12.2 / 13.9) | 12 **miss** (0 / 8) | 0 met (1 / 0) | 23% **miss** (21% / 24%) | 6 met (9 / 9) |
| sprawling | first-timer | 16 met (11 / 11) | 25% **miss** (62% / 62%) | 70% **miss** (10% / 14%) | 366 **miss** (99 / 131) | 0/20 met (1/100 / 6/100) | 13.2 met (10.4 / 19.3) | 8/20 **miss** (41/100 / 50/100) | 0 **miss** (1 / 2) | 9% met (9% / 16%) | 8 met (8 / 12) |
| exposed | skilled | 591 **miss** (1 / 79) | 20% **miss** (75% / 50%) | 54% **miss** (0% / 24%) | 273 **miss** (63 / 237) | 0/20 met (0/100 / 0/100) | 9.8 met (7.1 / 11.2) | 11 **miss** (6 / 5) | 0 met (0 / 0) | 99% **miss** (8% / 25%) | 0 **miss** (6 / 8) |
| exposed | first-timer | 400 **miss** (11 / 11) | 50% **miss** (64% / 56%) | 30% **miss** (8% / 18%) | 141 **miss** (100 / 222) | 0/20 met (6/100 / 5/100) | 9.9 met (9.7 / 13.6) | 1/20 **miss** (66/100 / 61/100) | 0 **miss** (2 / 2) | 60% met (5% / 25%) | 4 met (8 / 9) |
| six-follower-1 | skilled | 12 met (33 / 41) | 31% **miss** (59% / 69%) | 29% **miss** (7% / 9%) | 163 **miss** (110 / 127) | 0/20 met (0/100 / 0/100) | 11.6 **miss** (15.7 / 12.6) | 7 **miss** (5 / 7) | 0 met (0 / 0) | 57% met (35% / 19%) | 9 met (11 / 10) |
| six-follower-1 | first-timer | 23 met (11 / 11) | 79% met (53% / 50%) | 6% met (11% / 12%) | 81 met (123 / 124) | 0/20 met (16/100 / 0/100) | 11.3 **miss** (17.2 / 17.0) | 13/20 met (60/100 / 29/100) | 0 **miss** (2 / 1) | 38% met (23% / 23%) | 10 met (11 / 9) |
| six-optimiser-30 | skilled | 12 met (84 / 68) | 39% **miss** (80% / 69%) | 24% **miss** (3% / 10%) | 180 **miss** (70 / 110) | 0/20 met (0/100 / 0/100) | 15.8 met (14.3 / 12.7) | 10 **miss** (3 / 6) | 0 met (0 / 0) | 57% met (25% / 10%) | 9 met (13 / 11) |
| six-optimiser-30 | first-timer | 15 met (11 / 11) | 73% met (60% / 50%) | 10% **miss** (6% / 17%) | 107 **miss** (92 / 166) | 2/20 met (6/100 / 7/100) | 18.0 **miss** (13.6 / 13.5) | 13/20 met (45/100 / 61/100) | 0 **miss** (1 / 1) | 27% met (26% / 26%) | 17 met (9 / 8) |
| six-careful-60 | skilled | 111 met (306 / 306) | 30% **miss** (44% / 44%) | 36% **miss** (22% / 22%) | 243 **miss** (206 / 206) | 0/20 met (0/100 / 0/100) | 14.7 **miss** (17.0 / 17.0) | 8 **miss** (4 / 4) | 0 met (0 / 0) | 68% met (60% / 60%) | 7 met (9 / 9) |
| six-careful-60 | first-timer | 82 met (11 / 11) | 73% met (44% / 44%) | 18% **miss** (16% / 16%) | 124 **miss** (144 / 144) | 0/20 met (1/100 / 1/100) | 15.3 **miss** (15.4 / 15.4) | 6/20 **miss** (42/100 / 42/100) | 0 **miss** (1 / 1) | 35% met (32% / 32%) | 8 met (9 / 9) |

The core's other columns, the same rows (medians; shares are means): shots; the big one's strikes (strikeStart: rule 8's charge since gameplay fourteen, the strike by cells walked before it);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (off every job's lamps, which burn all night since 05 step 5: the lit path and dark lane of step 2 are not built);
R139: the hits on you or a man over the row's nights, the bare ones (in the frame under 1 s of the 3 s before, by tools/actors/frame.ts as strikes.ts reads it, and no `tell` 1.5 s or more before), the median seconds in the frame before a hit; Addendum 15: the hits on you a night (a hurt, or a hit with no man left) and the hurts mended a night (a station or a quiet minute) before a second hit came.

| park | player | shots | strikes | cost | dark walk | dark shots | R139 hits | bare | s in frame | on you a night | mended a night |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 8 | 0 | 0.00 | 39% | 0% | 0 | 0 | - | 0.00 | 0.00 |
| compact | first-timer | 14 | 0 | 0.10 | 10% | 1% | 5 | 1 | 0.00 | 0.15 | 0.05 |
| sprawling | skilled | 6 | 0 | 0.00 | 39% | 48% | 0 | 0 | - | 0.00 | 0.00 |
| sprawling | first-timer | 17 | 0 | 0.15 | 25% | 6% | 15 | 3 | 0.43 | 0.60 | 0.45 |
| exposed | skilled | 0 | 0 | 0.00 | 49% | 0% | 0 | 0 | - | 0.00 | 0.00 |
| exposed | first-timer | 7 | 0 | 0.00 | 18% | 9% | 0 | 0 | - | 0.00 | 0.00 |
| six-follower-1 | skilled | 12 | 0 | 0.00 | 51% | 51% | 0 | 0 | - | 0.00 | 0.00 |
| six-follower-1 | first-timer | 24 | 0 | 0.65 | 40% | 29% | 31 | 14 | 0.00 | 0.90 | 0.25 |
| six-optimiser-30 | skilled | 9 | 0 | 0.00 | 50% | 23% | 0 | 0 | - | 0.00 | 0.00 |
| six-optimiser-30 | first-timer | 30 | 0 | 1.05 | 15% | 9% | 49 | 19 | 0.00 | 1.50 | 0.35 |
| six-careful-60 | skilled | 7 | 0 | 0.00 | 50% | 39% | 0 | 0 | - | 0.00 | 0.00 |
| six-careful-60 | first-timer | 15 | 0 | 0.35 | 28% | 14% | 16 | 7 | 0.00 | 0.45 | 0.10 |

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 39%, shots 0%; sprawling walk 39%, shots 48%; exposed walk 49%, shots 0%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 55%, fights 49%; sprawling walk 39%, fights 30%; exposed walk 27%, fights 15%; today's parks: (skilled, in the dark): compact walk 48%, fights 38%; sprawling walk 40%, fights 3%; exposed walk 43%, fights 3%

**The simulation on today's parks** misses 28 targets it met on 05's: compact skilled: nothing at stake in 10% of minutes or fewer; compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: nothing at stake in 10% of minutes or fewer; compact first-timer: no stretch over 90 s with nothing at stake; compact first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; sprawling skilled: no stretch over 90 s with nothing at stake; sprawling skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: nothing at stake in 10% of minutes or fewer; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: nothing at stake in 10% of minutes or fewer; exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-follower-1 first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 skilled: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 skilled: nothing at stake in 10% of minutes or fewer; six-optimiser-30 skilled: no stretch over 90 s with nothing at stake; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 first-timer: nothing at stake in 10% of minutes or fewer; order: six-careful-60 first-timer costs 1.33 against 1.13 and 1.84; two nights: sprawling and exposed play alike in the dark. It now meets 5 it missed: compact first-timer: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); sprawling first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights.


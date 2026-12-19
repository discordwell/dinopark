# After the band (05 step 8 and the big one, gameplay fourteen, lane/gameplay 01b6f199), and the pull (R134)

The oracle's check of gameplay's round fourteen: the night reads core's `bandOf` (rule 12: jobs, raptors and racks are
the band's), the big one (rule 8; the strike by cells walked is gone), the siren, and R139's tell. Played on
lane/oracle 80daa548 (main 653712a3 and lane/gameplay 01b6f199 merged; 01b6f199 is daeb81aa, which gameplay named, plus
the flicker's fix, a way-finding fix and R139's frame record). Four tables of 720 nights, each with the order: as
published since the owner's ruling (`--held published`: rifleAtDoor and everyHitKillsTheMan on, Addendum 14) and 05's way
(`--held 05`), each at the band's pull 0.3 and 0.5 (`--pull`, R134). dinopark-w1 at 3 or 6 processes, 44 to 63 min a
table; 05's way at 0.5 on this machine at 4. Judged against 05 section 8 as amended at 653712a3.

- **As published, pull 0.3: 75 of 120** (after the jobs: 71 05's way, 46 published then; baseline 52). **05's way is the
  same night, row for row**, at both pulls: bandOnlyAdds has nothing to add on these parks and noFlares is read by no
  rule (`gate-switches.md`). So one table below stands for both.
- **What moved since the jobs (05's way):** the first shot is newly met on 6 rows (the skilled player shoots the door's
  pair one tick after the map, 0 s on four rows), skilled rounds left fall to 2 to 7 (met on 3 rows), the optimiser-30
  first-timer loses 1 first night of 20 (11 after the jobs) in 15.8 min (30.2), the first-timer's idle minutes fall on 4
  rows (follower-1 4%, newly met with its quiet stretch of 80 s).
- **What got worse:** the skilled player's decision minutes fall to 21 to 30% on every row (50 to 77% after the jobs, a
  share the flicker had partly raised: 402 of 405 eyes moments on one night were one pack rising and settling each tick), and
  its idle minutes rise to 26 to 65%, its quiet stretch to 186 to 407 s. The first-timer's men lost fall to 0 by median on
  4 rows, under the owner's 1 or 2: a man is lost too seldom now, not too often.
- **Furthest from target:** the skilled player's night: idle 26 to 65% (target 10), quiet stretch 186 to 407 s (90),
  decision minutes 21 to 30% (70). The band's raptors stand beside the walk, the skilled player passes 42 to 74% of the
  packs it meets and walks the empty legs between. The big one charged in none of the 720 nights (strikes 0).
- **R139:** 107 hits, 23 bare (in the frame under 1 s of the 3 before, no tell 1.5 s before); 76 came with a tell 1.5 s
  or more before and 24 with a second in the frame. At the jobs it was 153 bare of 173.
- **The pull (R134), as published (and 05's way, the same):** at 0.5 against 0.3, idle minutes fall on 10 of 12 rows (mean
  30% -> 23%), the longest idle stretch shortens on 10 of 12 (row medians 80 to 407 s -> 81 to 324 s), first nights
  lost 4 -> 1 of 240, rounds left rise (skilled 2 to 7 -> 4 to 9, target 4) and the first-timer runs dry less (compact 18
  -> 11 of 20). **The order of the three builders holds at 0.5 and breaks at 0.3** for the first-timer (careful 1.09
  against follower 0.87; at 0.5 careful 1.00, follower 1.35, optimiser 1.91). 75 of 120 at 0.3, 73 at 0.5.
- **The real night wants 0.5** on the parks tabled here (where a park owns fewer raptors than the band's middle, so the
  pull adds): it is the only pull of the two that keeps the order, and it shortens the quiet stretches R134 says to judge
  by. Under Addendum 15 the night adds no animal, and on the late parks (owning more than the middle) the pull will set
  how many sleep instead; that needs its own table once the night reads a ground.

## The pull side by side (`node tools/night-pull.ts`)

| park | player | pull 0.3: idle / longest s / lost / left or dry | pull 0.5: idle / longest s / lost / left or dry |
|---|---|---|---|
| compact | skilled | 44% / 273 / 0/20 / left 2 | 37% / 239 / 0/20 / left 4 |
| compact | firstTimer | 22% / 176 / 2/20 / dry 18/20 | 17% / 149 / 0/20 / dry 11/20 |
| sprawling | skilled | 48% / 262 / 0/20 / left 4 | 34% / 177 / 0/20 / left 7 |
| sprawling | firstTimer | 27% / 157 / 0/20 / dry 13/20 | 12% / 120 / 0/20 / dry 9/20 |
| exposed | skilled | 35% / 186 / 0/20 / left 7 | 33% / 180 / 0/20 / left 6 |
| exposed | firstTimer | 12% / 106 / 1/20 / dry 13/20 | 13% / 101 / 0/20 / dry 12/20 |
| six-follower-1 | skilled | 40% / 256 / 0/20 / left 6 | 30% / 187 / 0/20 / left 7 |
| six-follower-1 | firstTimer | 4% / 80 / 0/20 / dry 12/20 | 6% / 81 / 0/20 / dry 13/20 |
| six-optimiser-30 | skilled | 26% / 194 / 0/20 / left 6 | 23% / 180 / 0/20 / left 9 |
| six-optimiser-30 | firstTimer | 12% / 103 / 1/20 / dry 13/20 | 10% / 108 / 1/20 / dry 13/20 |
| six-careful-60 | skilled | 65% / 407 / 0/20 / left 4 | 40% / 324 / 0/20 / left 8 |
| six-careful-60 | firstTimer | 30% / 180 / 0/20 / dry 7/20 | 18% / 124 / 0/20 / dry 6/20 |

- pull 0.3: idle minutes 30% (mean of rows), longest idle stretch 80 to 407 s (row medians), first nights lost 4 of 240; the order: skilled careful 0.01, follower 0.01, optimiser 0.01 kept; firstTimer careful 1.09, follower 0.87, optimiser 1.31 **broken**
- pull 0.5: idle minutes 23% (mean of rows), longest idle stretch 81 to 324 s (row medians), first nights lost 1 of 240; the order: skilled careful 0.01, follower 0.03, optimiser 0.00 kept; firstTimer careful 1.00, follower 1.35, optimiser 1.91 kept

## After the band (gameplay fourteen, lane/gameplay 01b6f199), as published since the owner's ruling, pull 0.3

05's held decisions (Addendum 12, 14): on: rifleAtDoor, everyHitKillsTheMan (as published since the owner's ruling of 2026-12-19). The band's pull (R134): 0.3 (--pull).

Printed by `node tools/night-table.ts` (720 nights): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **75 of 120** row targets. The sim on 05's parks meets 93 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 70 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-1, ft 1-2) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 75 met (77 / 17) | 29% **miss** (55% / 53%) | 44% **miss** (0% / 11%) | 273 **miss** (56 / 111) | 0/20 met (1/100 / 1/100) | 12.5 met (10.2 / 16.3) | 2 met (2 / 4) | 0 met (0 / 0) | 42% met (26% / 15%) | 8 met (6 / 9) |
| compact | first-timer | 86 met (11 / 11) | 70% met (56% / 47%) | 22% **miss** (4% / 18%) | 176 **miss** (73 / 150) | 2/20 met (2/100 / 5/100) | 16.9 met (8.4 / 16.5) | 18/20 met (46/100 / 47/100) | 1 met (2 / 1) | 17% met (10% / 24%) | 11 met (8 / 9) |
| sprawling | skilled | 0 met (105 / 9) | 27% **miss** (62% / 79%) | 48% **miss** (2% / 9%) | 262 **miss** (77 / 102) | 0/20 met (2/100 / 0/100) | 14.7 met (12.2 / 13.9) | 4 met (0 / 8) | 0 met (1 / 0) | 45% met (21% / 24%) | 8 met (9 / 9) |
| sprawling | first-timer | 88 met (11 / 11) | 63% met (62% / 62%) | 27% **miss** (10% / 14%) | 157 **miss** (99 / 131) | 0/20 met (1/100 / 6/100) | 18.4 met (10.4 / 19.3) | 13/20 met (41/100 / 50/100) | 0 **miss** (1 / 2) | 33% met (9% / 16%) | 10 met (8 / 12) |
| exposed | skilled | 309 **miss** (1 / 79) | 25% **miss** (75% / 50%) | 35% **miss** (0% / 24%) | 186 **miss** (63 / 237) | 0/20 met (0/100 / 0/100) | 12.0 met (7.1 / 11.2) | 7 **miss** (6 / 5) | 0 met (0 / 0) | 74% met (8% / 25%) | 4 **miss** (6 / 8) |
| exposed | first-timer | 145 **miss** (11 / 11) | 76% met (64% / 56%) | 12% **miss** (8% / 18%) | 106 **miss** (100 / 222) | 1/20 met (6/100 / 5/100) | 11.1 met (9.7 / 13.6) | 13/20 met (66/100 / 61/100) | 1 met (2 / 2) | 35% met (5% / 25%) | 7 met (8 / 9) |
| six-follower-1 | skilled | 0 met (33 / 41) | 21% **miss** (59% / 69%) | 40% **miss** (7% / 9%) | 256 **miss** (110 / 127) | 0/20 met (0/100 / 0/100) | 13.3 **miss** (15.7 / 12.6) | 6 **miss** (5 / 7) | 0 met (0 / 0) | 52% met (35% / 19%) | 8 met (11 / 10) |
| six-follower-1 | first-timer | 23 met (11 / 11) | 73% met (53% / 50%) | 4% met (11% / 12%) | 80 met (123 / 124) | 0/20 met (16/100 / 0/100) | 10.7 **miss** (17.2 / 17.0) | 12/20 met (60/100 / 29/100) | 0 **miss** (2 / 1) | 43% met (23% / 23%) | 7 met (11 / 9) |
| six-optimiser-30 | skilled | 0 met (84 / 68) | 30% **miss** (80% / 69%) | 26% **miss** (3% / 10%) | 194 **miss** (70 / 110) | 0/20 met (0/100 / 0/100) | 15.3 met (14.3 / 12.7) | 6 **miss** (3 / 6) | 0 met (0 / 0) | 55% met (25% / 10%) | 7 met (13 / 11) |
| six-optimiser-30 | first-timer | 15 met (11 / 11) | 69% met (60% / 50%) | 12% **miss** (6% / 17%) | 103 **miss** (92 / 166) | 1/20 met (6/100 / 7/100) | 15.8 **miss** (13.6 / 13.5) | 13/20 met (45/100 / 61/100) | 0 **miss** (1 / 1) | 30% met (26% / 26%) | 10 met (9 / 8) |
| six-careful-60 | skilled | 0 met (306 / 306) | 27% **miss** (44% / 44%) | 65% **miss** (22% / 22%) | 407 **miss** (206 / 206) | 0/20 met (0/100 / 0/100) | 12.6 **miss** (17.0 / 17.0) | 4 met (4 / 4) | 0 met (0 / 0) | 44% met (60% / 60%) | 8 met (9 / 9) |
| six-careful-60 | first-timer | 120 met (11 / 11) | 58% **miss** (44% / 44%) | 30% **miss** (16% / 16%) | 180 **miss** (144 / 144) | 0/20 met (1/100 / 1/100) | 14.7 **miss** (15.4 / 15.4) | 7/20 **miss** (42/100 / 42/100) | 0 **miss** (1 / 1) | 39% met (32% / 32%) | 5 met (9 / 9) |

The core's other columns, the same rows (medians; shares are means): shots; the big one's strikes (strikeStart: rule 8's charge since gameplay fourteen, the strike by cells walked before it);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (off every job's lamps, which burn all night since 05 step 5: the lit path and dark lane of step 2 are not built);
R139: the hits on you or a man over the row's nights, the bare ones (in the frame under 1 s of the 3 s before, by tools/actors/frame.ts as strikes.ts reads it, and no `tell` 1.5 s or more before), the median seconds in the frame before a hit, and the hits on you (Addendum 15: whether each mended before a second came is not read yet).

| park | player | shots | strikes | cost | dark walk | dark shots | R139 hits | bare | s in frame | on you |
|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 9 | 0 | 0.10 | 51% | 36% | 2 | 0 | 2.37 | 0 |
| compact | first-timer | 21 | 0 | 1.45 | 10% | 3% | 29 | 6 | 0.00 | 2 |
| sprawling | skilled | 8 | 0 | 0.00 | 40% | 26% | 0 | 0 | - | 0 |
| sprawling | first-timer | 19 | 0 | 0.90 | 22% | 9% | 18 | 7 | 0.00 | 0 |
| exposed | skilled | 4 | 0 | 0.00 | 56% | 57% | 0 | 0 | - | 0 |
| exposed | first-timer | 14 | 0 | 1.10 | 23% | 9% | 23 | 4 | 0.00 | 1 |
| six-follower-1 | skilled | 9 | 0 | 0.00 | 49% | 56% | 0 | 0 | - | 0 |
| six-follower-1 | first-timer | 15 | 0 | 0.45 | 38% | 39% | 9 | 0 | 0.80 | 0 |
| six-optimiser-30 | skilled | 7 | 0 | 0.00 | 52% | 23% | 0 | 0 | - | 0 |
| six-optimiser-30 | first-timer | 18 | 0 | 1.20 | 14% | 5% | 20 | 4 | 0.00 | 0 |
| six-careful-60 | skilled | 8 | 0 | 0.00 | 43% | 27% | 0 | 0 | - | 0 |
| six-careful-60 | first-timer | 11 | 0 | 0.30 | 27% | 11% | 6 | 2 | 0.00 | 0 |

**The order and the gap** (five parks a builder: careful-60, careful-61, careful-62, careful-63, careful-64; follower-1, follower-2, follower-3, follower-4, follower-5; optimiser-30, optimiser-31, optimiser-32, optimiser-33, optimiser-34; cost = men lost + 4 a lost first night, mean):

- skilled: careful 0.01, follower 0.01, optimiser 0.01: the order met
- first-timer: careful 1.09, follower 0.87, optimiser 1.31: the order **miss**; the gap 0.44 met (2.0 or less)
- the sim: 05's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.38, optimiser-30 0.02, careful-60 0.05; first-timer follower-1 3.00, optimiser-30 1.82, careful-60 1.33; today's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.02, optimiser-30 0.00, careful-60 0.05; first-timer follower-1 1.13, optimiser-30 1.84, careful-60 1.33

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 51%, shots 36%; sprawling walk 40%, shots 26%; exposed walk 56%, shots 57%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 55%, fights 49%; sprawling walk 39%, fights 30%; exposed walk 27%, fights 15%; today's parks: (skilled, in the dark): compact walk 48%, fights 38%; sprawling walk 40%, fights 3%; exposed walk 43%, fights 3%

**The simulation on today's parks** misses 28 targets it met on 05's: compact skilled: nothing at stake in 10% of minutes or fewer; compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: nothing at stake in 10% of minutes or fewer; compact first-timer: no stretch over 90 s with nothing at stake; compact first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; sprawling skilled: no stretch over 90 s with nothing at stake; sprawling skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: nothing at stake in 10% of minutes or fewer; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: nothing at stake in 10% of minutes or fewer; exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-follower-1 first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 skilled: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 skilled: nothing at stake in 10% of minutes or fewer; six-optimiser-30 skilled: no stretch over 90 s with nothing at stake; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 first-timer: nothing at stake in 10% of minutes or fewer; order: six-careful-60 first-timer costs 1.33 against 1.13 and 1.84; two nights: sprawling and exposed play alike in the dark. It now meets 5 it missed: compact first-timer: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); sprawling first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights.


### What moved since the baseline

- compact skilled: 1st shot s 147 -> 75, **newly met**; decision minutes 50% -> 29%; idle minutes 35% -> 44%; longest idle s 133 -> 273; minutes 17.5 -> 12.5, **newly met**; sk rounds left / ft nights dry 22 -> 2, **newly met**; packs passed 16% -> 42%, **newly met**; kills 15 -> 8
- compact first-timer: 1st shot s 164 -> 86, **newly met**; decision minutes 42% -> 70%, **newly met**; idle minutes 36% -> 22%; longest idle s 167 -> 176; first nights lost 1/20 -> 2/20; minutes 23.5 -> 16.9; sk rounds left / ft nights dry 10/20 -> 18/20; packs passed 21% -> 17%; kills 15 -> 11
- sprawling skilled: 1st shot s 102 -> 0; decision minutes 50% -> 27%; idle minutes 42% -> 48%; longest idle s 186 -> 262; minutes 15.9 -> 14.7, **newly met**; sk rounds left / ft nights dry 5 -> 4, **newly met**; men lost 1 -> 0; packs passed 0% -> 45%, **newly met**; kills 18 -> 8
- sprawling first-timer: 1st shot s 134 -> 88, **newly met**; decision minutes 46% -> 63%, **newly met**; idle minutes 36% -> 27%; longest idle s 195 -> 157; first nights lost 4/20 -> 0/20; minutes 25.2 -> 18.4, **newly met**; sk rounds left / ft nights dry 20/20 -> 13/20; men lost 2 -> 0, **newly missed**; packs passed 0% -> 33%; kills 19 -> 10
- exposed skilled: 1st shot s 130 -> 309; decision minutes 58% -> 25%; idle minutes 24% -> 35%; longest idle s 156 -> 186; minutes 17.2 -> 12.0, **newly met**; sk rounds left / ft nights dry 18 -> 7; packs passed 18% -> 74%, **newly met**; kills 21 -> 4, **newly missed**
- exposed first-timer: 1st shot s 178 -> 145; decision minutes 52% -> 76%, **newly met**; idle minutes 27% -> 12%; longest idle s 181 -> 106; first nights lost 2/20 -> 1/20; minutes 26.4 -> 11.1, **newly met**; sk rounds left / ft nights dry 14/20 -> 13/20; men lost 2 -> 1; packs passed 13% -> 35%; kills 22 -> 7
- six-follower-1 skilled: 1st shot s 173 -> 0, **newly met**; decision minutes 45% -> 21%; idle minutes 38% -> 40%; longest idle s 136 -> 256; minutes 10.5 -> 13.3; sk rounds left / ft nights dry 13 -> 6; packs passed 22% -> 52%, **newly met**; kills 9 -> 8
- six-follower-1 first-timer: 1st shot s 217 -> 23, **newly met**; decision minutes 39% -> 73%, **newly met**; idle minutes 42% -> 4%, **newly met**; longest idle s 216 -> 80, **newly met**; first nights lost 3/20 -> 0/20; minutes 17.9 -> 10.7; sk rounds left / ft nights dry 17/20 -> 12/20; men lost 1 -> 0, **newly missed**; packs passed 10% -> 43%; kills 12 -> 7
- six-optimiser-30 skilled: 1st shot s 128 -> 0, **newly met**; decision minutes 53% -> 30%; idle minutes 45% -> 26%; longest idle s 183 -> 194; minutes 17.4 -> 15.3; sk rounds left / ft nights dry 17 -> 6; packs passed 9% -> 55%, **newly met**; kills 18 -> 7
- six-optimiser-30 first-timer: 1st shot s 173 -> 15, **newly met**; decision minutes 50% -> 69%, **newly met**; idle minutes 38% -> 12%; longest idle s 205 -> 103; first nights lost 5/20 -> 1/20, **newly met**; minutes 34.0 -> 15.8, **newly missed**; sk rounds left / ft nights dry 16/20 -> 13/20; men lost 1 -> 0, **newly missed**; packs passed 9% -> 30%; kills 18 -> 10
- six-careful-60 skilled: 1st shot s 79 -> 0; decision minutes 57% -> 27%; idle minutes 38% -> 65%; longest idle s 142 -> 407; minutes 13.6 -> 12.6; sk rounds left / ft nights dry 10 -> 4, **newly met**; packs passed 0% -> 44%, **newly met**; kills 18 -> 8
- six-careful-60 first-timer: 1st shot s 124 -> 120, **newly met**; decision minutes 50% -> 58%; idle minutes 38% -> 30%; longest idle s 213 -> 180; first nights lost 7/20 -> 0/20, **newly met**; minutes 25.2 -> 14.7, **newly missed**; sk rounds left / ft nights dry 20/20 -> 7/20, **newly missed**; men lost 2 -> 0, **newly missed**; packs passed 0% -> 39%; kills 17 -> 5


### What moved since the jobs, 05's way (after-jobs-05-rows.json)

- compact skilled: 1st shot s 153 -> 75, **newly met**; decision minutes 50% -> 29%; idle minutes 47% -> 44%; longest idle s 156 -> 273; minutes 13.3 -> 12.5; sk rounds left / ft nights dry 12 -> 2, **newly met**; men lost 1 -> 0; packs passed 62% -> 42%; kills 9 -> 8
- compact first-timer: 1st shot s 16 -> 86; decision minutes 54% -> 70%, **newly met**; idle minutes 38% -> 22%; longest idle s 151 -> 176; first nights lost 0/20 -> 2/20; minutes 14.0 -> 16.9; sk rounds left / ft nights dry 7/20 -> 18/20, **newly met**; packs passed 4% -> 17%
- sprawling skilled: 1st shot s 118 -> 0; decision minutes 67% -> 27%; idle minutes 24% -> 48%; longest idle s 133 -> 262; minutes 12.1 -> 14.7; sk rounds left / ft nights dry 3 -> 4; packs passed 30% -> 45%; kills 17 -> 8
- sprawling first-timer: 1st shot s 124 -> 88, **newly met**; decision minutes 70% -> 63%; idle minutes 19% -> 27%; longest idle s 129 -> 157; first nights lost 3/20 -> 0/20; minutes 19.7 -> 18.4; sk rounds left / ft nights dry 18/20 -> 13/20; men lost 2 -> 0, **newly missed**; packs passed 8% -> 33%; kills 19 -> 10
- exposed skilled: 1st shot s 250 -> 309; decision minutes 67% -> 25%; idle minutes 26% -> 35%; longest idle s 141 -> 186; minutes 12.1 -> 12.0; sk rounds left / ft nights dry 12 -> 7; packs passed 42% -> 74%; kills 20 -> 4, **newly missed**
- exposed first-timer: 1st shot s 65 -> 145, **newly missed**; decision minutes 67% -> 76%; idle minutes 26% -> 12%; longest idle s 126 -> 106; first nights lost 0/20 -> 1/20; minutes 13.6 -> 11.1; sk rounds left / ft nights dry 20/20 -> 13/20; packs passed 0% -> 35%; kills 23 -> 7
- six-follower-1 skilled: 1st shot s 317 -> 0, **newly met**; decision minutes 54% -> 21%; idle minutes 25% -> 40%; longest idle s 139 -> 256; minutes 12.4 -> 13.3; sk rounds left / ft nights dry 12 -> 6; packs passed 58% -> 52%
- six-follower-1 first-timer: 1st shot s 21 -> 23; decision minutes 58% -> 73%, **newly met**; idle minutes 23% -> 4%, **newly met**; longest idle s 142 -> 80, **newly met**; first nights lost 4/20 -> 0/20; minutes 11.4 -> 10.7; sk rounds left / ft nights dry 20/20 -> 12/20; men lost 2 -> 0, **newly missed**; packs passed 16% -> 43%; kills 12 -> 7
- six-optimiser-30 skilled: 1st shot s 127 -> 0, **newly met**; decision minutes 67% -> 30%; idle minutes 25% -> 26%; longest idle s 177 -> 194; first nights lost 1/20 -> 0/20; minutes 23.4 -> 15.3; men lost 1 -> 0; packs passed 25% -> 55%; kills 23 -> 7
- six-optimiser-30 first-timer: 1st shot s 109 -> 15; decision minutes 68% -> 69%; idle minutes 26% -> 12%; longest idle s 182 -> 103; first nights lost 11/20 -> 1/20, **newly met**; minutes 30.2 -> 15.8, **newly missed**; sk rounds left / ft nights dry 19/20 -> 13/20; men lost 1 -> 0, **newly missed**; packs passed 10% -> 30%; kills 29 -> 10
- six-careful-60 skilled: 1st shot s 224 -> 0, **newly met**; decision minutes 77% -> 27%, **newly missed**; idle minutes 16% -> 65%; longest idle s 101 -> 407; minutes 10.8 -> 12.6; sk rounds left / ft nights dry 12 -> 4, **newly met**; men lost 1 -> 0; kills 11 -> 8
- six-careful-60 first-timer: 1st shot s 126 -> 120, **newly met**; decision minutes 65% -> 58%, **newly missed**; idle minutes 26% -> 30%; longest idle s 138 -> 180; minutes 14.2 -> 14.7; sk rounds left / ft nights dry 17/20 -> 7/20, **newly missed**; men lost 1 -> 0, **newly missed**; packs passed 24% -> 39%; kills 14 -> 5

## Pull 0.5 against pull 0.3, as published (what moved)

- compact skilled: decision minutes 29% -> 33%; idle minutes 44% -> 37%; longest idle s 273 -> 239; minutes 12.5 -> 12.1; sk rounds left / ft nights dry 2 -> 4; packs passed 42% -> 38%; kills 8 -> 9
- compact first-timer: decision minutes 70% -> 77%; idle minutes 22% -> 17%; longest idle s 176 -> 149; first nights lost 2/20 -> 0/20; minutes 16.9 -> 14.7; sk rounds left / ft nights dry 18/20 -> 11/20; men lost 1 -> 0, **newly missed**; packs passed 17% -> 19%
- sprawling skilled: 1st shot s 0 -> 105; decision minutes 27% -> 33%; idle minutes 48% -> 34%; longest idle s 262 -> 177; minutes 14.7 -> 15.1, **newly missed**; sk rounds left / ft nights dry 4 -> 7, **newly missed**; packs passed 45% -> 52%; kills 8 -> 9
- sprawling first-timer: 1st shot s 88 -> 26; decision minutes 63% -> 74%; idle minutes 27% -> 12%; longest idle s 157 -> 120; minutes 18.4 -> 15.3; sk rounds left / ft nights dry 13/20 -> 9/20, **newly missed**; packs passed 33% -> 36%; kills 10 -> 12
- exposed skilled: 1st shot s 309 -> 212; decision minutes 25% -> 27%; idle minutes 35% -> 33%; longest idle s 186 -> 180; minutes 12.0 -> 11.4; sk rounds left / ft nights dry 7 -> 6; packs passed 74% -> 71%
- exposed first-timer: decision minutes 76% -> 71%; idle minutes 12% -> 13%; longest idle s 106 -> 101; first nights lost 1/20 -> 0/20; minutes 11.1 -> 10.7; sk rounds left / ft nights dry 13/20 -> 12/20; men lost 1 -> 0, **newly missed**
- six-follower-1 skilled: decision minutes 21% -> 27%; idle minutes 40% -> 30%; longest idle s 256 -> 187; minutes 13.3 -> 11.6; sk rounds left / ft nights dry 6 -> 7; packs passed 52% -> 53%; kills 8 -> 9
- six-follower-1 first-timer: decision minutes 73% -> 80%; idle minutes 4% -> 6%; longest idle s 80 -> 81; minutes 10.7 -> 11.0; sk rounds left / ft nights dry 12/20 -> 13/20; men lost 0 -> 1, **newly met**; packs passed 43% -> 39%; kills 7 -> 10
- six-optimiser-30 skilled: decision minutes 30% -> 39%; idle minutes 26% -> 23%; longest idle s 194 -> 180; minutes 15.3 -> 15.8; sk rounds left / ft nights dry 6 -> 9; packs passed 55% -> 54%; kills 7 -> 9
- six-optimiser-30 first-timer: decision minutes 69% -> 73%; idle minutes 12% -> 10%; longest idle s 103 -> 108; minutes 15.8 -> 17.7; men lost 0 -> 1, **newly met**; kills 10 -> 14
- six-careful-60 skilled: decision minutes 27% -> 31%; idle minutes 65% -> 40%; longest idle s 407 -> 324; minutes 12.6 -> 15.4, **newly met**; sk rounds left / ft nights dry 4 -> 8, **newly missed**; packs passed 44% -> 50%; kills 8 -> 9
- six-careful-60 first-timer: 1st shot s 120 -> 82; decision minutes 58% -> 73%, **newly met**; idle minutes 30% -> 18%; longest idle s 180 -> 124; minutes 14.7 -> 15.3; sk rounds left / ft nights dry 7/20 -> 6/20; packs passed 39% -> 34%; kills 5 -> 9

Rows: `after-band-rows.json` (pull 0.3) and `after-band-pull05-rows.json` (pull 0.5), for `--from` and `--against`.

# After the jobs (05 steps 5 and 6, gameplay thirteen, lane/gameplay 530a6048)

The oracle's check of gameplay's round thirteen (the jobs: a 3 s pull, K of M sockets, every station lit; wake: every
pack rises, backing off settles it, a shot wakes the nearest pack). Played on lane/oracle 69ca6844 (main 80212322 with
530a6048 merged; the instrument reads K of M since a23c9218 and R139's column since 29621fbe). Two tables, both with
the order, 720 nights each, this machine at 4 processes (dinopark-w1 was taken by publish gates): the night as it was
published then (every switch off: `--held off`) and 05's way (`--held 05`). Every count is judged against 05 section 8 as
amended on main at 653712a3 (the owner, 2026-12-19: men lost skilled 0 or 1, first-timer 1 or 2); on those targets the
baseline meets 52 of 120, the verb 47 as published and 56 05's way.

- **As published then: 47 -> 46 of 120 (baseline 52).** Nights are shorter (reference first-timer 10.8 to 17.0 min) and
  no first night is lost on 10 of 12 rows, but the first shot comes later on 10 rows (205 to 476 s; careful-60 skilled 79
  -> 346 s against the baseline), idle minutes rise on 10 rows (19 to 55%), the first-timer runs dry in 1 to 4 nights of 20 on
  five rows (all newly missed) and kills halve (careful-60 skilled 18 -> 3). Packs passed is newly met on 3 skilled rows.
- **05's way: 56 -> 71 of 120.** Against the baseline, minutes are newly met on 5 rows, decision minutes on 5 (50 to
  77% in all), packs passed on every skilled row, the first-timer's first shot comes at 16 to 126 s, and sprawling's first-timer loses 3 first nights
  of 20 (15 at the verb). The order holds for both players.
- **Furthest from target, both ways: nothing at stake.** Idle minutes 16 to 47% (05's way) and 19 to 55% (published) against
  10%, the longest idle stretch 101 to 182 s and 100 to 247 s against 90: all 24 rows miss both. Then the skilled rounds
  left (12 on four rows 05's way; 15 to 24 published, target 4) and skilled decision minutes (50 to 77%, target 70: one row).
- **R139:** 173 hits published (149 the headline's, 142 of them with under 1 s in the frame of the 3 before) and 344
  05's way (168 headline, 162 bare; 176 a pack's, 105 bare, a median 0.67 s in the frame). No tell existed at 530a6048.
- **A caution on decision minutes:** at 530a6048 a risen pack could settle and rise again every tick (gameplay fixed it at
  473cbeb9). The decision column counts each rise as a moment, so the skilled rows' decision minutes here are raised by it
  (one compact night: 402 of 405 eyes moments were one pack's flicker). After the fix they read 21 to 30% (`after-band.md`).
- **What gameplay's next steps should move.** The band (step 8, rule 12) puts a raptor beside every 30 to 45 s of the walk
  and racks as raptors: it should take idle minutes and the quiet stretch toward target and skilled rounds left to 4.
  The big one (step 7) ends the strike by cells walked, where 142 of the 153 bare hits published come from. Both have
  landed on lane/gameplay since (01b6f199): see `after-band.md`.

Rows: `after-jobs-rows.json` (published then) and `after-jobs-05-rows.json` (05's way), for `--from` and `--against`.

## After the jobs (gameplay thirteen, 530a6048), as published then (every switch off)

05's held decisions (Addendum 12, 14): every switch off. The night at 530a6048 reads no band.

Printed by `node tools/night-table.ts` (720 nights): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **46 of 120** row targets. The sim on 05's parks meets 93 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 70 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-1, ft 1-2) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 412 **miss** (77 / 17) | 56% **miss** (55% / 53%) | 39% **miss** (0% / 11%) | 219 **miss** (56 / 111) | 0/20 met (1/100 / 1/100) | 16.2 **miss** (10.2 / 16.3) | 24 **miss** (2 / 4) | 1 met (0 / 0) | 43% met (26% / 15%) | 9 met (6 / 9) |
| compact | first-timer | 476 **miss** (11 / 11) | 50% **miss** (56% / 47%) | 43% **miss** (4% / 18%) | 236 **miss** (73 / 150) | 0/20 met (2/100 / 5/100) | 17.0 met (8.4 / 16.5) | 1/20 **miss** (46/100 / 47/100) | 1 met (2 / 1) | 25% met (10% / 24%) | 9 met (8 / 9) |
| sprawling | skilled | 205 **miss** (105 / 9) | 33% **miss** (62% / 79%) | 52% **miss** (2% / 9%) | 156 **miss** (77 / 102) | 0/20 met (2/100 / 0/100) | 9.3 met (12.2 / 13.9) | 21 **miss** (0 / 8) | 0 met (1 / 0) | 50% met (21% / 24%) | 10 met (9 / 9) |
| sprawling | first-timer | 229 **miss** (11 / 11) | 50% **miss** (62% / 62%) | 41% **miss** (10% / 14%) | 172 **miss** (99 / 131) | 0/20 met (1/100 / 6/100) | 10.8 met (10.4 / 19.3) | 3/20 **miss** (41/100 / 50/100) | 0 **miss** (1 / 2) | 13% met (9% / 16%) | 9 met (8 / 12) |
| exposed | skilled | 297 **miss** (1 / 79) | 65% **miss** (75% / 50%) | 27% **miss** (0% / 24%) | 149 **miss** (63 / 237) | 1/20 met (0/100 / 0/100) | 20.2 **miss** (7.1 / 11.2) | 22 **miss** (6 / 5) | 1 met (0 / 0) | 18% **miss** (8% / 25%) | 17 met (6 / 8) |
| exposed | first-timer | 244 **miss** (11 / 11) | 60% met (64% / 56%) | 28% **miss** (8% / 18%) | 157 **miss** (100 / 222) | 0/20 met (6/100 / 5/100) | 14.6 met (9.7 / 13.6) | 3/20 **miss** (66/100 / 61/100) | 1 met (2 / 2) | 6% met (5% / 25%) | 18 met (8 / 9) |
| six-follower-1 | skilled | 135 **miss** (33 / 41) | 60% **miss** (59% / 69%) | 20% **miss** (7% / 9%) | 115 **miss** (110 / 127) | 0/20 met (0/100 / 0/100) | 9.6 **miss** (15.7 / 12.6) | 19 **miss** (5 / 7) | 1 met (0 / 0) | 24% **miss** (35% / 19%) | 9 met (11 / 10) |
| six-follower-1 | first-timer | 178 **miss** (11 / 11) | 56% **miss** (53% / 50%) | 19% **miss** (11% / 12%) | 100 **miss** (123 / 124) | 1/20 met (16/100 / 0/100) | 9.4 **miss** (17.2 / 17.0) | 20/20 met (60/100 / 29/100) | 0 **miss** (2 / 1) | 12% met (23% / 23%) | 11 met (11 / 9) |
| six-optimiser-30 | skilled | 288 **miss** (84 / 68) | 50% **miss** (80% / 69%) | 54% **miss** (3% / 10%) | 236 **miss** (70 / 110) | 0/20 met (0/100 / 0/100) | 14.4 **miss** (14.3 / 12.7) | 15 **miss** (3 / 6) | 0 met (0 / 0) | 2% **miss** (25% / 10%) | 9 met (13 / 11) |
| six-optimiser-30 | first-timer | 327 **miss** (11 / 11) | 57% **miss** (60% / 50%) | 43% **miss** (6% / 17%) | 247 **miss** (92 / 166) | 0/20 met (6/100 / 7/100) | 16.8 **miss** (13.6 / 13.5) | 4/20 **miss** (45/100 / 61/100) | 0 **miss** (1 / 1) | 17% met (26% / 26%) | 15 met (9 / 8) |
| six-careful-60 | skilled | 346 **miss** (306 / 306) | 50% **miss** (44% / 44%) | 49% **miss** (22% / 22%) | 196 **miss** (206 / 206) | 0/20 met (0/100 / 0/100) | 9.2 **miss** (17.0 / 17.0) | 24 **miss** (4 / 4) | 0 met (0 / 0) | 53% met (60% / 60%) | 3 **miss** (9 / 9) |
| six-careful-60 | first-timer | 404 **miss** (11 / 11) | 40% **miss** (44% / 44%) | 55% **miss** (16% / 16%) | 211 **miss** (144 / 144) | 0/20 met (1/100 / 1/100) | 9.9 **miss** (15.4 / 15.4) | 3/20 **miss** (42/100 / 42/100) | 0 **miss** (1 / 1) | 31% met (32% / 32%) | 4 met (9 / 9) |

The core's other columns, the same rows (medians; shares are means): shots; the big one's strikes (strikeStart: rule 8's charge since gameplay fourteen, the strike by cells walked before it);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (off every job's lamps, which burn all night since 05 step 5: the lit path and dark lane of step 2 are not built);
R139: the hits on you or a man over the row's nights, the bare ones (in the frame under 1 s of the 3 s before, by tools/actors/frame.ts as strikes.ts reads it, and no `tell` 1.5 s or more before), the median seconds in the frame before a hit, and the hits on you (Addendum 15: whether each mended before a second came is not read yet).

| park | player | shots | strikes | cost | dark walk | dark shots | R139 hits | bare | s in frame | on you |
|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 9 | 6 | 0.70 | 15% | 6% | 15 | 14 | 0.00 | 0 |
| compact | first-timer | 16 | 5 | 0.85 | 8% | 3% | 20 | 19 | 0.00 | 0 |
| sprawling | skilled | 11 | 3 | 0.45 | 29% | 51% | 14 | 14 | 0.00 | 0 |
| sprawling | first-timer | 19 | 3 | 0.20 | 20% | 18% | 7 | 6 | 0.00 | 0 |
| exposed | skilled | 17 | 6 | 1.15 | 35% | 14% | 23 | 22 | 0.00 | 0 |
| exposed | first-timer | 39 | 5 | 0.75 | 8% | 1% | 23 | 20 | 0.00 | 0 |
| six-follower-1 | skilled | 9 | 4 | 0.55 | 42% | 49% | 16 | 14 | 0.00 | 0 |
| six-follower-1 | first-timer | 21 | 3 | 0.35 | 28% | 25% | 11 | 7 | 0.00 | 1 |
| six-optimiser-30 | skilled | 9 | 5 | 0.45 | 27% | 30% | 12 | 12 | 0.00 | 0 |
| six-optimiser-30 | first-timer | 30 | 5 | 0.70 | 10% | 8% | 17 | 12 | 0.00 | 0 |
| six-careful-60 | skilled | 3 | 3 | 0.20 | 28% | 47% | 4 | 4 | 0.00 | 0 |
| six-careful-60 | first-timer | 8 | 3 | 0.40 | 20% | 18% | 11 | 9 | 0.00 | 0 |

**The order and the gap** (five parks a builder: careful-60, careful-61, careful-62, careful-63, careful-64; follower-1, follower-2, follower-3, follower-4, follower-5; optimiser-30, optimiser-31, optimiser-32, optimiser-33, optimiser-34; cost = men lost + 4 a lost first night, mean):

- skilled: careful 0.83, follower 0.79, optimiser 0.68: the order **miss**
- first-timer: careful 0.54, follower 1.30, optimiser 0.76: the order met; the gap 0.76 met (2.0 or less)
- the sim: 05's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.38, optimiser-30 0.02, careful-60 0.05; first-timer follower-1 3.00, optimiser-30 1.82, careful-60 1.33; today's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.02, optimiser-30 0.00, careful-60 0.05; first-timer follower-1 1.13, optimiser-30 1.84, careful-60 1.33

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 15%, shots 6%; sprawling walk 29%, shots 51%; exposed walk 35%, shots 14%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 55%, fights 49%; sprawling walk 39%, fights 30%; exposed walk 27%, fights 15%; today's parks: (skilled, in the dark): compact walk 48%, fights 38%; sprawling walk 40%, fights 3%; exposed walk 43%, fights 3%

**The simulation on today's parks** misses 28 targets it met on 05's: compact skilled: nothing at stake in 10% of minutes or fewer; compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: nothing at stake in 10% of minutes or fewer; compact first-timer: no stretch over 90 s with nothing at stake; compact first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; sprawling skilled: no stretch over 90 s with nothing at stake; sprawling skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: nothing at stake in 10% of minutes or fewer; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: nothing at stake in 10% of minutes or fewer; exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-follower-1 first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 skilled: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 skilled: nothing at stake in 10% of minutes or fewer; six-optimiser-30 skilled: no stretch over 90 s with nothing at stake; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 first-timer: nothing at stake in 10% of minutes or fewer; order: six-careful-60 first-timer costs 1.33 against 1.13 and 1.84; two nights: sprawling and exposed play alike in the dark. It now meets 5 it missed: compact first-timer: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); sprawling first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights.


### What moved since the baseline

- compact skilled: 1st shot s 147 -> 412; decision minutes 50% -> 56%; idle minutes 35% -> 39%; longest idle s 133 -> 219; minutes 17.5 -> 16.2; sk rounds left / ft nights dry 22 -> 24; men lost 0 -> 1; packs passed 16% -> 43%, **newly met**; kills 15 -> 9
- compact first-timer: 1st shot s 164 -> 476; decision minutes 42% -> 50%; idle minutes 36% -> 43%; longest idle s 167 -> 236; first nights lost 1/20 -> 0/20; minutes 23.5 -> 17.0; sk rounds left / ft nights dry 10/20 -> 1/20, **newly missed**; packs passed 21% -> 25%; kills 15 -> 9
- sprawling skilled: 1st shot s 102 -> 205, **newly missed**; decision minutes 50% -> 33%; idle minutes 42% -> 52%; longest idle s 186 -> 156; minutes 15.9 -> 9.3, **newly met**; sk rounds left / ft nights dry 5 -> 21; men lost 1 -> 0; packs passed 0% -> 50%, **newly met**; kills 18 -> 10
- sprawling first-timer: 1st shot s 134 -> 229; decision minutes 46% -> 50%; idle minutes 36% -> 41%; longest idle s 195 -> 172; first nights lost 4/20 -> 0/20; minutes 25.2 -> 10.8, **newly met**; sk rounds left / ft nights dry 20/20 -> 3/20, **newly missed**; men lost 2 -> 0, **newly missed**; packs passed 0% -> 13%; kills 19 -> 9
- exposed skilled: 1st shot s 130 -> 297; decision minutes 58% -> 65%; idle minutes 24% -> 27%; longest idle s 156 -> 149; first nights lost 0/20 -> 1/20; minutes 17.2 -> 20.2; sk rounds left / ft nights dry 18 -> 22; men lost 0 -> 1; kills 21 -> 17
- exposed first-timer: 1st shot s 178 -> 244; decision minutes 52% -> 60%, **newly met**; idle minutes 27% -> 28%; longest idle s 181 -> 157; first nights lost 2/20 -> 0/20; minutes 26.4 -> 14.6, **newly met**; sk rounds left / ft nights dry 14/20 -> 3/20, **newly missed**; men lost 2 -> 1; packs passed 13% -> 6%; kills 22 -> 18
- six-follower-1 skilled: 1st shot s 173 -> 135; decision minutes 45% -> 60%; idle minutes 38% -> 20%; longest idle s 136 -> 115; minutes 10.5 -> 9.6; sk rounds left / ft nights dry 13 -> 19; men lost 0 -> 1; packs passed 22% -> 24%
- six-follower-1 first-timer: 1st shot s 217 -> 178; decision minutes 39% -> 56%; idle minutes 42% -> 19%; longest idle s 216 -> 100; first nights lost 3/20 -> 1/20; minutes 17.9 -> 9.4; sk rounds left / ft nights dry 17/20 -> 20/20; men lost 1 -> 0, **newly missed**; packs passed 10% -> 12%; kills 12 -> 11
- six-optimiser-30 skilled: 1st shot s 128 -> 288; decision minutes 53% -> 50%; idle minutes 45% -> 54%; longest idle s 183 -> 236; minutes 17.4 -> 14.4, **newly missed**; sk rounds left / ft nights dry 17 -> 15; packs passed 9% -> 2%; kills 18 -> 9
- six-optimiser-30 first-timer: 1st shot s 173 -> 327; decision minutes 50% -> 57%; idle minutes 38% -> 43%; longest idle s 205 -> 247; first nights lost 5/20 -> 0/20, **newly met**; minutes 34.0 -> 16.8, **newly missed**; sk rounds left / ft nights dry 16/20 -> 4/20, **newly missed**; men lost 1 -> 0, **newly missed**; packs passed 9% -> 17%; kills 18 -> 15
- six-careful-60 skilled: 1st shot s 79 -> 346, **newly missed**; decision minutes 57% -> 50%; idle minutes 38% -> 49%; longest idle s 142 -> 196; minutes 13.6 -> 9.2; sk rounds left / ft nights dry 10 -> 24; packs passed 0% -> 53%, **newly met**; kills 18 -> 3, **newly missed**
- six-careful-60 first-timer: 1st shot s 124 -> 404; decision minutes 50% -> 40%; idle minutes 38% -> 55%; longest idle s 213 -> 211; first nights lost 7/20 -> 0/20, **newly met**; minutes 25.2 -> 9.9, **newly missed**; sk rounds left / ft nights dry 20/20 -> 3/20, **newly missed**; men lost 2 -> 0, **newly missed**; packs passed 0% -> 31%; kills 17 -> 4


### What moved since the verb (after-verb-rows.json)

- compact skilled: 1st shot s 147 -> 412; decision minutes 50% -> 56%; idle minutes 35% -> 39%; longest idle s 133 -> 219; minutes 15.8 -> 16.2; sk rounds left / ft nights dry 22 -> 24; men lost 0 -> 1; packs passed 20% -> 43%, **newly met**; kills 18 -> 9
- compact first-timer: 1st shot s 164 -> 476; decision minutes 44% -> 50%; idle minutes 34% -> 43%; longest idle s 149 -> 236; first nights lost 1/20 -> 0/20; minutes 19.1 -> 17.0; sk rounds left / ft nights dry 4/20 -> 1/20; men lost 0 -> 1, **newly met**; packs passed 20% -> 25%; kills 18 -> 9
- sprawling skilled: 1st shot s 102 -> 205, **newly missed**; decision minutes 57% -> 33%; idle minutes 44% -> 52%; longest idle s 182 -> 156; minutes 13.6 -> 9.3; sk rounds left / ft nights dry 16 -> 21; packs passed 0% -> 50%, **newly met**; kills 18 -> 10
- sprawling first-timer: 1st shot s 134 -> 229; decision minutes 47% -> 50%; idle minutes 36% -> 41%; longest idle s 170 -> 172; first nights lost 1/20 -> 0/20; minutes 17.0 -> 10.8; sk rounds left / ft nights dry 8/20 -> 3/20; packs passed 0% -> 13%; kills 20 -> 9
- exposed skilled: 1st shot s 130 -> 297; decision minutes 62% -> 65%; idle minutes 33% -> 27%; longest idle s 152 -> 149; first nights lost 0/20 -> 1/20; minutes 13.1 -> 20.2, **newly missed**; sk rounds left / ft nights dry 21 -> 22; men lost 0 -> 1; packs passed 17% -> 18%; kills 22 -> 17
- exposed first-timer: 1st shot s 178 -> 244; decision minutes 56% -> 60%, **newly met**; idle minutes 24% -> 28%; longest idle s 149 -> 157; first nights lost 1/20 -> 0/20; minutes 18.0 -> 14.6; sk rounds left / ft nights dry 2/20 -> 3/20; men lost 0 -> 1, **newly met**; packs passed 21% -> 6%; kills 22 -> 18
- six-follower-1 skilled: 1st shot s 173 -> 135; decision minutes 45% -> 60%; idle minutes 40% -> 20%; longest idle s 165 -> 115; minutes 10.0 -> 9.6; sk rounds left / ft nights dry 21 -> 19; men lost 0 -> 1
- six-follower-1 first-timer: 1st shot s 225 -> 178; decision minutes 38% -> 56%; idle minutes 37% -> 19%; longest idle s 146 -> 100; minutes 13.5 -> 9.4; sk rounds left / ft nights dry 5/20 -> 20/20, **newly met**; packs passed 20% -> 12%; kills 12 -> 11
- six-optimiser-30 skilled: 1st shot s 128 -> 288; decision minutes 63% -> 50%; idle minutes 50% -> 54%; longest idle s 267 -> 236; minutes 14.7 -> 14.4; sk rounds left / ft nights dry 16 -> 15; packs passed 14% -> 2%; kills 15 -> 9
- six-optimiser-30 first-timer: 1st shot s 173 -> 327; decision minutes 56% -> 57%; idle minutes 39% -> 43%; longest idle s 199 -> 247; first nights lost 1/20 -> 0/20; minutes 25.3 -> 16.8, **newly missed**; sk rounds left / ft nights dry 7/20 -> 4/20; packs passed 8% -> 17%; kills 18 -> 15
- six-careful-60 skilled: 1st shot s 79 -> 346, **newly missed**; decision minutes 54% -> 50%; idle minutes 42% -> 49%; longest idle s 167 -> 196; minutes 13.2 -> 9.2; sk rounds left / ft nights dry 12 -> 24; packs passed 0% -> 53%, **newly met**; kills 18 -> 3, **newly missed**
- six-careful-60 first-timer: 1st shot s 177 -> 404; decision minutes 47% -> 40%; idle minutes 38% -> 55%; longest idle s 182 -> 211; first nights lost 1/20 -> 0/20; minutes 18.6 -> 9.9, **newly missed**; sk rounds left / ft nights dry 14/20 -> 3/20, **newly missed**; men lost 1 -> 0, **newly missed**; packs passed 0% -> 31%; kills 18 -> 4

## After the jobs (gameplay thirteen, 530a6048), 05's way (--held 05)

05's held decisions (Addendum 12, 14): on: rifleAtDoor, everyHitKillsTheMan, bandOnlyAdds, noFlares. The night at 530a6048 reads no band.

Printed by `node tools/night-table.ts` (720 nights): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **71 of 120** row targets. The sim on 05's parks meets 93 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 70 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-1, ft 1-2) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 153 **miss** (77 / 17) | 50% **miss** (55% / 53%) | 47% **miss** (0% / 11%) | 156 **miss** (56 / 111) | 0/20 met (1/100 / 1/100) | 13.3 met (10.2 / 16.3) | 12 **miss** (2 / 4) | 1 met (0 / 0) | 62% met (26% / 15%) | 9 met (6 / 9) |
| compact | first-timer | 16 met (11 / 11) | 54% **miss** (56% / 47%) | 38% **miss** (4% / 18%) | 151 **miss** (73 / 150) | 0/20 met (2/100 / 5/100) | 14.0 met (8.4 / 16.5) | 7/20 **miss** (46/100 / 47/100) | 1 met (2 / 1) | 4% met (10% / 24%) | 11 met (8 / 9) |
| sprawling | skilled | 118 met (105 / 9) | 67% **miss** (62% / 79%) | 24% **miss** (2% / 9%) | 133 **miss** (77 / 102) | 0/20 met (2/100 / 0/100) | 12.1 met (12.2 / 13.9) | 3 met (0 / 8) | 0 met (1 / 0) | 30% met (21% / 24%) | 17 met (9 / 9) |
| sprawling | first-timer | 124 **miss** (11 / 11) | 70% met (62% / 62%) | 19% **miss** (10% / 14%) | 129 **miss** (99 / 131) | 3/20 met (1/100 / 6/100) | 19.7 met (10.4 / 19.3) | 18/20 met (41/100 / 50/100) | 2 met (1 / 2) | 8% met (9% / 16%) | 19 met (8 / 12) |
| exposed | skilled | 250 **miss** (1 / 79) | 67% **miss** (75% / 50%) | 26% **miss** (0% / 24%) | 141 **miss** (63 / 237) | 0/20 met (0/100 / 0/100) | 12.1 met (7.1 / 11.2) | 12 **miss** (6 / 5) | 0 met (0 / 0) | 42% met (8% / 25%) | 20 met (6 / 8) |
| exposed | first-timer | 65 met (11 / 11) | 67% met (64% / 56%) | 26% **miss** (8% / 18%) | 126 **miss** (100 / 222) | 0/20 met (6/100 / 5/100) | 13.6 met (9.7 / 13.6) | 20/20 met (66/100 / 61/100) | 1 met (2 / 2) | 0% met (5% / 25%) | 23 met (8 / 9) |
| six-follower-1 | skilled | 317 **miss** (33 / 41) | 54% **miss** (59% / 69%) | 25% **miss** (7% / 9%) | 139 **miss** (110 / 127) | 0/20 met (0/100 / 0/100) | 12.4 **miss** (15.7 / 12.6) | 12 **miss** (5 / 7) | 0 met (0 / 0) | 58% met (35% / 19%) | 8 met (11 / 10) |
| six-follower-1 | first-timer | 21 met (11 / 11) | 58% **miss** (53% / 50%) | 23% **miss** (11% / 12%) | 142 **miss** (123 / 124) | 4/20 met (16/100 / 0/100) | 11.4 **miss** (17.2 / 17.0) | 20/20 met (60/100 / 29/100) | 2 met (2 / 1) | 16% met (23% / 23%) | 12 met (11 / 9) |
| six-optimiser-30 | skilled | 127 **miss** (84 / 68) | 67% **miss** (80% / 69%) | 25% **miss** (3% / 10%) | 177 **miss** (70 / 110) | 1/20 met (0/100 / 0/100) | 23.4 met (14.3 / 12.7) | 6 **miss** (3 / 6) | 1 met (0 / 0) | 25% met (25% / 10%) | 23 met (13 / 11) |
| six-optimiser-30 | first-timer | 109 met (11 / 11) | 68% met (60% / 50%) | 26% **miss** (6% / 17%) | 182 **miss** (92 / 166) | 11/20 **miss** (6/100 / 7/100) | 30.2 met (13.6 / 13.5) | 19/20 met (45/100 / 61/100) | 1 met (1 / 1) | 10% met (26% / 26%) | 29 met (9 / 8) |
| six-careful-60 | skilled | 224 **miss** (306 / 306) | 77% met (44% / 44%) | 16% **miss** (22% / 22%) | 101 **miss** (206 / 206) | 0/20 met (0/100 / 0/100) | 10.8 **miss** (17.0 / 17.0) | 12 **miss** (4 / 4) | 1 met (0 / 0) | 44% met (60% / 60%) | 11 met (9 / 9) |
| six-careful-60 | first-timer | 126 **miss** (11 / 11) | 65% met (44% / 44%) | 26% **miss** (16% / 16%) | 138 **miss** (144 / 144) | 0/20 met (1/100 / 1/100) | 14.2 **miss** (15.4 / 15.4) | 17/20 met (42/100 / 42/100) | 1 met (1 / 1) | 24% met (32% / 32%) | 14 met (9 / 9) |

The core's other columns, the same rows (medians; shares are means): shots; the big one's strikes (strikeStart: rule 8's charge since gameplay fourteen, the strike by cells walked before it);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (off every job's lamps, which burn all night since 05 step 5: the lit path and dark lane of step 2 are not built);
R139: the hits on you or a man over the row's nights, the bare ones (in the frame under 1 s of the 3 s before, by tools/actors/frame.ts as strikes.ts reads it, and no `tell` 1.5 s or more before), the median seconds in the frame before a hit, and the hits on you (Addendum 15: whether each mended before a second came is not read yet).

| park | player | shots | strikes | cost | dark walk | dark shots | R139 hits | bare | s in frame | on you |
|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 9 | 5 | 0.85 | 30% | 5% | 17 | 17 | 0.00 | 0 |
| compact | first-timer | 23 | 5 | 1.05 | 10% | 0% | 21 | 17 | 0.00 | 0 |
| sprawling | skilled | 18 | 5 | 0.45 | 32% | 29% | 9 | 9 | 0.00 | 0 |
| sprawling | first-timer | 41 | 6 | 2.45 | 34% | 21% | 52 | 37 | 0.30 | 3 |
| exposed | skilled | 20 | 5 | 0.60 | 32% | 45% | 12 | 12 | 0.00 | 0 |
| exposed | first-timer | 43 | 5 | 1.25 | 13% | 27% | 25 | 23 | 0.00 | 0 |
| six-follower-1 | skilled | 8 | 4 | 0.15 | 49% | 52% | 3 | 3 | 0.00 | 0 |
| six-follower-1 | first-timer | 27 | 3 | 2.40 | 36% | 42% | 48 | 26 | 0.67 | 4 |
| six-optimiser-30 | skilled | 23 | 9 | 1.35 | 31% | 36% | 27 | 26 | 0.00 | 1 |
| six-optimiser-30 | first-timer | 56 | 12 | 3.30 | 15% | 17% | 78 | 53 | 0.37 | 14 |
| six-careful-60 | skilled | 11 | 4 | 1.20 | 30% | 12% | 24 | 23 | 0.00 | 0 |
| six-careful-60 | first-timer | 28 | 5 | 1.40 | 26% | 11% | 28 | 21 | 0.00 | 0 |

**The order and the gap** (five parks a builder: careful-60, careful-61, careful-62, careful-63, careful-64; follower-1, follower-2, follower-3, follower-4, follower-5; optimiser-30, optimiser-31, optimiser-32, optimiser-33, optimiser-34; cost = men lost + 4 a lost first night, mean):

- skilled: careful 0.90, follower 0.88, optimiser 1.24: the order met
- first-timer: careful 1.75, follower 2.64, optimiser 2.72: the order met; the gap 0.97 met (2.0 or less)
- the sim: 05's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.38, optimiser-30 0.02, careful-60 0.05; first-timer follower-1 3.00, optimiser-30 1.82, careful-60 1.33; today's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.02, optimiser-30 0.00, careful-60 0.05; first-timer follower-1 1.13, optimiser-30 1.84, careful-60 1.33

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 30%, shots 5%; sprawling walk 32%, shots 29%; exposed walk 32%, shots 45%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 55%, fights 49%; sprawling walk 39%, fights 30%; exposed walk 27%, fights 15%; today's parks: (skilled, in the dark): compact walk 48%, fights 38%; sprawling walk 40%, fights 3%; exposed walk 43%, fights 3%

**The simulation on today's parks** misses 28 targets it met on 05's: compact skilled: nothing at stake in 10% of minutes or fewer; compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: nothing at stake in 10% of minutes or fewer; compact first-timer: no stretch over 90 s with nothing at stake; compact first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; sprawling skilled: no stretch over 90 s with nothing at stake; sprawling skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: nothing at stake in 10% of minutes or fewer; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: nothing at stake in 10% of minutes or fewer; exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-follower-1 first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 skilled: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 skilled: nothing at stake in 10% of minutes or fewer; six-optimiser-30 skilled: no stretch over 90 s with nothing at stake; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); six-optimiser-30 first-timer: nothing at stake in 10% of minutes or fewer; order: six-careful-60 first-timer costs 1.33 against 1.13 and 1.84; two nights: sprawling and exposed play alike in the dark. It now meets 5 it missed: compact first-timer: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); sprawling first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; sprawling first-timer: detail lost (05, not R123): skilled 0-2, first-timer 2-4; six-optimiser-30 first-timer: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights.


### What moved since the baseline

- compact skilled: 1st shot s 147 -> 153; idle minutes 35% -> 47%; longest idle s 133 -> 156; minutes 17.5 -> 13.3, **newly met**; sk rounds left / ft nights dry 22 -> 12; men lost 0 -> 1; packs passed 16% -> 62%, **newly met**; kills 15 -> 9
- compact first-timer: 1st shot s 164 -> 16, **newly met**; decision minutes 42% -> 54%; idle minutes 36% -> 38%; longest idle s 167 -> 151; first nights lost 1/20 -> 0/20; minutes 23.5 -> 14.0; sk rounds left / ft nights dry 10/20 -> 7/20, **newly missed**; packs passed 21% -> 4%; kills 15 -> 11
- sprawling skilled: 1st shot s 102 -> 118; decision minutes 50% -> 67%; idle minutes 42% -> 24%; longest idle s 186 -> 133; minutes 15.9 -> 12.1, **newly met**; sk rounds left / ft nights dry 5 -> 3, **newly met**; men lost 1 -> 0; packs passed 0% -> 30%, **newly met**; kills 18 -> 17
- sprawling first-timer: 1st shot s 134 -> 124; decision minutes 46% -> 70%, **newly met**; idle minutes 36% -> 19%; longest idle s 195 -> 129; first nights lost 4/20 -> 3/20; minutes 25.2 -> 19.7, **newly met**; sk rounds left / ft nights dry 20/20 -> 18/20; packs passed 0% -> 8%
- exposed skilled: 1st shot s 130 -> 250; decision minutes 58% -> 67%; idle minutes 24% -> 26%; longest idle s 156 -> 141; minutes 17.2 -> 12.1, **newly met**; sk rounds left / ft nights dry 18 -> 12; packs passed 18% -> 42%, **newly met**; kills 21 -> 20
- exposed first-timer: 1st shot s 178 -> 65, **newly met**; decision minutes 52% -> 67%, **newly met**; idle minutes 27% -> 26%; longest idle s 181 -> 126; first nights lost 2/20 -> 0/20; minutes 26.4 -> 13.6, **newly met**; sk rounds left / ft nights dry 14/20 -> 20/20; men lost 2 -> 1; packs passed 13% -> 0%; kills 22 -> 23
- six-follower-1 skilled: 1st shot s 173 -> 317; decision minutes 45% -> 54%; idle minutes 38% -> 25%; longest idle s 136 -> 139; minutes 10.5 -> 12.4; sk rounds left / ft nights dry 13 -> 12; packs passed 22% -> 58%, **newly met**; kills 9 -> 8
- six-follower-1 first-timer: 1st shot s 217 -> 21, **newly met**; decision minutes 39% -> 58%; idle minutes 42% -> 23%; longest idle s 216 -> 142; first nights lost 3/20 -> 4/20; minutes 17.9 -> 11.4; sk rounds left / ft nights dry 17/20 -> 20/20; men lost 1 -> 2; packs passed 10% -> 16%
- six-optimiser-30 skilled: 1st shot s 128 -> 127; decision minutes 53% -> 67%; idle minutes 45% -> 25%; longest idle s 183 -> 177; first nights lost 0/20 -> 1/20; minutes 17.4 -> 23.4; sk rounds left / ft nights dry 17 -> 6; men lost 0 -> 1; packs passed 9% -> 25%, **newly met**; kills 18 -> 23
- six-optimiser-30 first-timer: 1st shot s 173 -> 109, **newly met**; decision minutes 50% -> 68%, **newly met**; idle minutes 38% -> 26%; longest idle s 205 -> 182; first nights lost 5/20 -> 11/20; minutes 34.0 -> 30.2; sk rounds left / ft nights dry 16/20 -> 19/20; packs passed 9% -> 10%; kills 18 -> 29
- six-careful-60 skilled: 1st shot s 79 -> 224, **newly missed**; decision minutes 57% -> 77%, **newly met**; idle minutes 38% -> 16%; longest idle s 142 -> 101; minutes 13.6 -> 10.8; sk rounds left / ft nights dry 10 -> 12; men lost 0 -> 1; packs passed 0% -> 44%, **newly met**; kills 18 -> 11
- six-careful-60 first-timer: 1st shot s 124 -> 126; decision minutes 50% -> 65%, **newly met**; idle minutes 38% -> 26%; longest idle s 213 -> 138; first nights lost 7/20 -> 0/20, **newly met**; minutes 25.2 -> 14.2, **newly missed**; sk rounds left / ft nights dry 20/20 -> 17/20; men lost 2 -> 1; packs passed 0% -> 24%; kills 17 -> 14


### What moved since the verb, 05's way (after-verb-05-rows.json)

- compact skilled: 1st shot s 272 -> 153; decision minutes 52% -> 50%; idle minutes 30% -> 47%; longest idle s 171 -> 156; first nights lost 3/20 -> 0/20, **newly met**; minutes 21.7 -> 13.3, **newly met**; sk rounds left / ft nights dry 10 -> 12; men lost 2 -> 1, **newly met**; packs passed 14% -> 62%, **newly met**; kills 17 -> 9
- compact first-timer: 1st shot s 14 -> 16; decision minutes 52% -> 54%; idle minutes 27% -> 38%; longest idle s 166 -> 151; first nights lost 1/20 -> 0/20; minutes 22.5 -> 14.0; sk rounds left / ft nights dry 14/20 -> 7/20, **newly missed**; men lost 2 -> 1; packs passed 5% -> 4%; kills 19 -> 11
- sprawling skilled: 1st shot s 130 -> 118, **newly met**; decision minutes 55% -> 67%; idle minutes 23% -> 24%; longest idle s 162 -> 133; minutes 24.6 -> 12.1, **newly met**; sk rounds left / ft nights dry 7 -> 3, **newly met**; men lost 1 -> 0; packs passed 20% -> 30%, **newly met**; kills 24 -> 17
- sprawling first-timer: 1st shot s 12 -> 124, **newly missed**; decision minutes 54% -> 70%, **newly met**; idle minutes 23% -> 19%; longest idle s 190 -> 129; first nights lost 15/20 -> 3/20, **newly met**; minutes 36.9 -> 19.7, **newly met**; sk rounds left / ft nights dry 20/20 -> 18/20; packs passed 13% -> 8%; kills 31 -> 19
- exposed skilled: 1st shot s 463 -> 250; decision minutes 58% -> 67%; idle minutes 30% -> 26%; longest idle s 228 -> 141; minutes 21.5 -> 12.1, **newly met**; men lost 1 -> 0; packs passed 4% -> 42%, **newly met**; kills 26 -> 20
- exposed first-timer: 1st shot s 12 -> 65; decision minutes 50% -> 67%, **newly met**; idle minutes 30% -> 26%; longest idle s 191 -> 126; first nights lost 2/20 -> 0/20; minutes 28.1 -> 13.6, **newly met**; sk rounds left / ft nights dry 16/20 -> 20/20; men lost 2 -> 1; packs passed 6% -> 0%; kills 24 -> 23
- six-follower-1 skilled: 1st shot s 366 -> 317; decision minutes 45% -> 54%; idle minutes 41% -> 25%; longest idle s 236 -> 139; minutes 19.2 -> 12.4, **newly missed**; sk rounds left / ft nights dry 9 -> 12; packs passed 31% -> 58%; kills 12 -> 8
- six-follower-1 first-timer: 1st shot s 252 -> 21, **newly met**; decision minutes 50% -> 58%; idle minutes 34% -> 23%; longest idle s 217 -> 142; first nights lost 5/20 -> 4/20, **newly met**; minutes 35.5 -> 11.4; sk rounds left / ft nights dry 15/20 -> 20/20; men lost 1 -> 2; kills 17 -> 12
- six-optimiser-30 skilled: 1st shot s 243 -> 127; decision minutes 57% -> 67%; idle minutes 20% -> 25%; longest idle s 154 -> 177; sk rounds left / ft nights dry 9 -> 6; packs passed 15% -> 25%, **newly met**; kills 26 -> 23
- six-optimiser-30 first-timer: 1st shot s 12 -> 109; decision minutes 51% -> 68%, **newly met**; idle minutes 33% -> 26%; longest idle s 215 -> 182; minutes 39.2 -> 30.2, **newly met**; sk rounds left / ft nights dry 20/20 -> 19/20; packs passed 9% -> 10%; kills 28 -> 29
- six-careful-60 skilled: 1st shot s 109 -> 224, **newly missed**; decision minutes 56% -> 77%, **newly met**; idle minutes 21% -> 16%; longest idle s 137 -> 101; first nights lost 1/20 -> 0/20; minutes 17.9 -> 10.8, **newly missed**; sk rounds left / ft nights dry 4 -> 12, **newly missed**; packs passed 13% -> 44%, **newly met**; kills 23 -> 11
- six-careful-60 first-timer: 1st shot s 119 -> 126, **newly missed**; decision minutes 46% -> 65%, **newly met**; idle minutes 27% -> 26%; longest idle s 190 -> 138; first nights lost 4/20 -> 0/20; minutes 28.2 -> 14.2, **newly missed**; sk rounds left / ft nights dry 15/20 -> 17/20; packs passed 15% -> 24%; kills 26 -> 14

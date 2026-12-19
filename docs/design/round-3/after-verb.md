# After the verb (05 step 3, gameplay twelve, main 983141ba)

The oracle's check of gameplay's round twelve, against the baseline (`baseline.md`, main df99d3fd). Two tables: the
night as published (05's four held decisions off, Addendum 12; 720 nights, the order included, dinopark-w1, 35 min),
and the night with the four taken 05's way (`--held 05`; 240 nights, no order, this machine, 29 min). Each ends with
what moved since the baseline (`--against docs/design/round-3/baseline-rows.json`).

- **As published: 49 -> 46 of 120.** The step was meant to leave this night as it was, and it did not: with no saves and
  a man for each hit, nights are shorter (first-timer 17.0 to 25.3 min, from 17.9 to 34.0), its first nights lost fall to
  1 of 20 on every park, its men lost fall to 0 or 1 (newly missed on 4 rows), and it runs dry in 2 to 14 nights of 20
  where it ran dry in 10 to 20 (newly missed on 5 rows). The skilled player ends with 12 to 21 rounds (5 to 22 before).
  The order still misses for the first-timer (careful 1.40 against follower 0.78 and optimiser 1.11).
- **05's way: 49 -> 54 of 120.** The first-timer's first shot comes at 12 to 14 s on 4 parks (newly met) and idle minutes
  fall on 10 of 12 rows; but the skilled player's first shot comes later (compact 147 -> 272 s, exposed 130 -> 463,
  follower-1 173 -> 366): it walks to a station's rack before its first job with the rifle already in hand. First nights
  lost rise (sprawling first-timer 4 -> 15 of 20, optimiser-30 5 -> 11, compact skilled 0 -> 3).

## After gameplay twelve, the verb (05 step 3), main 983141ba, as published

05's held decisions (Addendum 12): as published (all four held).

Printed by `node tools/night-table.ts` (720 nights, 35 min): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **46 of 120** row targets. The sim on 05's parks meets 106 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 95 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-2, ft 2-4) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 147 **miss** (71 / 17) | 50% **miss** (64% / 59%) | 35% **miss** (0% / 5%) | 133 **miss** (50 / 97) | 0/20 met (6/100 / 1/100) | 15.8 **miss** (10.6 / 16.6) | 22 **miss** (0 / 3) | 0 met (1 / 0) | 20% **miss** (35% / 18%) | 18 met (7 / 13) |
| compact | first-timer | 164 **miss** (11 / 11) | 44% **miss** (60% / 52%) | 34% **miss** (3% / 9%) | 149 **miss** (70 / 121) | 1/20 met (17/100 / 15/100) | 19.1 met (9.2 / 18.9) | 4/20 **miss** (65/100 / 70/100) | 0 **miss** (3 / 2) | 20% met (16% / 26%) | 18 met (8 / 11) |
| sprawling | skilled | 102 met (87 / 9) | 57% **miss** (67% / 75%) | 44% **miss** (1% / 2%) | 182 **miss** (60 / 71) | 0/20 met (4/100 / 0/100) | 13.6 met (12.8 / 14.6) | 16 **miss** (0 / 4) | 0 met (1 / 0) | 0% **miss** (42% / 42%) | 18 met (10 / 15) |
| sprawling | first-timer | 134 **miss** (11 / 11) | 47% **miss** (64% / 64%) | 36% **miss** (5% / 7%) | 170 **miss** (94 / 103) | 1/20 met (14/100 / 18/100) | 17.0 met (11.4 / 20.6) | 8/20 **miss** (63/100 / 71/100) | 0 **miss** (2 / 2) | 0% met (16% / 22%) | 20 met (8 / 14) |
| exposed | skilled | 130 **miss** (1 / 79) | 62% **miss** (75% / 58%) | 33% **miss** (0% / 6%) | 152 **miss** (56 / 111) | 0/20 met (0/100 / 0/100) | 13.1 met (7.1 / 11.3) | 21 **miss** (4 / 3) | 0 met (0 / 0) | 17% **miss** (19% / 43%) | 22 met (7 / 11) |
| exposed | first-timer | 178 **miss** (11 / 11) | 56% **miss** (70% / 54%) | 24% **miss** (7% / 10%) | 149 **miss** (90 / 123) | 1/20 met (6/100 / 10/100) | 18.0 met (10.4 / 15.5) | 2/20 **miss** (82/100 / 80/100) | 0 **miss** (2 / 2) | 21% met (13% / 24%) | 22 met (8 / 9) |
| six-follower-1 | skilled | 173 **miss** (33 / 41) | 45% **miss** (59% / 62%) | 40% **miss** (6% / 5%) | 165 **miss** (110 / 105) | 0/20 met (0/100 / 0/100) | 10.0 **miss** (15.8 / 14.8) | 21 **miss** (3 / 7) | 0 met (0 / 0) | 24% **miss** (37% / 35%) | 9 met (12 / 10) |
| six-follower-1 | first-timer | 225 **miss** (11 / 11) | 38% **miss** (53% / 54%) | 37% **miss** (10% / 9%) | 146 **miss** (123 / 114) | 1/20 met (23/100 / 16/100) | 13.5 **miss** (18.5 / 19.5) | 5/20 **miss** (57/100 / 65/100) | 0 **miss** (2 / 2) | 20% met (25% / 22%) | 12 met (11 / 10) |
| six-optimiser-30 | skilled | 128 **miss** (84 / 68) | 63% **miss** (67% / 69%) | 50% **miss** (2% / 4%) | 267 **miss** (67 / 80) | 0/20 met (0/100 / 0/100) | 14.7 **miss** (14.4 / 13.0) | 16 **miss** (3 / 5) | 0 met (0 / 0) | 14% **miss** (26% / 25%) | 15 met (13 / 12) |
| six-optimiser-30 | first-timer | 173 **miss** (11 / 11) | 56% **miss** (57% / 54%) | 39% **miss** (4% / 7%) | 199 **miss** (83 / 92) | 1/20 met (24/100 / 7/100) | 25.3 met (15.0 / 13.2) | 7/20 **miss** (66/100 / 59/100) | 0 **miss** (2 / 2) | 8% met (22% / 30%) | 18 met (9 / 8) |
| six-careful-60 | skilled | 79 met (9 / 9) | 54% **miss** (61% / 61%) | 42% **miss** (9% / 9%) | 167 **miss** (102 / 102) | 0/20 met (0/100 / 0/100) | 13.2 **miss** (17.2 / 17.2) | 12 **miss** (3 / 3) | 0 met (0 / 0) | 0% **miss** (33% / 33%) | 18 met (16 / 16) |
| six-careful-60 | first-timer | 177 **miss** (11 / 11) | 47% **miss** (53% / 53%) | 38% **miss** (7% / 7%) | 182 **miss** (101 / 101) | 1/20 met (5/100 / 5/100) | 18.6 met (17.0 / 17.0) | 14/20 met (59/100 / 59/100) | 1 **miss** (2 / 2) | 0% met (31% / 31%) | 18 met (13 / 13) |

The core's other columns, the same rows (medians; shares are means): shots; the headline's strikes (today's, by cells walked: rule 8's big one is not built);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (unlit by a relay's lamps: the lit path and dark lane of step 2 are not built).

| park | player | shots | strikes | cost | dark walk | dark shots |
|---|---|---|---|---|---|---|
| compact | skilled | 18 | 4 | 0.55 | 42% | 91% |
| compact | first-timer | 35 | 4 | 0.85 | 39% | 82% |
| sprawling | skilled | 18 | 3 | 0.55 | 62% | 67% |
| sprawling | first-timer | 35 | 4 | 0.90 | 60% | 62% |
| exposed | skilled | 22 | 3 | 0.30 | 45% | 89% |
| exposed | first-timer | 38 | 4 | 0.75 | 46% | 89% |
| six-follower-1 | skilled | 9 | 2 | 0.00 | 71% | 96% |
| six-follower-1 | first-timer | 18 | 2 | 0.35 | 61% | 89% |
| six-optimiser-30 | skilled | 15 | 4 | 0.25 | 29% | 84% |
| six-optimiser-30 | first-timer | 35 | 7 | 0.80 | 33% | 80% |
| six-careful-60 | skilled | 18 | 3 | 0.30 | 43% | 96% |
| six-careful-60 | first-timer | 34 | 4 | 1.40 | 51% | 95% |

**The order and the gap** (five parks a builder: careful-60, careful-61, careful-62, careful-63, careful-64; follower-1, follower-2, follower-3, follower-4, follower-5; optimiser-30, optimiser-31, optimiser-32, optimiser-33, optimiser-34; cost = men lost + 4 a lost first night, mean):

- skilled: careful 0.31, follower 0.39, optimiser 0.54: the order met
- first-timer: careful 1.40, follower 0.78, optimiser 1.11: the order **miss**; the gap 0.62 met (2.0 or less)
- the sim: 05's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.58, optimiser-30 0.14, careful-60 0.17; first-timer follower-1 3.41, optimiser-30 3.01, careful-60 1.95; today's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.03, optimiser-30 0.07, careful-60 0.17; first-timer follower-1 2.73, optimiser-30 2.11, careful-60 1.95

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 42%, shots 91%; sprawling walk 62%, shots 67%; exposed walk 45%, shots 89%. compact/sprawling met, compact/exposed **miss**, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 53%, fights 48%; sprawling walk 41%, fights 29%; exposed walk 28%, fights 18%; today's parks: (skilled, in the dark): compact walk 50%, fights 36%; sprawling walk 39%, fights 5%; exposed walk 42%, fights 1%

**The simulation on today's parks** misses 17 targets it met on 05's: compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); compact first-timer: no stretch over 90 s with nothing at stake; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; exposed first-timer: no stretch over 90 s with nothing at stake; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: no stretch over 90 s with nothing at stake; order: six-careful-60 skilled costs 0.17 against 0.03 and 0.07; two nights: sprawling and exposed play alike in the dark. It now meets 6 it missed: compact skilled: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); six-optimiser-30 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)).


## What moved

- compact skilled: minutes 17.5 -> 15.8; packs passed 16% -> 20%; kills 15 -> 18
- compact first-timer: decision minutes 42% -> 44%; idle minutes 36% -> 34%; longest idle s 167 -> 149; minutes 23.5 -> 19.1; sk rounds left / ft nights dry 10/20 -> 4/20, **newly missed**; men lost 1 -> 0; packs passed 21% -> 20%; kills 15 -> 18
- sprawling skilled: decision minutes 50% -> 57%; idle minutes 42% -> 44%; longest idle s 186 -> 182; minutes 15.9 -> 13.6, **newly met**; sk rounds left / ft nights dry 5 -> 16; men lost 1 -> 0
- sprawling first-timer: decision minutes 46% -> 47%; longest idle s 195 -> 170; first nights lost 4/20 -> 1/20; minutes 25.2 -> 17.0, **newly met**; sk rounds left / ft nights dry 20/20 -> 8/20, **newly missed**; men lost 2 -> 0, **newly missed**; kills 19 -> 20
- exposed skilled: decision minutes 58% -> 62%; idle minutes 24% -> 33%; longest idle s 156 -> 152; minutes 17.2 -> 13.1, **newly met**; sk rounds left / ft nights dry 18 -> 21; packs passed 18% -> 17%; kills 21 -> 22
- exposed first-timer: decision minutes 52% -> 56%; idle minutes 27% -> 24%; longest idle s 181 -> 149; first nights lost 2/20 -> 1/20; minutes 26.4 -> 18.0, **newly met**; sk rounds left / ft nights dry 14/20 -> 2/20, **newly missed**; men lost 2 -> 0, **newly missed**; packs passed 13% -> 21%
- six-follower-1 skilled: idle minutes 38% -> 40%; longest idle s 136 -> 165; minutes 10.5 -> 10.0; sk rounds left / ft nights dry 13 -> 21; packs passed 22% -> 24%
- six-follower-1 first-timer: 1st shot s 217 -> 225; decision minutes 39% -> 38%; idle minutes 42% -> 37%; longest idle s 216 -> 146; first nights lost 3/20 -> 1/20; minutes 17.9 -> 13.5; sk rounds left / ft nights dry 17/20 -> 5/20, **newly missed**; men lost 1 -> 0; packs passed 10% -> 20%
- six-optimiser-30 skilled: decision minutes 53% -> 63%; idle minutes 45% -> 50%; longest idle s 183 -> 267; minutes 17.4 -> 14.7, **newly missed**; sk rounds left / ft nights dry 17 -> 16; packs passed 9% -> 14%; kills 18 -> 15
- six-optimiser-30 first-timer: decision minutes 50% -> 56%; idle minutes 38% -> 39%; longest idle s 205 -> 199; first nights lost 5/20 -> 1/20, **newly met**; minutes 34.0 -> 25.3; sk rounds left / ft nights dry 16/20 -> 7/20, **newly missed**; men lost 1 -> 0; packs passed 9% -> 8%
- six-careful-60 skilled: decision minutes 57% -> 54%; idle minutes 38% -> 42%; longest idle s 142 -> 167; minutes 13.6 -> 13.2; sk rounds left / ft nights dry 10 -> 12
- six-careful-60 first-timer: 1st shot s 124 -> 177; decision minutes 50% -> 47%; longest idle s 213 -> 182; first nights lost 7/20 -> 1/20, **newly met**; minutes 25.2 -> 18.6; sk rounds left / ft nights dry 20/20 -> 14/20; men lost 2 -> 1, **newly missed**; kills 17 -> 18

## After gameplay twelve, the verb (05 step 3), main 983141ba, 05's held decisions taken

05's held decisions (Addendum 12): played 05's way: rifleAtDoor, everyHitKillsTheMan, bandOnlyAdds, noFlares.

Printed by `node tools/night-table.ts` (240 nights, 29 min): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **54 of 120** row targets. The sim on 05's parks meets 106 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 95 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-2, ft 2-4) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 272 **miss** (71 / 17) | 52% **miss** (64% / 59%) | 30% **miss** (0% / 5%) | 171 **miss** (50 / 97) | 3/20 **miss** (6/100 / 1/100) | 21.7 **miss** (10.6 / 16.6) | 10 **miss** (0 / 3) | 2 met (1 / 0) | 14% **miss** (35% / 18%) | 17 met (7 / 13) |
| compact | first-timer | 14 met (11 / 11) | 52% **miss** (60% / 52%) | 27% **miss** (3% / 9%) | 166 **miss** (70 / 121) | 1/20 met (17/100 / 15/100) | 22.5 met (9.2 / 18.9) | 14/20 met (65/100 / 70/100) | 2 met (3 / 2) | 5% met (16% / 26%) | 19 met (8 / 11) |
| sprawling | skilled | 130 **miss** (87 / 9) | 55% **miss** (67% / 75%) | 23% **miss** (1% / 2%) | 162 **miss** (60 / 71) | 0/20 met (4/100 / 0/100) | 24.6 **miss** (12.8 / 14.6) | 7 **miss** (0 / 4) | 1 met (1 / 0) | 20% **miss** (42% / 42%) | 24 met (10 / 15) |
| sprawling | first-timer | 12 met (11 / 11) | 54% **miss** (64% / 64%) | 23% **miss** (5% / 7%) | 190 **miss** (94 / 103) | 15/20 **miss** (14/100 / 18/100) | 36.9 **miss** (11.4 / 20.6) | 20/20 met (63/100 / 71/100) | 2 met (2 / 2) | 13% met (16% / 22%) | 31 met (8 / 14) |
| exposed | skilled | 463 **miss** (1 / 79) | 58% **miss** (75% / 58%) | 30% **miss** (0% / 6%) | 228 **miss** (56 / 111) | 0/20 met (0/100 / 0/100) | 21.5 **miss** (7.1 / 11.3) | 12 **miss** (4 / 3) | 1 met (0 / 0) | 4% **miss** (19% / 43%) | 26 met (7 / 11) |
| exposed | first-timer | 12 met (11 / 11) | 50% **miss** (70% / 54%) | 30% **miss** (7% / 10%) | 191 **miss** (90 / 123) | 2/20 met (6/100 / 10/100) | 28.1 **miss** (10.4 / 15.5) | 16/20 met (82/100 / 80/100) | 2 met (2 / 2) | 6% met (13% / 24%) | 24 met (8 / 9) |
| six-follower-1 | skilled | 366 **miss** (33 / 41) | 45% **miss** (59% / 62%) | 41% **miss** (6% / 5%) | 236 **miss** (110 / 105) | 0/20 met (0/100 / 0/100) | 19.2 met (15.8 / 14.8) | 9 **miss** (3 / 7) | 0 met (0 / 0) | 31% met (37% / 35%) | 12 met (12 / 10) |
| six-follower-1 | first-timer | 252 **miss** (11 / 11) | 50% **miss** (53% / 54%) | 34% **miss** (10% / 9%) | 217 **miss** (123 / 114) | 5/20 **miss** (23/100 / 16/100) | 35.5 **miss** (18.5 / 19.5) | 15/20 met (57/100 / 65/100) | 1 **miss** (2 / 2) | 16% met (25% / 22%) | 17 met (11 / 10) |
| six-optimiser-30 | skilled | 243 **miss** (84 / 68) | 57% **miss** (67% / 69%) | 20% **miss** (2% / 4%) | 154 **miss** (67 / 80) | 1/20 met (0/100 / 0/100) | 23.4 met (14.4 / 13.0) | 9 **miss** (3 / 5) | 1 met (0 / 0) | 15% **miss** (26% / 25%) | 26 met (13 / 12) |
| six-optimiser-30 | first-timer | 12 met (11 / 11) | 51% **miss** (57% / 54%) | 33% **miss** (4% / 7%) | 215 **miss** (83 / 92) | 11/20 **miss** (24/100 / 7/100) | 39.2 **miss** (15.0 / 13.2) | 20/20 met (66/100 / 59/100) | 1 **miss** (2 / 2) | 9% met (22% / 30%) | 28 met (9 / 8) |
| six-careful-60 | skilled | 109 met (9 / 9) | 56% **miss** (61% / 61%) | 21% **miss** (9% / 9%) | 137 **miss** (102 / 102) | 1/20 met (0/100 / 0/100) | 17.9 met (17.2 / 17.2) | 4 met (3 / 3) | 1 met (0 / 0) | 13% **miss** (33% / 33%) | 23 met (16 / 16) |
| six-careful-60 | first-timer | 119 met (11 / 11) | 46% **miss** (53% / 53%) | 27% **miss** (7% / 7%) | 190 **miss** (101 / 101) | 4/20 met (5/100 / 5/100) | 28.2 met (17.0 / 17.0) | 15/20 met (59/100 / 59/100) | 1 **miss** (2 / 2) | 15% met (31% / 31%) | 26 met (13 / 13) |

The core's other columns, the same rows (medians; shares are means): shots; the headline's strikes (today's, by cells walked: rule 8's big one is not built);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (unlit by a relay's lamps: the lit path and dark lane of step 2 are not built).

| park | player | shots | strikes | cost | dark walk | dark shots |
|---|---|---|---|---|---|---|
| compact | skilled | 17 | 7 | 2.35 | 59% | 67% |
| compact | first-timer | 39 | 7 | 1.65 | 47% | 83% |
| sprawling | skilled | 26 | 8 | 1.65 | 78% | 87% |
| sprawling | first-timer | 57 | 11 | 4.75 | 80% | 87% |
| exposed | skilled | 26 | 7 | 1.45 | 68% | 84% |
| exposed | first-timer | 48 | 9 | 2.55 | 64% | 87% |
| six-follower-1 | skilled | 12 | 6 | 0.35 | 83% | 96% |
| six-follower-1 | first-timer | 35 | 12 | 2.10 | 86% | 84% |
| six-optimiser-30 | skilled | 26 | 8 | 1.45 | 53% | 68% |
| six-optimiser-30 | first-timer | 52 | 14 | 3.80 | 53% | 76% |
| six-careful-60 | skilled | 26 | 6 | 1.60 | 62% | 85% |
| six-careful-60 | first-timer | 52 | 9 | 2.30 | 64% | 82% |

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 59%, shots 67%; sprawling walk 78%, shots 87%; exposed walk 68%, shots 84%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 53%, fights 48%; sprawling walk 41%, fights 29%; exposed walk 28%, fights 18%; today's parks: (skilled, in the dark): compact walk 50%, fights 36%; sprawling walk 39%, fights 5%; exposed walk 42%, fights 1%

**The simulation on today's parks** misses 17 targets it met on 05's: compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); compact first-timer: no stretch over 90 s with nothing at stake; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; exposed first-timer: no stretch over 90 s with nothing at stake; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: no stretch over 90 s with nothing at stake; order: six-careful-60 skilled costs 0.17 against 0.03 and 0.07; two nights: sprawling and exposed play alike in the dark. It now meets 6 it missed: compact skilled: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); six-optimiser-30 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)).


## What moved

- compact skilled: 1st shot s 147 -> 272; decision minutes 50% -> 52%; idle minutes 35% -> 30%; longest idle s 133 -> 171; first nights lost 0/20 -> 3/20, **newly missed**; minutes 17.5 -> 21.7; sk rounds left 22 -> 10; men lost 0 -> 2; packs passed 16% -> 14%; kills 15 -> 17
- compact first-timer: 1st shot s 164 -> 14, **newly met**; decision minutes 42% -> 52%; idle minutes 36% -> 27%; longest idle s 167 -> 166; minutes 23.5 -> 22.5; sk rounds left 10/20 -> 14/20; men lost 1 -> 2, **newly met**; packs passed 21% -> 5%; kills 15 -> 19
- sprawling skilled: 1st shot s 102 -> 130, **newly missed**; decision minutes 50% -> 55%; idle minutes 42% -> 23%; longest idle s 186 -> 162; minutes 15.9 -> 24.6; sk rounds left 5 -> 7; packs passed 0% -> 20%; kills 18 -> 24
- sprawling first-timer: 1st shot s 134 -> 12, **newly met**; decision minutes 46% -> 54%; idle minutes 36% -> 23%; longest idle s 195 -> 190; first nights lost 4/20 -> 15/20, **newly missed**; minutes 25.2 -> 36.9; packs passed 0% -> 13%; kills 19 -> 31
- exposed skilled: 1st shot s 130 -> 463; idle minutes 24% -> 30%; longest idle s 156 -> 228; minutes 17.2 -> 21.5; sk rounds left 18 -> 12; men lost 0 -> 1; packs passed 18% -> 4%; kills 21 -> 26
- exposed first-timer: 1st shot s 178 -> 12, **newly met**; decision minutes 52% -> 50%; idle minutes 27% -> 30%; longest idle s 181 -> 191; minutes 26.4 -> 28.1; sk rounds left 14/20 -> 16/20; packs passed 13% -> 6%; kills 22 -> 24
- six-follower-1 skilled: 1st shot s 173 -> 366; idle minutes 38% -> 41%; longest idle s 136 -> 236; minutes 10.5 -> 19.2, **newly met**; sk rounds left 13 -> 9; packs passed 22% -> 31%, **newly met**; kills 9 -> 12
- six-follower-1 first-timer: 1st shot s 217 -> 252; decision minutes 39% -> 50%; idle minutes 42% -> 34%; longest idle s 216 -> 217; first nights lost 3/20 -> 5/20, **newly missed**; minutes 17.9 -> 35.5; sk rounds left 17/20 -> 15/20; packs passed 10% -> 16%; kills 12 -> 17
- six-optimiser-30 skilled: 1st shot s 128 -> 243; decision minutes 53% -> 57%; idle minutes 45% -> 20%; longest idle s 183 -> 154; first nights lost 0/20 -> 1/20; minutes 17.4 -> 23.4; sk rounds left 17 -> 9; men lost 0 -> 1; packs passed 9% -> 15%; kills 18 -> 26
- six-optimiser-30 first-timer: 1st shot s 173 -> 12, **newly met**; decision minutes 50% -> 51%; idle minutes 38% -> 33%; longest idle s 205 -> 215; first nights lost 5/20 -> 11/20; minutes 34.0 -> 39.2, **newly missed**; sk rounds left 16/20 -> 20/20; kills 18 -> 28
- six-careful-60 skilled: 1st shot s 79 -> 109; decision minutes 57% -> 56%; idle minutes 38% -> 21%; longest idle s 142 -> 137; first nights lost 0/20 -> 1/20; minutes 13.6 -> 17.9, **newly met**; sk rounds left 10 -> 4, **newly met**; men lost 0 -> 1; packs passed 0% -> 13%; kills 18 -> 23
- six-careful-60 first-timer: 1st shot s 124 -> 119, **newly met**; decision minutes 50% -> 46%; idle minutes 38% -> 27%; longest idle s 213 -> 190; first nights lost 7/20 -> 4/20, **newly met**; minutes 25.2 -> 28.2; sk rounds left 20/20 -> 15/20; men lost 2 -> 1, **newly missed**; packs passed 0% -> 15%; kills 17 -> 26

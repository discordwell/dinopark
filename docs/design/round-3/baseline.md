Ten lines (the oracle, 2026-12-18): today's night on 05's own terms.

1. Today's night (main df99d3fd; 720 nights: 6 parks x 20 night seeds x 2 players, and the order on 15 six-round parks; 58 min on a worker, 4 processes) meets **49 of 120** of 05 section 8's row targets. The sim meets 106 of 127 on 05's parks and 95 of 127 on today's.
2. Met on every row: kills (9 to 22 a night), the skilled player's first nights lost (0 of 20 everywhere) and men lost (0 or 1), the first-timer running dry in half its nights (10 to 20 of 20). Today's night is a shooter that a skilled player never loses.
3. Furthest from target, one: nothing at stake in 24 to 45% of minutes (target 10% or fewer) and stretches of 133 to 216 s with nothing at stake (target 90). All 12 rows miss both.
4. Furthest, two: the skilled player ends at the shelter with 5 to 22 rounds (target 4 or fewer) and passes 0 to 22% of the packs it meets (target 25 to 80%). It shoots everything and is never short.
5. Furthest, three: a decision in 39 to 58% of minutes (targets 70% skilled, 60% first-timer; all 12 rows miss), and the first shot at 102 to 217 s from the map (120 or fewer met on 2 rows of 12): the rifle is at a station.
6. Minutes miss on 8 rows: the reference parks are six-round parks now (the cut moved into the IPO) and run 15.9 to 26.4 min against 05's Series-A bands (skilled 7 to 15); 05's reference minutes want the six-round band or a reason.
7. The order: skilled met (careful 0.52, follower 0.60, optimiser 0.58); first-timer **missed** (careful 3.12 against 2.45 and 2.31); the gap 0.81 met. The first-timer loses 5 and 7 of 20 first nights on optimiser-30 and careful-60 (target 4).
8. Gameplay's steps should move: the verb (rule 1, the rifle at the door) the first shot under 120 s on every row and the skilled player's rounds left toward 4; the detail and restart (step 4) the first-timer's men lost from 1 or 2 to 2 to 4; wake (step 6) the packs passed and the decisions.
9. Core's steps should move: the bridge (step 2, lit path and dark lane) the walk and shots in the dark (today 30 to 72% and 66 to 97%); the band (step 8, a raptor beside every stretch, 1.1 rounds a raptor) the idle minutes, the longest idle stretch and the rounds left. Jobs (step 5) end the 45 s holds that fill idle minutes.
10. The sim itself, on today's parks, misses 17 targets it met on 05's: the quiet stretch (compact, exposed, optimiser), decisions on exposed and compact, minutes on compact and follower, rounds left on follower and optimiser, the skilled order (careful 0.17 against 0.03 and 0.07) and two nights (sprawling and exposed alike in the dark).

How to read it: decisions and stakes are read from the rules' state by `tools/night-measure.ts` (its header says how); a lost first night is R129 (2)'s night begun again at the door, or a night not ended in an hour. Rerun: `node tools/night-table.ts --jobs 4 --json rows.json`; `--against docs/design/round-3/baseline-rows.json` prints what moved.

## The baseline: 05 section 8 in the core at main df99d3fd

Printed by `node tools/night-table.ts` (720 nights, 58 min): each row is a park played on night seeds 1-20 by one night player; each cell is
the real core's number, `met` or `miss` against 05 section 8's target, then in brackets the simulation's on 05's parks / on today's parks
(`sim.mjs`, 100 seeds a row). Medians, except first nights lost and nights dry (counts), idle minutes and packs passed (means).

The core meets **49 of 120** row targets. The sim on 05's parks meets 106 of 127 (its 120 row targets and 7 for the order, the gap and two nights). The sim on today's parks meets 95 of 127 (its 120 row targets and 7 for the order, the gap and two nights).

| park | player | 1st shot s (<=120) | decision minutes (sk 70%, ft 60%) | idle minutes (<=10%) | longest idle s (<=90) | first nights lost (sk 5%, ft 20%) | minutes (ref sk 7-15, ft 9-25; six 15-25, 18-35) | sk rounds left (<=4) / ft nights dry (>=half) | men lost (sk 0-2, ft 2-4) | packs passed (sk 25-80%) | kills (sk 6, ft 3) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | skilled | 147 **miss** (71 / 17) | 50% **miss** (64% / 59%) | 35% **miss** (0% / 5%) | 133 **miss** (50 / 97) | 0/20 met (6/100 / 1/100) | 17.5 **miss** (10.6 / 16.6) | 22 **miss** (0 / 3) | 0 met (1 / 0) | 16% **miss** (35% / 18%) | 15 met (7 / 13) |
| compact | first-timer | 164 **miss** (11 / 11) | 42% **miss** (60% / 52%) | 36% **miss** (3% / 9%) | 167 **miss** (70 / 121) | 1/20 met (17/100 / 15/100) | 23.5 met (9.2 / 18.9) | 10/20 met (65/100 / 70/100) | 1 **miss** (3 / 2) | 21% met (16% / 26%) | 15 met (8 / 11) |
| sprawling | skilled | 102 met (87 / 9) | 50% **miss** (67% / 75%) | 42% **miss** (1% / 2%) | 186 **miss** (60 / 71) | 0/20 met (4/100 / 0/100) | 15.9 **miss** (12.8 / 14.6) | 5 **miss** (0 / 4) | 1 met (1 / 0) | 0% **miss** (42% / 42%) | 18 met (10 / 15) |
| sprawling | first-timer | 134 **miss** (11 / 11) | 46% **miss** (64% / 64%) | 36% **miss** (5% / 7%) | 195 **miss** (94 / 103) | 4/20 met (14/100 / 18/100) | 25.2 **miss** (11.4 / 20.6) | 20/20 met (63/100 / 71/100) | 2 met (2 / 2) | 0% met (16% / 22%) | 19 met (8 / 14) |
| exposed | skilled | 130 **miss** (1 / 79) | 58% **miss** (75% / 58%) | 24% **miss** (0% / 6%) | 156 **miss** (56 / 111) | 0/20 met (0/100 / 0/100) | 17.2 **miss** (7.1 / 11.3) | 18 **miss** (4 / 3) | 0 met (0 / 0) | 18% **miss** (19% / 43%) | 21 met (7 / 11) |
| exposed | first-timer | 178 **miss** (11 / 11) | 52% **miss** (70% / 54%) | 27% **miss** (7% / 10%) | 181 **miss** (90 / 123) | 2/20 met (6/100 / 10/100) | 26.4 **miss** (10.4 / 15.5) | 14/20 met (82/100 / 80/100) | 2 met (2 / 2) | 13% met (13% / 24%) | 22 met (8 / 9) |
| six-follower-1 | skilled | 173 **miss** (33 / 41) | 45% **miss** (59% / 62%) | 38% **miss** (6% / 5%) | 136 **miss** (110 / 105) | 0/20 met (0/100 / 0/100) | 10.5 **miss** (15.8 / 14.8) | 13 **miss** (3 / 7) | 0 met (0 / 0) | 22% **miss** (37% / 35%) | 9 met (12 / 10) |
| six-follower-1 | first-timer | 217 **miss** (11 / 11) | 39% **miss** (53% / 54%) | 42% **miss** (10% / 9%) | 216 **miss** (123 / 114) | 3/20 met (23/100 / 16/100) | 17.9 **miss** (18.5 / 19.5) | 17/20 met (57/100 / 65/100) | 1 **miss** (2 / 2) | 10% met (25% / 22%) | 12 met (11 / 10) |
| six-optimiser-30 | skilled | 128 **miss** (84 / 68) | 53% **miss** (67% / 69%) | 45% **miss** (2% / 4%) | 183 **miss** (67 / 80) | 0/20 met (0/100 / 0/100) | 17.4 met (14.4 / 13.0) | 17 **miss** (3 / 5) | 0 met (0 / 0) | 9% **miss** (26% / 25%) | 18 met (13 / 12) |
| six-optimiser-30 | first-timer | 173 **miss** (11 / 11) | 50% **miss** (57% / 54%) | 38% **miss** (4% / 7%) | 205 **miss** (83 / 92) | 5/20 **miss** (24/100 / 7/100) | 34.0 met (15.0 / 13.2) | 16/20 met (66/100 / 59/100) | 1 **miss** (2 / 2) | 9% met (22% / 30%) | 18 met (9 / 8) |
| six-careful-60 | skilled | 79 met (9 / 9) | 57% **miss** (61% / 61%) | 38% **miss** (9% / 9%) | 142 **miss** (102 / 102) | 0/20 met (0/100 / 0/100) | 13.6 **miss** (17.2 / 17.2) | 10 **miss** (3 / 3) | 0 met (0 / 0) | 0% **miss** (33% / 33%) | 18 met (16 / 16) |
| six-careful-60 | first-timer | 124 **miss** (11 / 11) | 50% **miss** (53% / 53%) | 38% **miss** (7% / 7%) | 213 **miss** (101 / 101) | 7/20 **miss** (5/100 / 5/100) | 25.2 met (17.0 / 17.0) | 20/20 met (59/100 / 59/100) | 2 met (2 / 2) | 0% met (31% / 31%) | 17 met (13 / 13) |

The core's other columns, the same rows (medians; shares are means): shots; the headline's strikes (today's, by cells walked: rule 8's big one is not built);
the men-and-nights cost (men lost + 4 a lost first night, mean); the walk and the shots in the dark (unlit by a relay's lamps: the lit path and dark lane of step 2 are not built).

| park | player | shots | strikes | cost | dark walk | dark shots |
|---|---|---|---|---|---|---|
| compact | skilled | 36 | 4 | 0.65 | 38% | 88% |
| compact | first-timer | 68 | 6 | 1.45 | 42% | 92% |
| sprawling | skilled | 48 | 4 | 0.65 | 62% | 66% |
| sprawling | first-timer | 88 | 7 | 3.45 | 58% | 72% |
| exposed | skilled | 54 | 5 | 0.50 | 53% | 95% |
| exposed | first-timer | 102 | 7 | 2.35 | 59% | 91% |
| six-follower-1 | skilled | 24 | 2 | 0.00 | 67% | 97% |
| six-follower-1 | first-timer | 53 | 4 | 1.60 | 72% | 94% |
| six-optimiser-30 | skilled | 42 | 5 | 0.45 | 30% | 80% |
| six-optimiser-30 | first-timer | 83 | 11 | 2.20 | 39% | 81% |
| six-careful-60 | skilled | 42 | 3 | 0.20 | 46% | 97% |
| six-careful-60 | first-timer | 74 | 7 | 3.20 | 63% | 93% |

**The order and the gap** (five parks a builder: careful-63, careful-60, careful-64, careful-61, careful-62; follower-4, follower-5, follower-2, follower-1, follower-3; optimiser-30, optimiser-33, optimiser-34, optimiser-31, optimiser-32; cost = men lost + 4 a lost first night, mean):

- skilled: careful 0.52, follower 0.60, optimiser 0.58: the order met
- first-timer: careful 3.12, follower 2.45, optimiser 2.31: the order **miss**; the gap 0.81 met (2.0 or less)
- the sim: 05's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.58, optimiser-30 0.14, careful-60 0.17; first-timer follower-1 3.41, optimiser-30 3.01, careful-60 1.95; today's parks: (six-round parks, men lost + 4 a lost night, mean): skilled follower-1 0.03, optimiser-30 0.07, careful-60 0.17; first-timer follower-1 2.73, optimiser-30 2.11, careful-60 1.95

**Two nights** (skilled, share in the dark, walk and shots; each pair differs by 10 points in one): compact walk 38%, shots 88%; sprawling walk 62%, shots 66%; exposed walk 53%, shots 95%. compact/sprawling met, compact/exposed met, sprawling/exposed met.
The sim: 05's parks: (skilled, in the dark): compact walk 53%, fights 48%; sprawling walk 41%, fights 29%; exposed walk 28%, fights 18%; today's parks: (skilled, in the dark): compact walk 50%, fights 36%; sprawling walk 39%, fights 5%; exposed walk 42%, fights 1%

**The simulation on today's parks** misses 17 targets it met on 05's: compact skilled: no stretch over 90 s with nothing at stake; compact skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; compact skilled: skilled passes 25-80% of the packs it meets; compact first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); compact first-timer: no stretch over 90 s with nothing at stake; exposed skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: no stretch over 90 s with nothing at stake; exposed first-timer: a choice in 70% of minutes (skilled), 60% (first-timer); exposed first-timer: nothing at stake in 10% of minutes or fewer; exposed first-timer: no stretch over 90 s with nothing at stake; six-follower-1 skilled: minutes: reference skilled 7-15, first 9-25; six-round skilled 15-25, first 18-35; six-follower-1 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled ends with 4 rounds or fewer; first-timer runs dry in half the nights; six-optimiser-30 skilled: skilled passes 25-80% of the packs it meets; six-optimiser-30 first-timer: no stretch over 90 s with nothing at stake; order: six-careful-60 skilled costs 0.17 against 0.03 and 0.07; two nights: sprawling and exposed play alike in the dark. It now meets 6 it missed: compact skilled: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); sprawling skilled: a choice in 70% of minutes (skilled), 60% (first-timer); exposed skilled: skilled passes 25-80% of the packs it meets; six-follower-1 first-timer: nothing at stake in 10% of minutes or fewer; six-follower-1 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)); six-optimiser-30 first-timer: nights lost: skilled 5, first-timer 20 of 100 or fewer (R129 (3)).


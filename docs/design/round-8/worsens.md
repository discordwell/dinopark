# The island worsens, on today's night: measured

lane/pack, 2026-12-20. 09 section 14 step 1 (R188 (1)): "today's fights measured by third; then each job done wakes the
held-back pairs nearest the jobs left". The check: on the six places and the map's night, both scripted players fight
half a fight a night more in the last third than today's base, and the night's length moves by under 20%.

Every number below is from scripted nights (R186: none from a night an agent played in real time), by
`tools/night-thirds.ts` (one row a night) and `tools/night-thirds-table.ts` (the tables).

## What is counted

- **The nights.** Both scripted players (`skilled`, `firstTimer`) on the six places (the test parks compact, sprawling and
  exposed; the test islands thin, rich and fenced, cut as the test door cuts them), night seeds 1 to 10, on today's night
  and on the map's night (`withWay(.., 'map')`), the fight as the plain address has it. 240 nights a table; every one ran
  to its end. On the islands the seed moves little: thin's ten seeds are three nights.
- **A fight**: a pack (or a hunter alone) turning hostile to the player, or hit by his round while still asleep to him,
  after none of it had been either for `NIGHT_THIRDS.fightGapSeconds` (20 s). The thirds are of the night's own length,
  first tick to last, as the round-7 sim's table E reads them.
- **The longest quiet stretch**: the longest run of seconds outside a station with no animal minding the player. Minding:
  hostile, risen by its own sight, crouched, leaping, charging or swinging, a turned pair walking with him, or the big one
  striking. A pack only searching where a horn called it does not know where he is and is not counted.
- Men lost, nights lost, rounds fired and hurts are counts a night.

## The base (today's game: `JOB.wakes` 0)

Run at 2c204e80, 240 nights. Means a night; the quiet stretch in seconds (mean; median).

| night | player | nights | fights: first / middle / last third | longest quiet (s) | minutes | men lost | nights lost | rounds fired |
|---|---|---|---|---|---|---|---|---|
| today's | first-timer | 60 | 2.50 / 1.72 / 1.52 | 207; 193 | 16.8 | 1.15 | 0.07 | 14.5 |
| today's | skilled | 60 | 1.47 / 1.37 / 1.30 | 303; 272 | 13.7 | 0.00 | 0.00 | 8.1 |
| the map's | first-timer | 60 | 3.40 / 2.27 / 2.10 | 327; 286 | 26.6 | 2.70 | 0.37 | 16.5 |
| the map's | skilled | 60 | 2.55 / 2.42 / 1.78 | 447; 417 | 26.8 | 0.30 | 0.00 | 11.9 |

By place (ten nights a row):

| night | player | place | fights first / middle / last | longest quiet s (mean; median) | minutes | men | nights lost | fired |
|---|---|---|---|---|---|---|---|---|
| map | firstTimer | compact | 4.30 / 4.10 / 2.40 | 238; 252 | 29.7 | 3.20 | 0.80 | 20.2 |
| map | firstTimer | exposed | 2.90 / 3.00 / 2.10 | 240; 235 | 23.5 | 3.20 | 0.50 | 18.0 |
| map | firstTimer | fenced | 4.90 / 1.00 / 1.50 | 351; 337 | 25.5 | 2.00 | 0.10 | 15.2 |
| map | firstTimer | rich | 4.10 / 1.60 / 2.60 | 384; 260 | 28.1 | 3.60 | 0.40 | 19.6 |
| map | firstTimer | sprawling | 2.20 / 2.90 / 2.10 | 289; 299 | 27.3 | 2.40 | 0.30 | 16.0 |
| map | firstTimer | thin | 2.00 / 1.00 / 1.90 | 460; 453 | 25.7 | 1.80 | 0.10 | 10.1 |
| map | skilled | compact | 2.10 / 3.20 / 2.40 | 400; 398 | 27.8 | 0.40 | 0.00 | 12.2 |
| map | skilled | exposed | 2.30 / 3.00 / 2.20 | 364; 325 | 29.0 | 0.50 | 0.00 | 12.8 |
| map | skilled | fenced | 3.90 / 1.50 / 1.00 | 563; 576 | 25.8 | 0.00 | 0.00 | 11.6 |
| map | skilled | rich | 3.40 / 2.30 / 1.90 | 399; 377 | 24.3 | 0.40 | 0.00 | 14.2 |
| map | skilled | sprawling | 2.30 / 2.50 / 3.20 | 373; 352 | 31.1 | 0.50 | 0.00 | 13.1 |
| map | skilled | thin | 1.30 / 2.00 / 0.00 | 584; 555 | 22.9 | 0.00 | 0.00 | 7.4 |
| today | firstTimer | compact | 2.20 / 2.30 / 1.10 | 181; 177 | 15.2 | 1.60 | 0.10 | 16.7 |
| today | firstTimer | exposed | 2.20 / 2.00 / 2.00 | 170; 141 | 15.3 | 1.50 | 0.10 | 15.5 |
| today | firstTimer | fenced | 3.90 / 1.90 / 1.10 | 179; 193 | 15.4 | 0.40 | 0.00 | 13.2 |
| today | firstTimer | rich | 3.50 / 1.50 / 1.20 | 195; 200 | 20.3 | 1.80 | 0.10 | 17.3 |
| today | firstTimer | sprawling | 3.00 / 2.50 / 1.70 | 204; 209 | 19.5 | 1.30 | 0.10 | 16.7 |
| today | firstTimer | thin | 0.20 / 0.10 / 2.00 | 313; 341 | 14.9 | 0.30 | 0.00 | 7.6 |
| today | skilled | compact | 1.10 / 0.70 / 1.20 | 419; 417 | 14.9 | 0.00 | 0.00 | 6.9 |
| today | skilled | exposed | 0.70 / 1.40 / 1.30 | 326; 306 | 12.9 | 0.00 | 0.00 | 6.7 |
| today | skilled | fenced | 1.50 / 1.80 / 2.00 | 376; 283 | 13.4 | 0.00 | 0.00 | 10.4 |
| today | skilled | rich | 3.90 / 1.10 / 0.50 | 230; 227 | 15.0 | 0.00 | 0.00 | 8.5 |
| today | skilled | sprawling | 1.50 / 1.90 / 1.40 | 235; 209 | 13.8 | 0.00 | 0.00 | 9.5 |
| today | skilled | thin | 0.10 / 1.30 / 1.40 | 231; 234 | 11.8 | 0.00 | 0.00 | 6.7 |

What it says. The cold player's complaint holds for the first-timer on both nights: his fights fall third by third (2.50,
1.72, 1.52 today; 3.40, 2.27, 2.10 on the map's night). The skilled player's are flat today, and on the islands nearly all
of his last third is the siren's pairs at the way home (fenced and thin: every last-third fight came after the last job).
The longest quiet stretch is three to seven and a half minutes; the skilled player on thin and fenced walks nine to ten
minutes of the map's night with nothing minding him. The map's night already loses the first-timer 2.7 men, past the
owner's one or two (Addendum 14).

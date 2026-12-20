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

## The base (today's game: `JOB.wakes` 0 on both nights)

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

## The rule as built

`JOB.wakes` (`src/core/data/breach.ts`), one number per night: `{ today: 0, map: 1 }`. `jobWakes` in
`src/core/breach/animals/step.ts` does it, called from the act where a job's pull is handled (`src/core/acts/breach.ts`).
Undo: `{ today: 0, map: 0 }`; then no job wakes any pair and every night plays as before (the bases here ran so; no
level hash reads it, so `tools/level-pins.test.ts` is unchanged).

Each job done but the last the night needs wakes up to that many sleeping pairs: every member feeding, ignoring the
player, not turned by the second fight. Of those, the ones not already within `JOB.earshotMetres` (48 m) of a job left
and not within `JOB.wakeSparesOutMetres` (96 m) of the way out, nearest a job left first. Each takes as its feeding place
the point `JOB.wokenFeedMetres` (20 m) short of the lever of the job left nearest it, on the side it comes from, and walks
there feeding (`Actor.feedsAt`). The job left nearest the player is no pair's goal: it is the one he is likely making for,
so what worsens lies ahead of him, later in the night.

What stands, unchanged: a woken pair is asleep to the player as any feeding pair is (the truce; it turns by its own sight
or a loud act); it attacks only by the rules of today's fight or the second fight, so R182's growl before every bite and
R184's numbers hold; it adds no animal (Addendum 15), it is one of the night's own. A pair that has turned (following,
sent home, gone for good) is never woken, and one that turns after it was woken drops its new place (`plain` in
`pack.ts`), so a pair sent home goes to its own home and stays there. Under lane/room's `&room=1`, the pair a held pen
holds is never woken (09 rule 3: it keeps its round; `holderOf` in `src/core/breach/roomPlace.ts`).

**A job done under the map's night** is the same event: a ringed job pulled (a sensor dealt with), `jobPulled`. 08
section 4's way out waits on those sensors and nothing else (`MAP_LIE.leftOver` 0: all of them), and they are the only
things that night asks to be done at a place; the wrecks, the radio and the locked gate are found, not done. Its way out,
for the spared pairs, is the town's gate (`wayOut` in `src/core/breach/power.ts`). With every sensor needed, the last
one wakes nobody.

## How it came to this (scripted nights, each a reason the rule is what it is)

1. **Searching guards stall the scripted players.** First built, a woken pair searched round the job left (mode
   `search`, as a horn calls). Every scripted profile leaves on a horn's search (R87, `breachBot.ts` `searchedNear`) and
   waits it out: compact seed 1, skilled, went from 19 to 33 minutes with 900 s searches. A woken pair now feeds there,
   asleep, as the night's other pairs do; nothing in the bot reads it differently.
2. **To the job nearest the pair, every job left** (240 nights, `JOB.wakes` 1): the middle third filled (first-timer
   1.72 to 2.32, skilled 1.37 to 2.12) and the last emptied (1.52 to 1.40, 1.30 to 1.08); thin's night grew half again
   (the rifle spent on pairs met early, then walks to racks). The pairs went to the next job, and the ones moved were the
   pairs the siren wakes at the way home (05 rule 11): on the islands those stood 18 to 62 m from the shelter's step,
   and they are the skilled player's whole last third there.
3. Hence the two exclusions above: the job left nearest the player is no goal, and the pairs by the way out stay.
   Waking only from the night's middle on, or sending every pair to the job left farthest from the player, did worse
   on the same nights (18 a player, seeds 1 to 3).

## After

### Today's night: the check is not met, and it stays off

With `JOB.wakes.today` 2 (b61efb9e: the rule as above), the same 240 nights against the base:

| night | player | last third: base -> 2 | minutes | men lost | rounds fired | nights lost |
|---|---|---|---|---|---|---|
| today's | first-timer | 1.52 -> 1.92 (+0.40) | 16.8 -> 16.6 (-1%) | 1.15 -> 1.52 | 14.5 -> 15.4 | 0.07 -> 0.08 |
| today's | skilled | 1.30 -> 1.73 (+0.43) | 13.7 -> 14.4 (+5%) | 0.00 -> 0.07 | 8.1 -> 10.6 | 0.00 -> 0.00 |

Fights by third, first / middle / last: first-timer 2.35 / 2.02 / 1.92, skilled 1.67 / 2.20 / 1.73. The last third gains
four tenths of a fight, not the half the check asks, and the middle gains as much. On the same 36 nights (seeds 1 to 3)
where 2 gave 1.94 and 1.67 in the last third, 3 gave 1.78 and 1.39, and waking more as the jobs done mount (1 at the
first, 2 at the second, up to 3) gave 2.00 and 1.61; feeding 10 m from the lever in place of 20 gave 2.06 and 1.67.
One skilled night of the 240 did not end (sprawling seed 9: dry, a woken pair feeding by its way rising and settling as
it backed off and stepped on, from minute 24 to the hour's cap; asked of gameplay, `breachBot.ts` R59's back-off).
So `JOB.wakes.today` is 0: today's night plays as it did.

By place at 2 (ten nights a row):

| night | player | place | nights | fights first / middle / last | longest quiet s (mean; median) | minutes | men | nights lost | fired | hurts | woke | ended |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| today | firstTimer | compact | 10 | 2.10 / 2.60 / 2.00 | 176; 177 | 15.4 | 2.00 | 0.30 | 18.1 | 3.10 | 4.80 | 10 |
| today | firstTimer | exposed | 10 | 2.00 / 2.20 / 1.80 | 147; 141 | 14.2 | 1.60 | 0.00 | 15.7 | 2.10 | 4.00 | 10 |
| today | firstTimer | fenced | 10 | 3.90 / 2.00 / 1.60 | 192; 199 | 15.6 | 0.90 | 0.00 | 16.1 | 1.20 | 2.50 | 10 |
| today | firstTimer | rich | 10 | 3.00 / 2.10 / 1.30 | 176; 172 | 20.3 | 1.70 | 0.00 | 17.8 | 2.50 | 3.80 | 10 |
| today | firstTimer | sprawling | 10 | 3.00 / 2.90 / 2.80 | 176; 179 | 19.4 | 2.60 | 0.20 | 16.4 | 3.20 | 6.50 | 10 |
| today | firstTimer | thin | 10 | 0.10 / 0.30 / 2.00 | 279; 267 | 14.7 | 0.30 | 0.00 | 8.6 | 1.20 | 1.30 | 10 |
| today | skilled | compact | 10 | 1.10 / 1.40 / 2.00 | 420; 421 | 14.9 | 0.00 | 0.00 | 9.6 | 0.00 | 4.80 | 10 |
| today | skilled | exposed | 10 | 0.80 / 1.60 / 1.90 | 342; 321 | 13.0 | 0.00 | 0.00 | 8.5 | 0.00 | 4.00 | 10 |
| today | skilled | fenced | 10 | 1.60 / 1.80 / 2.50 | 376; 283 | 13.5 | 0.00 | 0.00 | 11.4 | 0.00 | 0.90 | 10 |
| today | skilled | rich | 10 | 4.00 / 3.10 / 0.40 | 186; 180 | 13.8 | 0.00 | 0.00 | 12.3 | 0.00 | 3.20 | 10 |
| today | skilled | sprawling | 10 | 2.40 / 4.00 / 2.20 | 244; 265 | 19.2 | 0.40 | 0.00 | 15.0 | 0.40 | 6.80 | 9 |
| today | skilled | thin | 10 | 0.10 / 1.30 / 1.40 | 231; 234 | 11.8 | 0.00 | 0.00 | 6.7 | 0.00 | 0.00 | 10 |

### The map's night: the check is met, at 1

Main moved under the map's night while this was measured (a05b14fb's map key and the scripted map reader), so its base
and its change were both run again at a0775102, the same 120 nights each:

| night | player | fights first / middle / last: base -> 1 | last third | minutes | men lost | rounds fired | nights lost |
|---|---|---|---|---|---|---|---|
| the map's | first-timer | 3.62 / 2.45 / 1.88 -> 3.82 / 2.75 / 2.73 | +0.85 | 28.1 -> 28.4 (+1%) | 2.87 -> 3.50 | 16.3 -> 17.2 | 0.53 -> 0.65 |
| the map's | skilled | 2.65 / 2.42 / 1.73 -> 3.15 / 2.83 / 3.00 | +1.27 | 29.1 -> 29.7 (+2%) | 0.33 -> 0.80 | 12.3 -> 13.5 | 0.02 -> 0.10 |

The longest quiet stretch: first-timer 398 to 323 s (mean), skilled 459 to 435 s. On the code before main moved the same
120 nights gave +0.98 and +1.02 at 1 and +1.65 and +1.53 at 2, with the skilled player's men at 0.57 and 0.88 and his
lost nights at 0.00 and 0.12. 1 is the least that wakes anything, and it is what is on.

The owner's targets (Addendum 14). The skilled player's men stay within none or one (0.80). The first-timer's were past
one or two on the map's night before this change (2.87) and are 3.50 with it: it adds 0.63 men and 0.12 lost nights a
night. That is the cost, and the first thing to look at if a cold player on the map's night says it was too much. Rounds
fired rise by about one a night; the night was already short of rounds and is a little more so (Addendum 13). None of
these numbers is measured on a pistol beyond the map's night's own seven rounds (08 section 3.3).

The base at a0775102 by place:

| night | player | place | nights | fights first / middle / last | longest quiet s (mean; median) | minutes | men | nights lost | fired | hurts | woke | ended |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| map | firstTimer | compact | 10 | 3.50 / 4.80 / 2.50 | 348; 329 | 30.9 | 3.00 | 0.90 | 18.9 | 5.20 | 0.00 | 10 |
| map | firstTimer | exposed | 10 | 4.40 / 2.30 / 2.10 | 276; 263 | 27.0 | 3.40 | 0.80 | 20.0 | 4.90 | 0.00 | 10 |
| map | firstTimer | fenced | 10 | 5.30 / 1.40 / 1.40 | 431; 428 | 28.8 | 2.30 | 0.10 | 16.0 | 3.30 | 0.00 | 10 |
| map | firstTimer | rich | 10 | 3.50 / 1.70 / 2.30 | 461; 362 | 27.9 | 2.60 | 0.50 | 18.4 | 4.50 | 0.00 | 10 |
| map | firstTimer | sprawling | 10 | 2.80 / 3.10 / 2.00 | 332; 332 | 27.5 | 3.10 | 0.60 | 15.2 | 4.60 | 0.00 | 10 |
| map | firstTimer | thin | 10 | 2.20 / 1.40 / 1.00 | 542; 545 | 26.6 | 2.80 | 0.30 | 9.3 | 3.90 | 0.00 | 10 |
| map | skilled | compact | 10 | 2.40 / 3.00 / 2.20 | 439; 457 | 30.7 | 0.40 | 0.00 | 12.2 | 0.70 | 0.00 | 10 |
| map | skilled | exposed | 10 | 3.00 / 3.00 / 3.00 | 388; 404 | 33.1 | 1.00 | 0.10 | 15.2 | 1.20 | 0.00 | 10 |
| map | skilled | fenced | 10 | 3.40 / 1.30 / 1.00 | 525; 518 | 27.6 | 0.00 | 0.00 | 10.5 | 0.00 | 0.00 | 10 |
| map | skilled | rich | 10 | 3.10 / 2.80 / 2.00 | 361; 352 | 23.7 | 0.00 | 0.00 | 14.5 | 0.60 | 0.00 | 10 |
| map | skilled | sprawling | 10 | 2.70 / 2.60 / 2.20 | 429; 399 | 34.3 | 0.60 | 0.00 | 13.3 | 0.80 | 0.00 | 10 |
| map | skilled | thin | 10 | 1.30 / 1.80 / 0.00 | 610; 496 | 24.8 | 0.00 | 0.00 | 8.0 | 0.00 | 0.00 | 10 |

At 1:

| night | player | place | nights | fights first / middle / last | longest quiet s (mean; median) | minutes | men | nights lost | fired | hurts | woke | ended |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| map | firstTimer | compact | 10 | 3.90 / 4.70 / 2.80 | 302; 275 | 31.9 | 3.40 | 0.90 | 19.0 | 5.30 | 4.40 | 10 |
| map | firstTimer | exposed | 10 | 4.20 / 3.10 / 3.60 | 245; 244 | 27.3 | 4.60 | 1.00 | 19.8 | 6.40 | 4.00 | 10 |
| map | firstTimer | fenced | 10 | 5.60 / 1.20 / 2.30 | 341; 319 | 27.9 | 2.00 | 0.20 | 18.3 | 3.50 | 2.90 | 10 |
| map | firstTimer | rich | 10 | 4.10 / 1.80 / 2.60 | 303; 263 | 26.2 | 3.60 | 0.60 | 20.3 | 4.80 | 4.80 | 10 |
| map | firstTimer | sprawling | 10 | 2.90 / 3.60 / 3.50 | 289; 274 | 27.9 | 4.60 | 0.80 | 14.9 | 6.40 | 5.50 | 10 |
| map | firstTimer | thin | 10 | 2.20 / 2.10 / 1.60 | 456; 423 | 29.4 | 2.80 | 0.40 | 10.7 | 4.70 | 3.00 | 10 |
| map | skilled | compact | 10 | 2.90 / 4.00 / 5.80 | 385; 391 | 32.2 | 1.00 | 0.10 | 13.0 | 1.40 | 4.40 | 10 |
| map | skilled | exposed | 10 | 2.80 / 3.20 / 4.60 | 343; 340 | 31.4 | 1.50 | 0.20 | 15.1 | 1.90 | 4.00 | 10 |
| map | skilled | fenced | 10 | 3.60 / 2.20 / 1.50 | 525; 493 | 29.5 | 0.00 | 0.00 | 13.5 | 0.00 | 1.80 | 10 |
| map | skilled | rich | 10 | 4.10 / 3.30 / 2.40 | 316; 320 | 23.6 | 0.20 | 0.00 | 16.1 | 1.00 | 2.90 | 10 |
| map | skilled | sprawling | 10 | 3.10 / 2.70 / 3.60 | 469; 407 | 36.0 | 2.10 | 0.30 | 14.8 | 2.50 | 5.50 | 10 |
| map | skilled | thin | 10 | 2.40 / 1.60 / 0.10 | 575; 556 | 25.6 | 0.00 | 0.00 | 8.4 | 0.40 | 1.00 | 10 |

### The map's night on main 5d24a513, and the racks (Addendum 33 item 5)

Main moved again (gameplay's unseen animal and growl, R182 and R190, and the actors' and sound lanes' heads). The map's
night, base (`JOB.wakes.map` 0) and at 1, run again at 3797d054, 120 nights each:
`node tools/night-thirds-table.ts <at 1> --vs <base>`.

| night | player | fights first / middle / last: base -> 1 | last third | minutes | men lost | rounds fired | nights lost |
|---|---|---|---|---|---|---|---|
| the map's | first-timer | 3.38 / 2.43 / 1.90 -> 3.68 / 3.00 / 2.58 | +0.68 | 26.0 -> 26.6 (+2%) | 2.73 -> 3.62 | 16.0 -> 17.5 | 0.33 -> 0.57 |
| the map's | skilled | 2.80 / 2.15 / 1.43 -> 3.40 / 3.08 / 2.40 | +0.97 | 26.8 -> 28.1 (+5%) | 0.10 -> 0.17 | 12.3 -> 15.0 | 0.00 -> 0.00 |

The check still holds (both over half a fight, length under 20%). The longest quiet stretch: first-timer 332 to 318 s,
skilled 514 to 486 s. One base night did not end (compact, seed 6, skilled: every job pulled by 1534 s, then no way out
to the hour's cap; asked of gameplay); with the worsening on, all 120 ended.

**Does the worsening add last-third fights the racks do not feed?** For the first-timer, partly. A fight "begun dry" is
one that starts with no round in either gun (the holstered one counted). His last third's dry fights go from 0.73 to 1.03
a night: of the 0.68 fights the worsening adds there, about 0.30 meet him with nothing to fire. He is dry 7.5 minutes a
night in the base (3.1 of them in the last third) and 8.3 (3.3) with it. The skilled player is never dry (0.1 minutes)
and meets no fight dry either way. So the racks feed the skilled player's added fights and not the first-timer's; the
cost shows as his men (2.73 to 3.62) and lost nights (0.33 to 0.57). The racks themselves are gameplay's (R172,
`BAND_05`); nothing here changes them. The scripted first-timer goes to a rack when dry, which a person did not (R184),
so a person is dry longer than this.

## What this does not measure

Scripted nights only. Whether a person finds the last third worse, or only longer, is a cold player's to say: a pair
feeding by a job left is seen at 18 m in the dark and 36 m under a lamp, and the job's red lamps count it (05 rule 6),
so the worsening is shown before it bites; nothing here shows that a person reads it so.

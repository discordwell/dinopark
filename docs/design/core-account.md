# The new core's account (round one of the core lane)

What docs/design/04-builder-core.md's rules became as a pure model, how its section 9 targets were
measured, what they came to, and what failed. Branch lane/core; the model is `src/core/frontback/`,
its numbers `src/core/data/frontBack.ts` (each marked [04], [draft E], [guess] or tuned).

## The model

A park (`FbPark`, park.ts) is a value: terrain, pens (species, corner, turn, fence, name),
buildings (kind, corner, turn, armoury), a cell map (free, path, lane, underpass, pen, building),
the path and the lane as parent-pointer trees rooted at the visitor center's door and the lab's,
cash, day, round, deadline, the bridge. `act(park, action)` (actions.ts) returns the next park and
what the click laid and cost, or a refusal value; `preview` (hand.ts) is the hand: the same call on
a copy, with the stars, the change in guests, the red and gold lines. `readPark` (rules.ts) gives
each pen its Seen, Kept, Unspoilt, scenes, guests and the one thing it lacks, and the Act's
breaches. `sirensOf` and `runDay` (day.ts) are a day: each breakout stops for an answer (stun or
lethal, from a team), then takings, upkeep, the demand and the bridge. `view.ts` is what the
screens read; `cut.ts` the park as plain data; `night.ts` the park written as the old core's
ParkState and cut by the test door's `cutAt`.

How the state becomes the generator's park: `parkStateOf` keeps pens (wire/electric/moat as tiers
1/2/3), puts a deck on every seen pen's front (R118 (3); round one used the old viewing platform,
whose stairs stood across a path running along the pen's side), walks the path and the lane as one
tour from the visitor center's door (the order means nothing; the night has no lane yet, so the
lane is walked like the path), writes a path or lane over water as dry ground (the old rules never
let the walk cross water; the night walled it), maps control room, shelter and stations to the old
one-cell buildings on the cell beside each door, and supplies a command center and strongpoint on
the free cell beside the walk nearest the gate when the park has none (any park before the
licence). `cutAt` then adds the stations the old regulation wants, values the park as the bell
would and starts the breach. `cutOf(park)` gives the same park as plain data for gameplay's
generator to read directly (round two). The old valuation calls most of these parks sold (it
scores the walk's order, which no longer means anything).

## How it was measured

`node tools/core-table.ts --seeds 1-200 --jobs 4` plays 200 map seeds with each scripted player
(about 20 s on the worker, 30 to 90 s here) and prints the table. `--goals 0.9` and `1.1` scale
every demand for the engineer's cliff. Stuck is measured apart from the player: a build phase where
the demand is unmet, the player made no click, and no click the cash can pay (a pen, a move, a sale
and its replacement) would add guests (`sensibleClick`). Seeds 201 to 400 were run once, at the end,
after the last change to the rules or numbers (cd4b92b1).

## The targets

Final, at 1428b31e. The last tuning was cd4b92b1, where seeds 201 to 400 were first run, once.
After it came two rules the builder asked for, not tuning: an even side's gates on its higher
middle (16731b72) and one siren on Series A's first day (1428b31e). Both seed sets were run again
on each, with nothing changed after.

Seeds 1 to 200:

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| first deadline: Seed / A / B / licence / headline / IPO | 99 / 95 / 65 / 73 / 62 / 76 | 99 / 98 / 100 / 97 / 97 / 97 | 99 / 98 / 83 / 77 / 56 / 46 | follower 60-80 from B on: yes; optimiser 85-95: no, 97-100 from B on |
| all rounds | 78% | 98% | 76% | |
| stuck at most 5% of build phases | 4.9% (106 of 2174) | 4.0% (54 of 1347) | 1.3% (29 of 2288) | yes |
| three-star pens, optimiser over follower by 15 points | 59% | 85% | 69% | yes (26 points) |
| cliff: missed rounds at goals x0.9 / x1 / x1.1 move by under 1 | 0.41 / 1.32 / 2.58 | 0.04 / 0.14 / 0.69 | 0.43 / 1.43 / 2.73 | optimiser yes; follower (-0.91 / +1.26) and careful (-1.00 / +1.30) no |

Held-out seeds 201 to 400:

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| first deadline: Seed / A / B / licence / headline / IPO | 99 / 93 / 64 / 76 / 64 / 81 | 100 / 99 / 100 / 94 / 92 / 94 | 100 / 99 / 83 / 71 / 55 / 46 | follower yes but the IPO (81); optimiser in band from the licence on |
| all rounds | 79% | 96% | 75% | |
| stuck | 4.1% (85 of 2082) | 3.0% (42 of 1391) | 0.5% (11 of 2321) | yes |
| three-star pens | 57% | 84% | 70% | yes (27 points) |
| cliff x0.9 / x1 / x1.1 | 0.34 / 1.24 / 2.65 | 0.03 / 0.23 / 0.81 | 0.53 / 1.48 / 2.74 | optimiser yes, the others no |

At cd4b92b1, the first and only tuned held-out run: follower 82%/83% of first deadlines on
1-200/201-400, optimiser 96%/97%, careful 78%/79%; stuck 5.4%/5.6% follower, 4.9%/4.0% optimiser,
2.0%/0.9% careful; three stars 58 vs 86 and 59 vs 85; cliff follower 0.27/1.10/2.27.

## What limits each number

- Seed and Series A are met by nearly every player because the first two rounds teach: Seed asks
  two pens, Series A a yard and two or three more, and a site that cannot hold them is a map the
  gate rule should not have chosen (the 1 to 2% that miss). Their demands could be raised to bite;
  I left them as the onboarding.
- The follower's later rounds are limited by land and by what the advisor names: once it has filled
  the parcel with what the advisor named first, nothing fits, and the sale-and-replace it is offered
  rarely pays. That is also where its stuck phases are (the headline and the IPO hold 75 of its 106):
  a missed round repeats its stuck phase through the bridge's days.
- The optimiser is limited by the parcel size in the headline and IPO rounds (the T. rex needs 5 by 5
  and its Act sections); in Series B it has slack, hence 99%.
- The careful player is limited by cash in the licence and the IPO: moats, spare stations and a
  second armoury.
- The cliff fails for the follower and the careful player because the round, not the player,
  fixes what a park can reach: the grant and the parcel are the same for everyone, so guests on
  Series B's first day sit in a narrow band (follower 880 to 1117 between the 10th and 90th
  percentile, demand 1040) and a 10% higher demand crosses most of it at once. Round one put this
  down to deterministic players; round two measured players that slip as people do and the cliff
  is the same (below). The bridge does not catch it: the follower's limit is land, and two more
  days add takings, not room. Tried and not enough in round one: a gentler bridge, three-day
  rounds, the bridge opening two (and four) columns early (kept at two: it moved stuck 7% to 5%).
- Breakouts are two or three a game (one of them Series A's first-day siren); stun is always the
  cheaper answer at these guesses, so no scripted player ever answers lethal. The bill ($5M to $8M
  a game) is small next to takings; the siren on Series A's first day costs the follower about two
  points of first deadlines in the licence and the headline.
- The optimiser is over its band (97-100% from Series B on): the goals sit more than one good move
  above what it reaches. Raising them would take the follower below 60 in Series B (x1.1 puts it
  at 25%); the band between the two players is narrower than 04's targets assume.

## Rules changed or added against 04

1. Pens stand on forest as well as open ground (the trees stay inside the fence). Without it the
   seed parcels held two pens on many maps.
2. The visitor center goes where its door reaches 70% of the seed parcel's dry ground and the lab's
   door (a ridge boxed the gate on seed 166).
3. A breach of the Act keeps a round from being met, but the gate still takes money (without
   takings a park in breach could never pay to leave it).
4. The Act's sections by round: s.4, s.7 and s.14 with the licence, s.9 and s.11 with the headline
   (the T. rex's round).
5. Every building joins the keeper lane, so the shelter and the stations have a way for staff.
6. A pen's back cell must be free from the first round, before lanes exist.
7. Kept is counted in lane steps from the lab's or a yard's door to the pen's back, within the
   species' reach.
8. Scenes are three species sharing one of six tags (Jurassic, Cretaceous, giants, small, hunters,
   grazers), spots within 3 cells; the tags are guesses.
9. The day stops at each breakout for an answer (R118 (2)): stun walks the steps at 1.5 times the
   price, lethal adds a quarter of the animal's price for its replacement.
10. A bridge opens two columns of the next parcel at once.
11. A name on the gate sign is up to eight characters (art/signs); a longer one is refused.
12. A pen's or a building's even side has its gates on the higher of its two middle cells, where
    art/back draws them (the builder's ask).
13. The advisor names only a need some click can meet now, and says 'save' when an animal fits but
    no spot is within the cash (found by playing: the follower idled a fifth of its phases).
14. The first day of Series A always sounds one siren, at the pen likeliest to break out, when no
    die did (the builder's ask, as the old r48).

## Constants still guesses

The ticket ($0.012M a guest a day), the bill ($1M and $0.15M a step, at most $6M), menace and
reach per species, fence risk and the moat's view, the scene tags, the yard's, station's, control
room's and shelter's prices and upkeep, the armoury's price, the bridge (2 days, $10M, 80% of the
next grant, 2 columns), the round table's grants, demands, days and parcels (tuned on seeds 1 to
200, not derived), stun's 1.5 and lethal's quarter.

## A first-timer's first two rounds (the follower, seed 1, at 1428b31e)

1. Seed opens: the founders want 100 guests a day by day 2; $25M, columns 0 to 13 open.
2. The advisor names the triceratops (the best crowd it can place); the hand shows it west of the gate facing south: $10.2M with its path, +68 guests.
3. Next the stegosaurus (fewest of, best crowd): facing west beside the first, $8.8M, +60: 128.
4. Day 1 ends: 128 of 100, met. Series A opens: the Animal Welfare Board wants 440 by day 3; $35M; the two pens' lanes lay themselves from the lab.
5. A pen lacks the bowl (its back is beyond the lab's reach): the advisor names a yard, $6M with its lane; both pens are Kept, +96: 224.
6. It names the diplodocus: facing west, $20.5M with path and lane, +196: 420.
7. Then the gallimimus, $10.0M, +48: 468.
8. Day 2: the siren on Series A's first day; the gallimimus, just placed and beyond any keeper's reach, is out; the lab's team walks 23 steps, stun, $5.9M.
9. Day 2 ends: 468 of 440, met.
10. Series B opens with the hunters and guests' sight.

## What was not reached

The screens' word tables (R118 (1) puts them with the screen), the night reading the lane and the
yards directly (gameplay's 07:50Z shape: `cutOf` has them), a test door reference park built by the
new players (the conversion is ready; the choice of seed and player is the builder's), and an
answer policy that ever picks lethal.

## Round two (2026-12-18)

### A new park's night ends

`node tools/core-nights.ts --seeds 1-60 --jobs 4` plays each player's park at the cut after round
two (`parkAtRound(seed, player, 2)`: when Series B opens, before its first click) and after round
six (the park at the end), the night `nightOf` builds on it, and that night played to its end by
the skilled and the first-timer night players. It counts nights ended, levels with the lead and at
least one errand, and nights where the walker presses to move for a minute and stays within 3 m.

Three bugs of the conversion, each found by playing and each with a regression test in
night.test.ts: a supplied strongpoint placed by distance alone opened onto a pocket at the map's
edge (optimiser seed 8: no relay, no ending); a path over water was walked by the night's grid and
walled by its geometry (optimiser and careful seed 2: the walker pressed into the river for the
hour); and the old viewing platform's stairs stood across a path that runs along the pen's side,
as 04's paths do (301 of 3368 walk steps blocked on seeds 1-5; look's first minute stopped at
them). After the fixes, at 434ea2fb: 718 of 720 nights end (360 of 360 at the cut after round
two), 720 of 720 have the lead and an errand, none pins the walker. The two that do not end are
gameplay's, on end-of-game parks: five packs piled on one relay, and a first-timer that never
leaves a station beside four packs.
At 1cf0b424 (the deck): 718 of 720 again, 720 of 720 with the lead and an errand, none pinned;
follower seed 60 now ends, and follower seed 7's end park does not for the first-timer, who holds
relay 4 at (7,2) beside a velociraptor pack the generator left at (5,3) and is taken there each
time: the same class as the first.

### The cliff, measured on players that err as people do (step 4 (a))

`--slips <share>` makes a seeded share of placing clicks slip: the part turned one of the other
three ways or set down one cell off, wherever the rules take it. A tenth is the guess for people
(FB_PLAYERS.peopleSlipShare). Rounds missed a game (no first deadline) at demands x0.9 / x1 / x1.1:

| seeds | slips | follower | optimiser | careful |
|---|---|---|---|---|
| 1-200 | 0 (round one) | 0.41 / 1.32 / 2.58 | 0.04 / 0.14 / 0.69 | 0.43 / 1.43 / 2.73 |
| 1-200 | 0.05 | - / 1.31 / 2.48 | - / 0.15 / 0.80 | - / 1.50 / 2.87 |
| 1-200 | 0.1 | 0.44 / 1.35 / 2.65 | 0.05 / 0.16 / 0.89 | 0.52 / 1.72 / 2.97 |
| 1-200 | 0.2 | - / 1.55 / 2.63 | - / 0.28 / 1.00 | - / 1.95 / 3.13 |
| 201-400 | 0 | 0.34 / 1.24 / 2.65 | 0.03 / 0.23 / 0.81 | 0.53 / 1.48 / 2.74 |
| 201-400 | 0.1 | 0.39 / 1.35 / 2.67 | 0.04 / 0.23 / 0.88 | 0.68 / 1.61 / 2.99 |

The cliff holds for players who err: ten percent more demand costs the follower 1.1 to 1.4 more
missed rounds and the careful player 1.2 to 1.4 at every share of slips. If 04's target is about
people, it is not met, and slips are not the reason. The optimiser's first deadlines at x1 with a
tenth of slips: 100 / 97 / 95 / 97 from Series B (held-out 100 / 94 / 91 / 95): still over 85-95.

### A near miss costs less than a miss (step 4 (b), proposed, not on main)

NEAR_MISS (share 0 on main: the rule is off): a round short of its demand by under `share` of it on
its deadline is met a day late for `feeM`, where any miss is otherwise a bridge. Measured at a tenth
and $3M (`FB_NEAR_MISS='{"share":0.1}'`); rounds that went to the bridge a game at x0.9 / x1 / x1.1:

| seeds | slips | follower | optimiser | careful |
|---|---|---|---|---|
| 1-200 | 0 | 0.20 / 0.56 / 1.39 | 0.04 / 0.07 / 0.15 | 0.17 / 0.54 / 1.35 |
| 1-200 | 0.1 | 0.21 / 0.63 / 1.58 | 0.04 / 0.06 / 0.17 | 0.17 / 0.63 / 1.66 |
| 201-400 | 0 | 0.11 / 0.53 / 1.47 | 0.01 / 0.10 / 0.17 | 0.13 / 0.58 / 1.44 |
| 201-400 | 0.1 | 0.15 / 0.62 / 1.41 | 0.01 / 0.06 / 0.21 | 0.20 / 0.65 / 1.64 |

Bridged rounds rise by 0.8 to 1.0 at x1.1: under one for the steady players, at one for the ones
that slip. First deadlines missed do not change (follower 1.42 / 2.81), and the follower's band at
x1 is 63 / 62 / 62 / 79 from Series B (held-out 64 / 67 / 58 / 78). Proposed to the coordinator
(asks/coordinator.md, 10:14Z) with the cliff counted as rounds bridged.

### Choices that are not choices yet (step 5, proposed, not on main)

- Lethal: DAY.lethalReplaceShare 0.25 to 0.075 makes lethal the cheaper answer in 17 / 30 / 18% of
  breakouts; deadlines move by at most four points.
- Selling in the late rounds: MOVE.sellShare 0.75 or 1.0 hardly moves the follower (2.2 to 2.5
  sales a game, stuck 5% to 7%); its lock is the advisor, which seldom names a sale.
- A station far round the river: s.7 also asking a team's walk of at most 40 steps to every path
  cell puts the optimiser at 95 / 95 / 95 from the licence (held-out 92 / 91 / 92), inside its band,
  with the follower at 73 / 60 / 74.

### For the night's generator and the switch

`cutOf(park)` (agreed with gameplay as what `nightSiteOfFb` reads): path, lane and bridges as cells,
each pen with seen, kept, hungry, stars and scenes, every building with its door and the one the
player sits in (`occupiedRoom`), the round's demand and the run's breakouts with their answers
(`FbPark.breakouts`). `nightOf(park, seed)` keeps its signature. A save carries `FB_RULES_STAMP`;
`sameRules` says whether it plays under this build's rules.


## Round three (2026-12-18)

### R127 in the core

`DAY.lethalReplaceShare` is 0.075 (R127 (2)). Lethal is the cheaper answer, and the scripted players'
cheapest-answer policy picks it, in 0.5 / 0.6 / 0.4 of 2.9 / 2.0 / 2.2 breakouts a game (follower /
optimiser / careful; 17 / 30 / 18 percent), seeds 1-200 (`node tools/core-table.ts --seeds 1-200 --jobs 3`
at 462453ed's rules). First deadlines moved by at most four points (follower IPO 76 to 80).

The near miss (R127 (1)) runs ONE DAY LATE: on the deadline a round short by under a tenth, the Act
met, does not decide; the park is `late`, the deadline moves a day and the bridge's two early columns
open for that day; at its end the round is met for $3M, or, short by more than a tenth then, goes to the
bridge as any miss. The report of the deadline day says `verdict: 'running', late: true`; the record of
the round `late: true`. Measured with `FB_NEAR_MISS='{"share":0.1}'` before it went in:

| seeds | first deadlines, follower Seed / A / B / licence / headline / IPO | 60 or more |
|---|---|---|
| 1-200 | 99 / 95 / 64 / 70 / 63 / 76 | yes |
| 201-400 | 99 / 93 / 64 / 74 / 63 / 77 | yes |

So it is in (`NEAR_MISS.share` 0.1). The cliff is counted from now on as rounds bridged a game at
demands x0.9 / x1 / x1.1 (`--goals`):

| seeds | follower | optimiser | careful |
|---|---|---|---|
| 1-200, near miss off | 0.41 / 1.28 / 2.55 | 0.05 / 0.14 / 0.69 | 0.42 / 1.42 / 2.75 |
| 1-200, near miss 0.1 | 0.20 / 0.65 / 1.46 (+0.81) | 0.04 / 0.06 / 0.19 (+0.13) | 0.16 / 0.53 / 1.30 (+0.77) |
| 201-400, near miss 0.1 | 0.14 / 0.45 / 1.39 (+0.94) | 0.01 / 0.10 / 0.18 (+0.08) | 0.12 / 0.48 / 1.39 (+0.91) |

Ten percent more demand costs under one more bridged round for every player on both sets: 04's cliff
target is met as counted from now on (by 0.06 to 0.09 on the held-out seeds for the two that are close).

### The Ice Age project and the cut (04 8)

`src/core/frontback/iceAge.ts`, the one table `ICE_AGE` in frontBack.ts. In the IPO round, once the
park has six pens, `park.project` opens; it asks for seven parts, each a 3 by 3 plot staked with
`{ type: 'stake', corner }` ($0.5M). The animals wait N parts, N = 3 plus one for each of 04's four:
`securityOf` gives 'stations' (every path cell within 20 steps over path and lane of a station's door),
'armouries' (two certified), 'moats' (every hunter behind a moat), 'kept' (every pen kept). The click
that would place the Nth part stakes it and sets `park.attack` (by 'part'); a part lifted into the hand
on the round's last day with the cut not yet come (`{ type: 'pickUp' }`) sets it by 'pickUp'; the
IPO's verdict sets it by 'bell'. While `attack.ending` is null every click is refused ('over') and no
day runs: the night is ahead, and `cutOf` / `nightOf` take the park as it stood at that click, the
staked plot included (`CutPark.plots`, `CutPark.attack`). Nothing counts down: `iceAge(park)` (view.ts)
gives the parts asked and staked, never N.

Measured, `node tools/core-table.ts --seeds 1-200 --jobs 3` at be7aabab (every pen broken in the night,
`--night all`, which is what today's night does: it opens 9 or 10 pens of 10 to 12):

| | follower | optimiser | careful |
|---|---|---|---|
| cut by the Nth part / a last-day pick-up / the bell | 69 / 17 / 15% | 81 / 1 / 19% | 25 / 56 / 20% |
| the cut's day in the IPO round: 1 / 2 / 3 / later (a bridge) | 58 / 11 / 32 / 0% | 77 / 4 / 17 / 3% | 22 / 4 / 69 / 7% |
| N: 3 / 4 / 5 / 6 / 7 (games) | 9 / 97 / 94 / 0 / 0 | 22 / 126 / 52 / 0 / 0 | 6 / 29 / 87 / 56 / 22 |
| N mean / parts staked at the cut, mean | 4.42 / 3.60 | 4.15 / 3.79 | 5.29 / 2.65 |
| pens standing at the cut, mean (range) | 11.7 (8-17) | 11.0 (1-15) | 12.3 (8-17) |

The two parks of under 8 pens are seeds 86 and 166, whose gates miss every round (the 1% of maps of round
one). The careful player's security makes the animals wait longest (N 5.3) and is the one cut most at a
last-day pick-up: its project is still unfinished on the last day, as the owner's "the dinosaurs will
wait" asks. The optimiser meets the IPO's demand on the round's first day and stakes at once, so its cut
is mostly on day 1. A cut at the bell is a player with nothing left to place on the last day.

### The morning after (04 8.5)

`morningAfter(park, report)` (morning.ts), `report = { ending, broken, fallen }` (`nightReportOf` in
night.ts reads it from today's night: the level's loose and headline animals' pens, and the ending card's
dead and culled, each at the station they waited in). The night takes no day: the morning is the same
day's build, so the bell is as far ahead as it was. Broken pens have no stars and draw nobody, and mend
at the end of a day they are seen and kept. The fallen are named at their building (`CutBuilding.fallen`).
Contain and escape give the same morning.

How the rounds' numbers end (seeds 1-200, follower / optimiser / careful, IPO first deadlines): before
the project (462453ed's rules, near miss on) 76 / 97 / 47; with the project and a night that breaks
nothing (942a37b6, `--night none`) 74 / 96 / 44; with every pen broken (942a37b6, `--night all`) 68 / 93
/ 39; and with the advisor's named sale too (be7aabab) 75 / 93 / 39. Rounds before the IPO do not change.
A cut on the IPO's last day leaves every pen broken at the bell: that round is then most often a near
miss or a bridge, met once the pens mend. Pens still broken at the end: 1.9 / 2.3 / 2.8 (bell cuts, which have no day after, and pens
nobody keeps). Three-star pens at the end fall to 47 / 66 / 55 (they count the broken), still 19 points
apart.

### A sale the advisor names (step 5)

`ADVISOR.namesSale`: when nothing on offer fits anywhere, the advisor's 'no-room' names the pen to sell
(`need.sell`, `advice.click` the sale, `advice.then` the pen it frees ground for): of every pen not
broken, the one whose freed ground takes the first animal of its ranking for the most guests gained with
the cash the sale leaves; never at a loss. Seeds 1-200 (`FB_PATCH='{"ADVISOR":{"namesSale":true}}'`),
off against on:

| | off | on |
|---|---|---|
| follower stuck phases | 5% | 2% (IPO 58 to 24 of about 700, headline 22 to 6) |
| follower first deadlines B / licence / headline / IPO | 64 / 70 / 63 / 68 | 65 / 71 / 74 / 75 |
| follower sales a game | 2.5 | 2.6 |

Stuck fell and no band was left (the follower stays in 60-80), so it is on. The optimiser and the careful
player do not follow the advisor and do not change.

### The night at the Ice Age's cut (step 4)

`node tools/core-nights.ts --seeds 1-60 --cuts 6 --jobs 3`: each player's park at the cut
(`playGame(seed, player).park`; the follower's as at 942a37b6, before the named sale), its night played
by the skilled and the first-timer night players, then the game on from the morning to the bell. The
licence and the headline are played by then: the control room, the stations, the armoury (where there
is a tyrannosaur) and the shelter are the player's own, and `cutOf` gives each with its cells and door
(test in iceAge.test.ts).

| player | night | ended | lead and an errand | pinned a minute | Act met | IPO first deadline / met, after the night |
|---|---|---|---|---|---|---|
| follower | skilled | 60/60 | 60/60 | 1 | 59 | 42 / 46 |
| follower | first-timer | 55/60 | 60/60 | 0 | 59 | 42 / 46 |
| optimiser | skilled | 60/60 | 60/60 | 0 | 60 | 57 / 58 |
| optimiser | first-timer | 56/60 | 60/60 | 0 | 60 | 57 / 58 |
| careful | skilled | 59/60 | 60/60 | 0 | 60 | 17 / 24 |
| careful | first-timer | 59/60 | 60/60 | 0 | 60 | 17 / 24 |

349 of 360 nights end; 04's "ends on every seed" is not met. The eleven that do not end walk for the
hour without pinning (longest stand under 20 s): ten first-timer nights and careful seed 59's skilled
night (the walker roams, never lights a relay, dies five times). They are gameplay's (asks/gameplay.md,
with the seeds). Follower 58's skilled night ends but stands pressing for 222 s.

### Final tables (round three's rules, be7aabab and after)

`node tools/core-table.ts --seeds 1-200 --jobs 3` and, once, `--seeds 201-400` (night 'all'):

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| 1-200 first deadline Seed / A / B / licence / headline / IPO | 99 / 95 / 65 / 71 / 74 / 75 | 99 / 98 / 100 / 97 / 97 / 93 | 99 / 98 / 83 / 74 / 55 / 39 | follower yes; optimiser over from B to the headline |
| 201-400 the same | 99 / 93 / 64 / 75 / 78 / 77 | 100 / 99 / 100 / 94 / 93 / 90 | 100 / 99 / 83 / 70 / 52 / 37 | follower yes; optimiser in band from the licence |
| stuck, 1-200 / 201-400 | 2% / 2% | 4% / 3% | 2% / 1% | yes |
| three-star pens at the end, 1-200 / 201-400 | 47 / 44 | 66 / 65 | 55 / 55 | yes (19 and 21 points; they count pens broken in the night) |
| cliff, rounds bridged at x0.9 / x1 / x1.1, 1-200 | 0.20 / 0.64 / 1.31 | 0.05 / 0.07 / 0.22 | 0.38 / 0.89 / 1.58 | yes (+0.67, +0.15, +0.69) |

### Rules added in round three

Numbered on from R124's fourteen; (15) and (16) are R127's.

15. A round short of its demand by under a tenth on its deadline, with the Act met, runs one day late
    with the bridge's two early columns, then is met for $3M, or goes to the bridge if it falls further.
16. Lethal: the lab breeds a replacement at 7.5% of the animal's price.
17. The Ice Age's parts are seven 3 by 3 plots at $0.5M, staked on any free open or forest ground of the
    open site (04 says the last parcel: held to it, the scripted players had filled those columns with
    pens and no part fitted on four seeds of five; `ICE_AGE.lastParcelOnly` puts it back).
18. A staked plot is solid: nothing stands on it and no way crosses it.
19. N is judged as the park stands at each click; 'a station within a short walk of every path' is every
    path cell within 20 steps over path and lane of a station's door; 'every hunter behind a moat' holds
    in a park with no hunter.
20. The IPO round is decided at its deadline (the bell), not on the day its demand is first met, so the
    bell is always ahead of the project.
21. The first part picked up on the IPO's last day is the cut whenever the cut has not come, not only when
    nothing is staked (04 is silent on a half-staked project); to pick up is to lift any part, a new one,
    a stake or a standing part to move.
22. The night takes no day; the morning is the same day's build. A cut at the bell has a morning that
    only records the night.
23. Contain and escape give the same morning.
24. A broken pen has no stars and draws nobody, and mends at the end of a day it is seen and kept; sold, it
    leaves the list; the scripted players never sell a pen for being broken.
25. The lost are named at the building they waited in, or at the room the player sat in.
26. The advisor names the project's next part when nothing presses: the need has no click, or it is only a
    view to mend with the round's demand met.
27. The advisor names the pen to sell when nothing on offer fits (step 5).
28. While the night is ahead no click is taken and no day runs.

## Round four (2026-12-18)

R128 in the core, the headline's letter and the advisor, and the advisor's pace on the project. Every
table is `node tools/core-table.ts --seeds 1-200 --jobs 3` (night 'all': every pen broken) unless it
says otherwise; patches are `FB_PATCH` / `FB_ROUNDS` on that command.

### One zone (R128 (1))

After the first part, a part must share an edge with a part already staked (`ICE_AGE.oneZone`,
`touchesZone` in iceAge.ts). A part apart is refused `{ code: 'off-site' }`: the zone is the mammoths'
site, and the builder already words that code. `stakeCorners(park)` (actions.ts), carried as
`iceAge(park).corners`, lists every corner the next part may take, money aside, for the hand to show
before the click.

The scripted players keep the ground: once the project opens they plan the zone (`zonePlan`, players.ts:
the first corner from the east edge, north first, whose zone grows to all seven parts, each next part
beside the zone and nearest its middle) and stand no pen or building on the parts not yet staked
(`planGround`, `FB_PLAYERS.keepZoneParts`). The ways the rules lay may still cross it. The judge of
"stuck" (`sensibleClick`, `fitsAnywhere(.., false)`) counts that ground as free: building there is a
sensible click, the player only chose not to.

At 8a45317c (IPO demand still 1680), by how much ground the players keep:

| ground kept | cut by the Nth part / a last-day pick-up / the bell, follower; optimiser; careful | IPO first deadline |
|---|---|---|
| none | 34/27/40; 29/1/71; 4/62/35 | 71 / 95 / 38 |
| none until the first part is staked, then seven | 34/26/41; 30/1/70; 4/61/35 | 79 / 95 / 44 |
| four parts from the letter | 42/27/32; 67/1/33; 26/48/27 | 58 / 79 / 29 |
| seven parts from the letter (in) | 67/21/12; 88/0/13; 69/24/8 | 48 / 65 / 18 |

Without the ground kept the follower is cut by the Nth part in a third of its games: its pens fill the
last parcel and no part fits beside the first. With it the rule goes in (67, then 72 and 71 on both
sets at the head). The ground is not free: seven 3 by 3 parts are 63 cells of the IPO's 120 new ones,
and the IPO's first deadline fell to 48 / 65 / 18. That is a demand tuned for a parcel the round no
longer has, so the IPO's demand is now 1500 (was 1680), swept with the ground kept:

| IPO demand | IPO first deadline | stuck |
|---|---|---|
| 1550 | 67 / 80 / 33 | 4 / 8 / 8% |
| 1500 (in) | 77 / 87 / 45 | 3 / 6 / 7% |
| 1450 | 84 / 92 / 56 | 2 / 5 / 6% |

1500 puts the follower and the optimiser in their bands. No loosening of the rule was needed; the two
the brief named (a part within one cell; the first part held to where seven fit) are not in.

### The morning (R128 (2) and (3))

`morningAfter` puts the bell `ICE_AGE.morningDays` (2) ahead or as far as it was, whichever is more. A
cut in a near miss's day late keeps that day's verdict for the moved bell (day.ts). A cut at the bell
still has a morning that only records the night.

The advisor reads the park through `mendedReading` (hand.ts): a broken pen that is seen and kept counts
as mended, since it mends at the day's end. While any pen mends he names no new animal (no 'animal',
'no-room' or 'save'): he says 'open' and the project's next part. A broken pen that lacks its keeper is
his first need, 'bowl' with the yard that keeps it. Playing that need found a bug: `Preview.feeds`
read a yard's effect by stars, and a broken pen has none, so no yard ever fed one and the need had no
click. `feeds` is now read by kept (equal for a pen that is not broken); regression test in
iceAge.test.ts. No broken pen lacked its path on 2010 pens at the cut (seeds 1-60, all three players),
so there is no 'path' need. A build phase short of the demand only by pens that mend by themselves is
not idle (play.ts reads `mendedReading` too).

How the IPO ends with every pen broken, IPO demand 1500, before (`ADVISOR.countsMending` false,
`ICE_AGE.morningDays` 0) and after (26fb8c1f; the head's numbers are in the final table):

| | follower | optimiser | careful |
|---|---|---|---|
| before: by its bell / a day late / bridged / missed | 73 / 13 / 5 / 10 | 87 / 10 / 0 / 4 | 44 / 23 / 2 / 32 |
| after | 77 / 17 / 1 / 6 | 87 / 10 / 0 / 4 | 46 / 32 / 0 / 23 |

The bell moves only for a cut nearer it than two days; most cuts come earlier (the optimiser's on day
1 of three), which is why the optimiser does not move.

The advisor's first three needs on the morning after, follower, seeds 1-20 (`node tools/core-morning.ts`;
seeds 4 and 15 are cut at the bell and have no build after). Before: 8 of 18 mornings named a new
animal while a pen mended (seed 1: "no-room tyrannosaurus" with every pen mending). After: none.

| seed | first needs after (day: need) |
|---|---|
| 1 | d12 open (+ next part); d13 eye velociraptor; d13 open |
| 2 | d11 open (+ next part); d12 no-room dilophosaurus, sell gallimimus; d12 animal dilophosaurus |
| 3 | d17 open; d18 no-room tyrannosaurus; d19 no-room dilophosaurus, sell gallimimus |
| 5 | d9 open (+ next part) |
| 6 | d9 open |
| 7 | d8 open (+ next part); d9 eye dilophosaurus; d9 section s7 |
| 8 | d6 open (+ next part) |
| 9 | d8 open (+ next part); d9 eye gallimimus; d9 section s7 |
| 10 | d13 open (+ next part) |
| 11 | d8 open (+ next part); d9 animal gallimimus; d9 save dilophosaurus |
| 12 | d8 open (+ next part); d9 eye velociraptor; d9 open |
| 13 | d6 open (+ next part); d7 no-room diplodocus |
| 14 | d7 open (+ next part); d8 eye gallimimus; d8 eye velociraptor |
| 16 | d10 open (+ next part); d11 eye triceratops; d11 open |
| 17 | d7 open (+ next part); d8 eye stegosaurus; d8 open |
| 18 | d11 open (+ next part); d12 no-room diplodocus; d13 no-room velociraptor, sell velociraptor |
| 19 | d12 open (+ next part) |
| 20 | d13 open (+ next part) |

Three-star pens, at the cut and at the end, since the end counts pens broken in the night (head,
1-200): follower 54 / 46, optimiser 79 / 64, careful 66 / 53. The separation is 25 points at the cut and
18 at the end, so 04's 15 holds both ways.

### The headline's letter and the advisor (rule 31)

04 5 gives each round one demand and the headline one new thing, scenes. Making the demand need a
scene would be a second demand, so the advisor names the scene: where scenes are in force and the park
is short, the animal that makes a scene a species short comes first, its need `{ kind: 'animal',
species, scene: { tag, have, need } }` with the click that makes it (`ADVISOR.namesScene`).

| | headline / IPO first deadline, follower | a scene standing after the headline / named |
|---|---|---|
| off | 74 / 77 | 12% / 0% |
| a species short (in) | 75 / 78 | 21% / 16% |
| also two species short (`ADVISOR.sceneShort` 2) | 64 / 72 | 24% / 90% |

Building toward a scene two species short names one nearly always and rarely finishes it, at 11 points
of the headline, so it is off. The headline is met by guests alone; the builder lane is told to word
the letter's scene as an offer, not a demand.

### The advisor's pace on the project (step 4)

What the scripted players do from the project's letter to the cut (`node tools/core-project.ts`):

| | clicks, median (parts / pens / other, mean) | build days, median; on the letter's day | cut by part: every part in one run on one day |
|---|---|---|---|
| follower, before | 8 (4.0 / 2.1 / 2.5) | 1; 66% | 90% |
| optimiser | 7 (4.1 / 1.1 / 1.6) | 1; 91% | 99% |
| careful | 13 (4.3 / 3.1 / 6.2) | 1; 55% | 82% |
| follower, after (3 a day) | 9 (3.9 / 2.1 / 3.3) | 2; 4% | 6% |

A person does not mark out four parts in one breath unless the screen keeps asking, and the advisor
did: he named the next part each time nothing pressed, and after a part is staked nothing presses. So
he now names at most `ADVISOR.partsADay` (3) parts a day (plots carry their `day`). Two a day drops
the follower's cuts by the Nth part to 41% (a fifth part falls on the last day, where lifting it is the
cut); one a day leaves only last-day pick-ups. At three: by part / pick-up / bell 72 / 12 / 17, the cut
on day 1 / 2 / 3 of the round 4 / 69 / 27%. The optimiser and the careful player do not follow the
advisor and still stake in one run; for the optimiser that is its nature (it meets the demand on day
1 and has nothing better to buy), and it is the player a stranger is least like.

### Final tables (head, round four's rules)

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| 1-200 first deadline Seed / A / B / licence / headline / IPO | 99 / 95 / 65 / 71 / 75 / 79 | 99 / 98 / 100 / 97 / 97 / 87 | 99 / 98 / 83 / 74 / 55 / 46 | follower yes; optimiser over from B to the headline |
| 201-400 the same, run once | 99 / 93 / 64 / 75 / 79 / 83 | 100 / 99 / 100 / 94 / 93 / 87 | 100 / 99 / 83 / 70 / 52 / 42 | follower's IPO 3 over 80; optimiser in band from the licence |
| stuck, 1-200 / 201-400 | 3% / 2% | 6% / 5% | 7% / 6% | no for two: before the cut 2/3/1% and 1/2/0%, from the cut's day on 7/11/22% and 4/10/23% |
| three-star pens at the cut / at the end, 1-200 | 54 / 46 | 79 / 64 | 66 / 53 | yes (25 and 18 points) |
| cut by the Nth part / pick-up / bell, 1-200 | 72 / 12 / 17 | 91 / 0 / 10 | 70 / 15 / 15 | follower by part over half on both sets (71 on 201-400) |
| IPO ends by its bell / a day late / bridged / missed, 1-200 | 79 / 16 / 0 / 6 | 87 / 10 / 0 / 4 | 46 / 32 / 0 / 23 | |

Stuck from the cut's day on is a park whose zone has taken its last ground, short of the demand, with
pens broken: nothing fits and the player waits for the bell. It is the round's cost of one zone and
is said to the coordinator; before the cut the target holds.

### The nights at the cut, at the head (step 6)

`node tools/core-nights.ts --seeds 1-60 --cuts 6 --jobs 3` at 9c04c767 (main cfae347a in, gameplay's
round ten with it): each player's park at the cut at the head, its night played by both night players,
then the game on to the bell with what the night broke.

| player | night | ended | lead and an errand | pinned a minute | Act met | IPO first deadline / met, after the night |
|---|---|---|---|---|---|---|
| follower | skilled | 60/60 | 60/60 | 0 | 59 | 45 / 56 |
| follower | first-timer | 53/60 | 60/60 | 0 | 59 | 45 / 56 |
| optimiser | skilled | 60/60 | 60/60 | 0 | 60 | 53 / 58 |
| optimiser | first-timer | 57/60 | 60/60 | 0 | 60 | 53 / 58 |
| careful | skilled | 60/60 | 60/60 | 0 | 59 | 27 / 51 |
| careful | first-timer | 59/60 | 60/60 | 0 | 59 | 27 / 51 |

349 of 360 end, as last round, but every skilled night ends now; the eleven are first-timer nights that
roam the hour without pinning (follower 11, 12, 17, 33, 37, 47, 54; optimiser 26, 29, 35; careful 48),
sent to gameplay. After a real night the IPO is met in the end far more often than last round (follower
46 to 56, careful 24 to 51 of 60): the bell's two days and the advisor's patience on the morning.

### Rules added or changed in round four

Numbered on from 28.

29. One zone (R128 (1)): after the first part, a part shares an edge with a part already staked; a part
    apart is refused as 'off-site'. The hand is given every corner the next part may take.
30. The IPO's demand is 1500 guests a day (was 1680): the zone's 63 cells come out of its parcel.
31. Where scenes are in force and the park is short of the demand, the advisor names first the animal
    that makes a scene a species short, with the scene in his need.
32. The morning after puts the bell two days ahead or as far as it was, whichever is more (R128 (2)); a
    near miss's day late waits for the moved bell.
33. On the morning after the advisor counts a broken pen that is seen and kept as mended, names no new
    animal while one mends, and names first a broken pen that lacks its keeper (R128 (3)).
34. A yard that keeps a broken pen feeds it (`Preview.feeds` is read by kept, not by stars).
35. The advisor names at most three of the Ice Age's parts a day.
36. 04 9's judge of idle and stuck counts a pen that mends by itself as mended, and the ground a player
    keeps for the zone as free.

## Round six (2026-12-18): the hand-over, for the night lanes

What the core hands the night, field by field, as the code stands at the end of round six, for the
lanes that read it instead of the code. Each line: the field, what it is, who reads it. "Gameplay at
05 step 6" means the night's generator once it reads the cut (05 section 11); until then today's night
is `nightOf(park, seed)` (night.ts: the park written as the old ParkState and cut by the old `cutAt`),
which reads none of this. Every number is in `src/core/data/frontBack.ts` (`BAND_05` for the band).

### `cutOf(park): CutPark` (src/core/frontback/cut.ts), the park at the cut as plain JSON

Read by `siteOf` (the band), the core's tools (core-band, core-cut, core-names) and gameplay at 05 step 6.

- `mapSeed`, `width`, `height`, `terrain[]`: the map, 30 by 30 cells of 24 m. Gameplay (the ground).
- `path[]`: guest path cells, the visitor center's door first: the lit way (05 section 5). Gameplay (lights only these), `siteOf` (`lit`).
- `lane[]`: keeper lane cells: the dark way past the back gates; an underpass is in both lists. Gameplay, `siteOf`.
- `bridges[]`: path or lane cells over water. Gameplay (a crossing, not a wall), `siteOf` (water is solid elsewhere).
- `pens[]`: each pen. Gameplay (PenState), `siteOf`, the morning (by id):
  - `id`, `species`, `name` (the pen's name), `named` (true only when the player renamed it): the job's words and the map's ink. Look, gameplay.
  - `count` (animals: packs times the pack's size, or 1), `packs` (the packs a hunter comes out as), `hunter`, `large`: who the night spawns. Gameplay, `siteOf`.
  - `fence` and `out` ('out', 'held' or 'tie': a moat holds all night, electric is open, wire against strength, one stronger when hungry; 'tie' is the night's seed to roll; a pen broken in an earlier night and not mended is out): who is loose. Gameplay, `siteOf` (a tie counts held).
  - `breakouts[]` (that pen's day breakouts and their answer): the record only; a day breakout does not make the pen loose at night. The screen, if it shows the day's history.
  - `turn`, `cells`, `front` (the viewing spot: a job place), `back` (the keeper gate: a job place, and where its own packs sleep). Gameplay, `siteOf`.
  - `stars`, `seen`, `kept`, `hungry`, `scenes`, `guests`, `broken`: the day's reading, kept for the night's words and the morning. The morning, look.
- `buildings[]`: id, kind, cells, door, armoury, weapons, `occupied` (the room the player sits in: where the claw comes), `fallen` (the detail lost in an earlier night, named there). Gameplay (the geometry), the morning.
- `headline`: the pen of the most menacing species (rule 34). Gameplay (the big one, unless a moat holds it), `siteOf`.
- `spots[]`: each front on the path, the pens it shows and the hunters that can see you there (04 7). Gameplay (where eyes show from the lit way).
- `yards[]`: each yard's door and the back gates its keepers reach in lane steps (a job place each). `siteOf`, gameplay.
- `scenes[]`: each scene's mark and its pens. The night's words, if any.
- `stations[]`: every refuge: the player's own (`building` its id) or, only when the player built none, the cut's (`building` null, placed by the old Act's reach); `cell` (the night's cell beside the door), `door` (the job place), `armoury`, `weapons`, `hidden` (door off the path). Gameplay (refuges, racks), `siteOf`.
- `controlRoom`, `shelter`: the player's, or the cell the cut stands one on; each with its cell and door. Gameplay (the start and the way out), `siteOf`.
- `visitorCenterDoor`, `labDoor` (a job place), `guests`, `demand`, `cashM`, `day`, `round`, `breakouts[]` (the run's), `plots[]` (the Ice Age's staked parts), `attack` (when the cut came, or null for a test-door cut). The morning and the screen.

### `siteOf(cut, culled = 2, inRoom = true): BandSite` (band.ts), the walk graph

Read by `bandOf`. Gameplay need not read it; it is the design round's park-file reading of the cut
(their README.md), so that the band here and `sim.mjs` agree on the same park.

- `nodes[]`, `next`: every cell you can stand on and its open steps, each with its seconds at a walk and its kind ('path', 'lane', 'ground', 'door', 'gate', 'fence', 'pen'). Water is solid but where a way crosses it; a building is solid but a refuge's one cell, entered only by its door; a pen is walkable through its back gate or, when its animal is out, across its fence.
- `lit`: the path's cells. `start` (outside the control room's door), `controlRoom`, `wayOut` (the shelter's cell), `exit` (outside its door), `labDoor`.
- `pens[]`: id, name, species, front, back, `state` ('loose', 'held' or 'headline'), moat, hunter, large, packs, strength.
- `yards[]` (their doors), `stations[]` (node, door, built, armoury), `culled` and `inRoom` (the night's cull, which the cut does not decide).

### `bandOf(site, nightSeed, held = HELD_05): Band` (band.ts), 05 rule 12

Read by gameplay at 05 step 8 (the band in generate.ts) and by `postedOf` for the morning. A pure
function of the cut and the night's seed. `held.bandOnlyAdds` is 05 decision 4 (the band never serves fewer than
the park's own), the one switch in src/core/data/held.ts; the night passes its level's `held05` (round seven).

- `jobs[]`: id, `node` (a pen's front or back gate, a yard's door, the lab's door or a station's door), `name` ("<pen>'s front", "<pen>'s back gate", "a yard", "the lab", "station n"), `pen` (or null). The first is the place nearest the door, then each farthest from those chosen, 5 to 7, until the walk is 1,500 to 2,100 m. Gameplay (the levers), look (the ink).
- `k`: the sockets, K of the M jobs (K = M − 2). Gameplay, look.
- `tourM`, `tour[]`: the walk from the door through K jobs to the way out, metres and cells. The checks (05 step 8: tours within 10 percent of the sim's).
- `own`: the park's own loose raptors, two to a pack. `middle`: one raptor a `metresPerRaptor` of the walk. The amount is `own` pulled `BAND_05.pull` of the way to `middle` (0.3 since round seven, R134). The checks.
- `served`: raptors in play, the door's pair aside: the amount. Since round six it never exceeds the amount where pacing alone would (see below). The checks.
- `packs[]`: each pack's `node`, `size` (1 or 2), `kind` ('door' the pair by the door, 'own' a loose hunter's at its back gate, 'guard' one by a job, 'walk' the pacing), `held` (one of the park's own the band keeps asleep all night), `pen` (an own pack's pen), `nearM` (how far its nearest animal stands from the way beside it: the band's draw, for the night to place it). Gameplay (spawns).
- `larges[]`: each large animal out but the big one: `pen`, `node` (its front), `nearM` (how far it stands from it). Gameplay.
- `rounds`: rounds in the night, the rifle's included; `racks` (station cell to rounds; none within `rackFromDoorCells` of the door when another station is farther; an armoury a double share; since round seven none more than `BAND_05.rifleHolds`, the rest on to the next rack along the walk, then the stations by the door). Gameplay (racks), look (brass through the glass).
- `bigOne`: the big one's pen (the headline if large and not moated, else the strongest large animal out), or null. Gameplay.
- `gapS`: the pacing spacing the count fitted at (30 to 45 s). The checks.
- `men`: the detail, the roster's six less the cull. `posted[]`: the built station cells where a cut-off man waits (rule 3), nearest the door first. Gameplay (rule 3), the morning (`postedOf`).

The band's pacing places a raptor beside every 30 s of each likely walk (between the door, the jobs,
the stations and the way out), widening by 5 s to 45 s while that is more than the amount; then the
park's own packs farthest from the walk sleep all night while still over; then, since round six,
the pacing raptors farthest from the walk are not placed until the count fits. The last step is why
a careful park, which moats its hunters and builds more stations, is now served its amount and not
more (05 section 9).

### `nightReportOf(park, level, card): NightReport` (night.ts), the night back to the morning

Read by src/game/main.ts and src/game/app/testDoor.ts, which hand it to `morningAfter` (morning.ts).
It reads the night as built today (the level and the ending card), not the band.

- `ending`: 'contain' or 'escape'. The morning keeps it on the attack for the screen.
- `broken[]`: the pens whose animals were out (loose, or the headline's), but a moat's pen, which held all night. The morning marks them broken (no stars until mended).
- `fallen[]`: the detail who died or were culled, each with `building` (the station building they waited in, or -1 for those with the player or culled, whom the morning names at the control room: R130). The morning names them.

## Round seven (2026-12-18): what changed for the builder and the night

- `act` mends in the open park (R133): after every accepted click on a park whose bell has rung and whose night's ending is behind it, a broken pen seen and kept leaves `broken`. `mendOpen(park)` and `parkOpen(park)` (morning.ts) are the rule on its own, for the builder's put-away of the last card; `morningAfter` itself mends nothing, so the last card shows the night's broken pens. `stillBroken(park)` (rules.ts) is the same need the day's end reads.
- `Laid.pathM`, `Laid.laneM` (actions.ts): what the click paid for each route it laid. A move re-lays on the park with the part lifted and pruned, so only the core can price it; for any accepted click `priceM` is the part's own price (or `MOVE.priceM`) plus the two. Read by the builder's hand (fbScreen.ts).
- Rule 11's count, `BAND_05.sirenWakes` (2): the siren wakes at most that many sleeping packs within earshot of the way home, the nearest the way first. Gameplay reads it when it builds rule 11's waking; `sim.mjs` plays it.
- The band's tuning: `BAND_05.pull` 0.3 and `rifleHolds` 12 (05 section 9, items 13 and 14).

## Round eight (2026-12-19): the morning after asks something, and the open park keeps its days

Stranger L played the morning cold (`docs/play/morning-l/`). Rulings R136 and R138 answer the parts that are rules; this round put them into `src/core/frontback`.

- **R136, mending by turns or for money.** At a day's end each keeper yard (the lab is the first) mends one broken pen that is seen and that its own keepers reach with food. Across all yards the yard-and-pen pairs are taken in order of lane steps, so the nearest is mended first, and each yard and each pen is taken once a day (`mendTurns`, rules.ts). `mendOrder(park)` (view.ts) gives each broken pen its turn in days, or the need (`path`, `bowl`) that keeps it from mending, and the price to mend it now. `act` takes `{ type: 'mend', id }` at `MEND.share` (0.18) of what the pen's animal and fence cost to build. It refuses `not-broken`, `lacks` (with the need) and `cash`. `DayReport.mended` names the pens mended at a day's end. The advisor names a mend (`{ kind: 'mend', pen }`) when the bell's day would fall short, counting only the pens whose turn comes before it. He names the late pen that draws most first (`mendClick`, `ADVISOR.namesMend`). `thriftyFollower` is the follower who pays for none. `sensibleClick` now counts a mend as a sensible click.
- **The numbers, by the builder lane's method** (`tools/morning-bell.ts`; here `node tools/core-mend.ts`, mornings after the reference parks' test-door nights and the follower's own park on seeds 1 to 10, 11 of 13 before the bell). Before (the old rule, `node tools/morning-bell.ts 1 10`): every seen and fed pen mended at the first day's end, every morning in 1 day, the follower met 10 of 11. After:

  | target | measured | |
  |---|---|---|
  | (a) the follower who pays, the pen that draws most first, meets the bell | 9 of 11 (1 after a bridge, 1 missed; seed 3 misses with nothing broken too) | met |
  | (b) the follower who pays for none | 2 of 11 on time, 2 a day late, 4 after a bridge, 3 missed; every morning but seed 2's (a pen no yard reaches) mends by turns | met |
  | (c) mending every broken pen now, in days of the park's whole income | median 1.02 (0.73 to 1.21) | met |
  | (d) days to mend by turns alone | median 3 (1 to 4; seed 2 never: one pen hungry) | met |

  `ICE_AGE.morningDays` stays 2. At 3, the payer meets 10 of 11 and the non-payer 5 of 11, so paying decides less.
- **What a night costs now** (paying follower, from `core-mend.ts`'s night lines): a median $13.9M, that is 0.94 days of the park's income, in takings the broken pens kept away plus mends paid. Its pens are whole in a median of 1 day by paying, against 3 by turns alone. The follower who pays for none loses a median $18.2M in takings before its round ends. Before R136 it was the first day's takings only, a median $11.8M, and never more than one day. The money still does not drop at the night: it is takings that never come, and the mend price on the card is the one place a player sees it.
- **R138, the open park.** `runDay` runs after the last card with guests, takings, upkeep, the day's sirens and mends by turns. The verdict there is always `running`, `late` is false, and nothing is recorded. `park.best` is the most guests drawn in one day of the whole run. R133 and `mendOpen` are gone, since mending by turns now happens in the open park as anywhere.
- **R138, the mammoths.** The project's opening day is kept (`park.letter`). Staking goes on after the cut, in the morning and in the open park, by the same act, and no second cut can come. Once every part is staked, the mammoths land at the end of the later of today and the letter's `ICE_AGE.landDays`-th day (10, the letter's own day counted; `landsOn`, iceAge.ts). The ground's 63 cells become one pen (`park.herd`), which is not a species and not in `park.pens`. Its front and back are cells beside the ground, where the path and the lane are laid at landing at their price, the back kept off the front's view where the ground allows. `readPark(park).herd` reads its stars by a pen's rules and adds its guests (`MAMMOTHS`: crowd 500, reach 14, 7 animals; it never breaks out). On five optimiser parks played past the bell, it landed with 1 to 3 stars, and with 3 on two.
- **R127 (1) is a rule, not a bug.** Stranger L's "MET a day late, $3M" on 1484 of 1500, a day after "A DAY LATE" on the same 1484, is the near miss as ruled: short by under a tenth on the deadline, a day late, then met for the fee if still within the tenth. `DayReport.nearMiss` gives both stamps what was counted, what was asked, the fee, and the columns the day late opens. Those columns are none in the IPO, whose parcel already reaches the site's edge, so "2 more columns are ours" was never true there.
- **Sprawling's day 9 is not stuck by the rules.** With $17.6M, 309 placements within the cash gain guests, e.g. a gallimimus +30 or a dilophosaurus +19 on the land by Sprout, and a diplodocus +140. Only the placements on the column beside Sprout lose (-14, -7), because their lane passes within two cells of Sprout's viewing spot and takes its third star; the hand names Sprout in `spoils`. Nothing in the rules or the park was mended. The test is in iceAge.test.ts.
- **Found while building it.** On exposed after the bell, no next part fits beside the staked zone (`iceAge(park).corners` is empty with `next` 3), so its mammoths cannot land until ground beside the zone is freed. The advisor names no need for the mammoths' pen (a lane out of reach, a spoiled view): its sign shows the lack.

## Round nine (2026-12-19): the night's animals are the park's

The owner, 2026-12-19: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park."

- **The band adds nothing** (05 decision 4 falls; 06 section 4). `bandOf(site, seed)` places the park's own
  loose raptors only, two to a pack: a hunter pen's packs by its back gate, a ground's spread over it. The
  door's pair is the park's pack nearest the door. Over the band's count the packs farthest from the walk
  sleep (strictly the farthest first); the rounds follow the raptors there are. `HELD_05.bandOnlyAdds` is gone.
- **Temporary:** `addedRaptors05` in band.ts keeps round eight's band (the door's pair, a guard at each job,
  the walk's raptors) for every park that keeps no hunters on open ground (`ownsItsNight`), which today is
  every park a player builds. Delete it when the first half gives every park its night's animals.
- **A ground** (06 rule 2): `FbPark.grounds` (src/core/frontback/grounds.ts), read by `cutOf` (CutGround),
  `siteOf` (BandSite.grounds) and the morning. No act lays one; it earns nothing by day. Its cells are
  KIND.pen with the ground's id as owner, as the mammoths' herd's are; `groundsOf` reads the herd as a ground.
- **The test parks are late parks** (`latePark` in src/core/testing/referenceParks.ts): the Raptor Safari's
  12 and the hunting ground's 10 velociraptors (LATE_PARK) on the free land that keeps the Ice Age's next stake.
  `node tools/core-owned.ts` prints, per park and night seed, raptors owned, out, placed, awake, asleep,
  added, rounds and the walk; `--where` says where each lives.
- **The morning** counts a ground as a pen: its id in `park.broken` when its raptors were out, its dead
  (`NightReport.dead`, optional) off its head, mended by a pen's needs or now.
- The night itself cannot read a ground yet: asks/gameplay.md of round nine says what it must read.

## Round ten (2026-12-19): size marks, the licence's walls, the viewing tower

- **R145, size is a mark only when it is big** (6a6f02c6). No `small` mark; `colossal` added and carries `large`.
  The owner's side's sorting, his to correct: large the stegosaurus and the triceratops; colossal and large the
  diplodocus and the tyrannosaur; no size mark on the gallimimus, the dilophosaurus and the velociraptor. The
  `large` boolean on a species stays the Act's "large predator". Round 5 (the headline), `node tools/core-table.ts
  --seeds 1-200 --jobs 3` and `--seeds 201-400`, follower / optimiser / careful, first deadline met: 75/97/55 ->
  73/96/53 and 79/93/52 -> 76/93/50; a scene of small marks stood after the headline in 12/13/8% and 16/12/7% of
  games, now none; any scene 21/32/28% -> 10/24/21% (1-200). Three-star pens after the headline unchanged
  (51/76/66%). A colossal scene cannot stand: only two species carry the mark, and the mammoths stand in no scene.
- **R146, the licence can always be met** (144efbf4). `tools/core-cover.ts --seeds 1-60 --packed 1-30`: as the
  Ministry's round opens, 1 / 3 / 4 of 60 follower / optimiser / careful parks and 15 of 30 packed parks have
  no set of station places covering every guest path. Stations on forest (R146's first try): 1 / 2 / 2 and 15,
  so not enough, and the careful player's stations took the forest the mammoths' ground needed; left off
  (`FB_BUILDING.onForest`). What is enough: where nothing on the land meets a section, the advisor names the
  sale that makes room and the click after it (`need.sell`, `advice.then`); every one of the 23 parks with no
  set met s.7 following him, with 0 to 6 sales (mean 1.0 on the players' parks, 1.47 packed). A breached park
  taking nothing at the gate was tried and left off: the follower was then stuck in 6% of phases (3% before),
  20 of 495 in the licence's, short of the money that buys the station; the takings are in the day's report.
- **R146 widened, the walls** (`node tools/core-walls.ts --seeds 1-40 --packed 1-20 --land`, d7a1521d). Build
  days with a part and no legal place, money aside (one sale opens most): the headline's tyrannosaur on 58 of
  71 follower days, 21 of 47 optimiser, 70 of 83 careful; a yard for a hungry pen on 0 to 9 days a player and
  round; stations 3 licence days each for the optimiser and the careful player; packed parks walled for the
  round's animal in every round that adds one. The land: forest is 1 to 7% of any parcel (the seed's 19 of 281
  cells, the later ones 1 to 4), so wood is not the wall; crowding is. The headline's parcel is columns 22-23,
  about 40 cells two wide, and cannot hold its own new animal, a pen five wide. Every building on forest
  (`--wood`) moves the tyrannosaur's walls by one or two days. Not changed: the land is the owner's side's to
  set (a headline parcel six columns wide would leave the IPO two, short of the Ice Age's 63 cells).
- **R144, the themed viewing tower** (4f6bbaf3). A pen's front is its viewing platform. From the headline (the
  round scenes came in, so 04's one new thing a round holds) the player may upgrade one to a tower, `act
  { type: 'tower', id }`, for `TOWER.priceM` ($6M, a guess). A scene stands only in a tower's view: the seen
  pens whose fronts lie within `STARS.sceneCells` (3) of the tower, a mark three species there share. Same
  sights: spots within 3 cells see each other's pens. A pen is paid `SCENE_BONUS` once a mark however many
  towers see it, so a repeat tower adds nothing; a tower over a view with no shared mark earns nothing and
  costs its price. The advisor names a tower (`need: 'tower'`, with its theme) before an animal toward a scene.
  `node tools/core-table.ts --seeds 1-200 --jobs 2`, before -> after, follower / optimiser / careful: headline
  first deadline 69/95/54 -> 70/96/55 (04: 60-80 and 85-95); stuck 3/3/6% -> 3/3/5%; a scene standing after the
  headline 10/23/21% -> 20/19/19%; towers after the headline 0.21/0.23/0.18 a game, at the end 0.28/0.34/0.27,
  in 25/28/24% of games; themed grazer 34/17/31, cretaceous 22/31/20, large 5/8/11, hunter 2/11/3, jurassic
  2/9/3, colossal 0; over a poor view at the end 1/6/3 of 57/68/53; cash once the headline's last day ran
  $61/79/60M (unchanged). Spots whose sights another spot sees all of, after the headline: 8.9/6.5/8.6 of
  about ten: placing along paths, nearly every platform repeats another.
- **The moment for his line** (step 3): `park.nearSpot`, the build day the player first placed a pen, in the
  tower's round, whose spot neighbours another pen's (fronts within 3 cells); set once, never cleared. It came
  in the headline in 68/65/72% of games, in the IPO in 14/28/18%, never in 19/8/10%. It cannot come before the
  tower's round without the line speaking of a thing not yet offered or the tower arriving in an earlier
  round beside that round's own new thing.

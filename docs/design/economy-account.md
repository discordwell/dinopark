# Where the $355M went: the first-timer's park in the rules

The economy lane's account of findings 10 to 13, 17 and 18 of the first-timer's play
(`docs/play/first-timer/README.md` on `lane/proof2`), written before any rule changed
(step 1 of the lane's brief, rulings R66 to R70). Every number here comes from a run
of the real rules by the advisor-follower, the scripted player R67 names
(`src/core/scripted/followerBot.ts`): it does only what the advisor's line on screen
says, in the order it says it, and where a line leaves a choice open it takes the
nearest legal cell. Reproduce with `node .audit/tools/follow.ts followerLinear 1
dilophosaurus` (the tool is in the lane's git-ignored `.audit`; the same trace is
`pnpm play:node first followerLinear 1` once step 6 lands).

## The follower's park on trunk `cdcf782`, seed 1, a dilophosaurus demo

| Advisor's line | What the follower did | Value after | Moved |
| --- | --- | --- | --- |
| "Pick an animal from the lab's list. Then give it a pen." | dilophosaurus pen | -$29.0M | -$21.0M |
| "Investors need somewhere to stand. A viewing platform, right by the pen." | platform at the fence | -$31.0M | -$2.0M |
| "That'll do. Present the demo when you're ready." | presented; Series A pays $97M | $67.0M | +$97M cash |
| "You'll want a command center. Somewhere to run the park from." | command center | $63.0M | -$4.0M |
| "Guests need a walk. Out of the visitor center, past the pens, back." | a walk of 2 cells past the platform | $82.1M | +$19.1M |
| "And a strongpoint, 10 cells from the command center. The insurers insist." | strongpoint | $76.1M | -$6.0M |
| "Regulations require a security station located within 500m of all public areas." | one station | $40.6M | **-$35.5M** |
| "We could open. Or make it scarier first. Your call." | opened | $40.6M | |
| (first bell) | IPO $40.6M against $355M: the board's best lever "worth $10.3M" | | |
| (bridge round, same line) | opened again; second bell $60.6M | sold | |

With a gallimimus demo (the first animal the lab lists) the same path ends at $37.4M
and $57.4M. The first-timer's own walk was longer and needed two stations, so it ended
at $7.8M; the mechanism is the same.

## What each number is

1. **A station takes $35.5M** = its $10M price + its $3M a year of upkeep (r33) times the
   multiple, 8.5 here (6 + the dilophosaurus's menace 5 x closeness 0.5, r34). The rule
   works as written: upkeep is capitalised at the multiple, as all profit is (r35). On the
   careful scripted park (thrill 45, value $381M) its one station is 10% of the value, as
   R67 wants. On the follower's park it is 87%, because the park has no profit for the
   upkeep to come out of: one exhibit earns $5M a year against $5.5M of base and pen
   upkeep before any station. **Wrong:** the advisor's order, which never asks for a
   second animal, so following it builds a one-exhibit park that the regulation then
   sinks; and the station's upkeep, which at $3M a year is too large against the parks
   a first-timer builds for R67's tenth.
2. **The value is below zero in the seed round and can go below zero later** because a
   loss is multiplied too: a park losing $5.5M a year at a multiple of 6 is "worth"
   -$33M plus its cash. Nothing says why. **Wrong** (R69): a loss-making park is worth
   its cash, not less.
3. **Placing a tyrannosaurus shows a large loss** ($-33.3M on the follower's park after
   the first miss; the first-timer saw "Value -$44.8M"): $28M of price and delivery, $2.8M
   a year of upkeep at the multiple, and the multiple itself, because rule 34 makes the
   most menacing animal the headline whether or not anyone sees it, so the closeness of a
   pen with no viewing point (0) replaces the dilophosaurus's 0.5. On the careful park at
   the bell the builder lane measured the same rule taking $171.8M for one unseen pen
   (asks/gameplay.md, 09:58Z). **Wrong:** the headline investors pay for is the most
   menacing animal guests see. The price and the upkeep are honest, and the screen should
   say "out of sight" beside them (R66).
4. **The IPO card's advice is worth $7M against a $350M gap** because every lever on the
   board card (r59) is a what-if on the moments the park already has: fear fit 1, every
   view at the fence, the best finale, no lulls, the headline at the fence, one more
   platform. A park with one exhibit has nothing for those to multiply. The rule works
   as written; **wrong for its purpose:** the one lever that closes a large gap, another
   animal, is not on the card, and the card names sums, not things.
5. **"We could open. Or make it scarier first. Your call."** is said whenever nothing is
   missing, at $7.8M as at $700M. **Wrong** (R67): the line has to name what closes the
   gap, and the game knows the gap.
6. **Days on which nothing happened** (finding 11): operations compute a breach roll per
   pen per day and the day's guests and takings, but say only "Day N done." The rules
   already know the day's guests, ticket and revenue (r31, r32), each pen's breach
   chance (r47) and which view guests crowd. **The screen fails to explain**: nothing in
   the rules is wrong; R68 is step 4.
7. **"Valued at $-4M ... The buyer takes the park"** (finding 18): the IPO valuation
   subtracts 10% per incident and half the price of each kill from a value that was
   already near zero, with no floor. **Wrong** (R69), as item 2.

## What changes (steps 2 to 5)

- The advisor asks for animals before the walk, names each one, and once the park can
  open names the thing worth the most toward the gate (an animal, a closer view, a
  feeding deck, a lighter fence), never "your call" while the park is short.
- The headline is the most menacing species a moment sees (the builder lane's ask).
- A loss is worth nothing, not less than nothing: valuation is profit x multiple only
  when profit is positive, plus cash; the IPO valuation is never below zero.
- Station upkeep is lowered until the regulation's stations take about a tenth of the
  follower's value, and the gate and the contain line are measured again.
- The board card gains the animal lever.

## The account again, after steps 2 to 5 (lane/economy, 2026-12-17)

Measured with `pnpm play:node first all 1 30 1` (the first half only, seeds 1 to 30) and
`node .audit/tools/follow.ts followerLinear 1` (one follower's park, line by line).

**What a first-time person now sees between "Series A" and the bell** (the linear follower,
seed 1, doing only what the advisor says; value is the park's valuation, cash included):

| The advisor says | Value | Moved |
|---|---|---|
| A tyrannosaurus next. Investors pay for the big one. | $69.5M | -$28.0M: its price; out of sight, it earns nothing yet |
| A diplodocus next. Families queue to feed it. | $49.5M | -$20.0M |
| You'll want a command center. | $45.5M | -$4.0M |
| Guests need a walk. Out of the visitor center, past every pen, back. | $44.1M | -$1.4M |
| Now a viewing point on the walk, at the tyrannosaurus fence. | $116.3M | +$72.2M |
| Now a viewing point on the walk, at the diplodocus fence. | $257.8M | +$141.4M |
| And a strongpoint. | $251.8M | -$6.0M |
| Regulations require a security station ... (the owner's line) | $231.3M | -$20.5M, 4% of the park at the bell |
| A feeding deck at the diplodocus fence. Lunchtime sells. | $353.5M | +$122.2M |
| Another platform on the gallimimus. A second look sells. | $487.8M | +$134.4M |
| That's an IPO number. Open when you're ready. | $487.8M | |

Then six days, each ending in one line on a cell ("Guests loved the diplodocus feeding deck
today", $59,622 of the day's takings; "The tyrannosaurus was back behind its fence in 2
seconds. Nobody hurt."; "The diplodocus leaned on the wire fence today. It held.", 10% a day),
and the bell at $488M: public, $133M over the gate.

**Per persona, first half, seeds 1 to 30:**

| Persona | First bell median (p10 to p90) | Missed the first bell | Console minutes | Builder commands | Moved value most, a run |
|---|---|---|---|---|---|
| followerLinear | $488M ($382M to $489M), min $356M | 0 of 30 | 3.0 | 12 | platform at the T. rex +$161M, platform at the diplodocus +$114M, its deck +$96M; the T. rex pen -$28M, the station -$21M |
| followerSprawling | $488M ($419M to $488M), min $333M | 1 (seed 20, public at the second bell, $434M) | 3.0 | 12 | platform at the T. rex +$177M, platform at the diplodocus +$114M, its deck +$100M; the station -$21M |
| careful | $388M ($362M to $413M), min $327M | 2 (seed 3 sold at $347M; seed 30 public at the second) | 3.0 | 17 | velociraptor deck +$247M, dilophosaurus platforms +$127M, stop order -$32M, station -$19M |
| twistAware | $766M ($694M to $889M) | 0 | 3.0 | 21 | the stop order +$549M (its walk is unordered until then), dilophosaurus platforms +$66M |
| thrillSeeker | $947M ($900M to $956M) | 0 | 3.0 | 21 | dilophosaurus platforms +$339M, stegosaurus deck +$135M, the walk +$135M, inspections +$92M, stations -$40M |

Seed 19 stops in the seed act for the three plan personas, as it does on trunk (their plans do
not fit that site). Console minutes are six 30-second days; builder time is the player's own and
not on any clock.

**Against the owner's sentence**, "build the most dangerous park you can survive": the order of
the values is the order of the danger. The thrill seeker's park is worth 2.4 times the careful
one's and 1.9 times the follower's; the careful park, which keeps its predators behind heavy
fences, clears the gate by $33M at the median and still misses it on 2 seeds of 30. Doing what
the advisor says now reaches the gate on 59 of 60 follower runs at the first bell and the 60th
at the second; the stations cost 4% of the follower's park, not most of it. What a first-time
person still cannot see is listed in this lane's report (the value falling as each animal is
placed before anyone can see it, and the same deck line said twice for one pen).

## R75: the first half as an arc (round two, step 1)

Measured on trunk `9c7a8ba` with `pnpm play:node arc all 1 30 4` (seeds 1 to 30, the night
played by the skilled breach bot) and `pnpm play:node arc firstTimers 1 30 4` for R75's
scripted first-timer (`src/core/scripted/firstTimerBot.ts`: it follows the advisor until the
advisor says the park can open, then buys, one thing at a time, what the part in its hand says
is worth most among what it can afford). Builder minutes are estimated from clicks at the
first-timer's measured pace (about 60 clicks in 20 minutes of Series A, so 3 a minute): two
clicks for a placement or a removal, one per walk cell, one for a button. Console minutes come
from the rules (six 30-second days). A card read is 20 seconds.

| Player | Rounds of building | Series A commands (clicks) | Days | Pens, walk cells at the bell | First bell (median) | Minutes | The night: minutes, relays, tour cells, animals |
|---|---|---|---|---|---|---|---|
| followerLinear | seed, A | 11 (36) | 6 | 3, 7 | $488M | 19 | 6.7, 5, 17, 3 |
| followerSprawling | seed, A | 11 (30) | 6 | 3, 9 | $488M | 17 | 6.7, 5, 17, 3 |
| firstTimerLinear | seed, A | 20 (106) | 6 | 3, 7 | $516M | 43 (p10 21) | 8.0, 7, 17, 3 |
| firstTimerSprawling | seed, A | 14 (47) | 6 | 4, 17 | $455M | 23 | 6.7, 5, 17, 4 |
| careful | seed, A (bridge on 2) | 16 (76) | 6, +3 on 2 | 4, 24 | $388M | 33 | 11.4, 6, 37, 4 |
| twistAware | seed, A | 20 (77) | 6 | 3, 30 | $766M | 33 | 15.6, 6, 47, 3 |
| thrillSeeker | seed, A | 20 (85) | 6 | 3, 34 | $947M | 36 | 13.6, 6, 33, 3 |

Money, every player alike: the seed round pays $28M and the demo spends $11M to $16M of it;
Series A pays $94M to $103M ($80M plus $3M a point of demo thrill) and is spent to the last
million or two; the six opening days earn nothing that can be spent (their takings are a line
on the console, R68); the bridge round, when the first bell misses, pays $20M. The seed act
of seeds 19 (and 54) stops the three plan personas, as round one reported.

What this says against R75. The whole first half is one round of building: every player
spends all of Series A before the first opening day, plays six days that change nothing it can
build with, and rings the bell. The followers' parks are three pens on 7 to 9 walk cells; the
first-timer, once the advisor stops, spends its last $18M on another animal and on the linear
walk cannot afford the re-route the advisor then asks for (the regulation needs another
station), so it takes the animal back: 106 clicks for the same three-pen park. The danger
ordering holds (thrill $947M, twist $766M, the followers $488M, careful $388M and sold on 1
seed of 30), but the follower's park is worth more than the careful one's on almost no
decisions of its own.

### The arc R75 asks for, in this game's rules

- **The seed round ($28M) is for the first decision**: which animal, where its pen goes, where
  investors stand. The board wants a demo moment of thrill 3. The advisor leads.
- **Series A ($80M plus $3M a point of demo thrill) is for a park that can open**: the animals
  the advisor names (its taste is the owner's line, raptors and then a diplodocus), the command
  center, the walk past every pen, a viewing point at each, the strongpoint and the station the
  regulation requires. The advisor leads until the park can open, and that park is worth about
  two thirds of the gate. What money is left is the player's first own choice.
- **The first opening days (three) are for proving the park and earning the next round.**
  Each ends in one line on the map (R68). What they earn is Series B.
- **Series B is for the last third, chosen by the player**: a scarier animal, a closer view, a
  lighter fence, a nearer seat. It pays what the opening days showed the park earns, so a better
  park gets more ("If your build is great you get more so it's a virtuous cycle"). The advisor
  says nothing unless the player stalls (opens Series B again without building while short of
  the gate). The gauge, the hand's numbers and the day lines carry the decisions.
- **The last opening days (three) and the bell**: the board wants the IPO gate; past the
  contain line it offers the contain ending. A miss brings the bridge round and the advisor's
  line again; a second miss sells the park, as before.

**Decision: a named Series B, not the bridge round as the normal path.** A bridge round on the
normal path would tell every first-timer at the first bell that they failed, make the second
bell the one that can sell them, and pay a flat $20M that does not depend on the park, where
R75 asks that the opening days pay for the next round. Series B reuses what the bridge round
already has (a build act between operations days, reopening at a later day), costs one more
round name and one more funding kind, and keeps the six days and the console's three minutes.
The days are split three and three.

## R75 and R78 in the rules (round two, step 3 on)

Measured on lane/economy 3f505ea with `pnpm play:node arc all 1 12 4` (12 seeds; medians; minutes
are builder clicks / 3 a minute + the console + the cards; the night on the skilled profile).

| Player | Rounds built | Bell (first) | Outcomes | Pens / walk cells | Minutes | B spent |
|---|---|---|---|---|---|---|
| firstTimer (either shape) | seed, A, B | $2.00B | 12 public at the first bell | 5.5 / 49.5 | 32.0 (p10 29.7) | $89M on 19.5 moves |
| thrillSeeker | seed, A, B | $3.14B | 12 public | 5 / 65.5 | 47.8 | $87M |
| twistAware | seed, A, B (views only) | $2.53B | 12 public | 5 / 48.5 | 41.4 | $77M |
| careful | seed, A (keeps B) | $378M | 11 public, 1 bridge then sold | 4 / 24 | 34.0 | $0 |
| followers | seed, A, bridge | $333M | 1 public, 11 bridge then public | 5 / 13 | 18.2 | $0 |

What changed. Series B is paid at the end of day 3: a year of the park's profit as rated
(`FUNDING.seriesB`), spent between day 3 and day 4 with the rebuild (rule 56) that already
existed, so no new act or screen. The advisor leads Series A only to two thirds of the gate,
then says "That's an IPO number" and, with Series B paid, "Series B is yours"; it asks for its
taste first (raptors, then a diplodocus) when they add value. R78: a platform brings its own path
from the visitor center or the walk, with no cap, so the first-timer never lays a walk; its walk
grows out and back from every platform it buys.

Against R75's targets: the bell comes after three rounds; at least 5 pens on at least 20 walk
cells (5.5 on 49.5); nobody who keeps building is sold (the careful park, which keeps its Series
B in the bank, is sold on 1 seed of 12, the followers pass after a bridge); the thrill-seeker is
clearly worth most ($3.14B against $2.00B). The first-timer's 32 minutes are under 35 to 50 on
this clock (3 clicks a minute is a fast stranger). Not yet right: every park but the careful one
is now above the contain line ($930M), so the contain choice no longer separates the thrill-seeker;
the line needs measuring again at roughly three times its value. The raptors lose value next to a
tyrannosaurus (-$123M to -$136M) and by themselves (-$8M), so the advisor's taste reaches them
only in parks without the headline: a good pick only half the time.

## R83: where the three-fold jump comes from (round three, step 1)

The valuation, rule by rule (r30 to r35), with the terms that multiply each other in bold:

- appeal = thrill x fear fit (r30); thrill is the sum of the moments, each awe x proximity x
  visibility x novelty x bonuses (r23, r24);
- guests a day = the smaller of **capacity** (400 a platform, 300 a deck, 500 a glass tunnel, 4,000 at
  most) and 40 x **appeal** (r31);
- ticket = $30 + $1 x **appeal** (r32);
- revenue = guests x ticket x 365, so **appeal enters twice** (r32);
- valuation = (revenue - operating cost) x **multiple** + cash, the multiple 6 + the headline's menace
  x its closeness (r34, r35);
- Series B = one year of that profit (R75), so the rebuild's money grows with the park it rebuilds.

One park, term by term: the scripted first-timer on seed 1, on trunk's rules (9f6c27d), the day
before its Series B rebuild and after it (`node .audit/tools/convex.ts 1`, the lane's git-ignored
tool, which plays `pnpm play:node arc firstTimerLinear 1 1` and prints `ratePark` at each step):

| Term | Before B | After B | Times |
|---|---|---|---|
| Pens, views | 4, 8 | 5, 28 | |
| Thrill | 74.2 | 166.0 | 2.24 |
| Fear, fit | 5.2, 1.00 | 7.6 (too scary), 0.91 | 0.91 |
| Appeal | 74.2 | 151.0 | 2.04 |
| Capacity, demand | 3,000, 2,967 | 4,000 (the cap), 6,041 | |
| Guests a day | 2,967 | 4,000 | 1.35 |
| Ticket | $104 | $181 | 1.74 |
| Revenue a year | $112.8M | $264.3M | 2.34 |
| Operating cost | $13.0M | $15.8M | |
| Profit a year | $99.8M | $248.5M | 2.49 |
| Multiple | 9.5 (raptors) | 10.5 (tyrannosaur) | 1.11 |
| Valuation | $948M | $2,610M | 2.75 |

Series B paid about $100M. It bought one tyrannosaur (its pen and first platform +16 thrill) and 19
more platforms and decks at $2M to $4M each, each a second or later look worth novelty a half or a
quarter, about 4 thrill apiece, with no end to them. So the jump is three products stacked:
appeal in the guests times appeal in the ticket (2.04 squared would be 4.2; the 4,000-guest cap held
it to 2.34), the new headline's multiple (1.11), and money that grows with the park (Series B). The
cheap views are what fed it: each $2M platform added about $60M, thirty times its price.

The same three products set the spread between players. The advisor's follower, stopped at two
thirds of the gate, rings at $333M; the first-timer, who spends the rest of Series A and all of
Series B on views, at $1,969M: 3 times the money made 6 times the value.

**The change, and why this one.** Moving the gate and the contain line alone cannot do it: the
follower must miss the first bell (0.94 gates today) while the first-timer rings at one to two gates
(5.55 today), and no single gate puts both there. Capping Series B leaves the first-timer at 2.4
gates after Series A alone. The square is the cause, so it goes: **one ticket price** (r32: $80, set
where the careful park, which keeps its Series B in the bank, rings at about the gate), so appeal
brings guests and does not also raise every ticket. Two numbers follow from it: a **third look at the
same animal adds nothing and a second a quarter** (r24), or a $2M platform would still add a fixed
share of guests however many stood at one pen; and the **guest cap rises to 8,000** (r31), or with
one price it would be the ceiling of every large park's value and the most dangerous park would be
worth the same as a first-timer's. The gate stays at $355M; the contain line moves to $1,000M,
measured below.

## Round three, round by round, against the owner's two sentences

The owner's two sentences: "an IPO mechanic where you're incentivized to build the most dangerous
park you can survive", and "then you get to decide contain vs escape; only if you did well at the
first part". Measured on lane/economy e472023 with `pnpm play:node arc all 1 30 3` (30 seeds, the
night on the skilled profile; before: 9f6c27d, the round's start, the same command with `noNight`).
Gates are the first bell over the IPO gate ($355M); the contain offer is a first bell at or over the
contain line ($1,000M); the largest move is the largest change one ordinary builder command made to
the value shown, in gates (a walk finished while the gauge showed it pending is announced, not
ordinary); minutes are builder clicks at 3 a minute, plus the console, plus the cards.

| Player | First bell, gates (p10 to p90) | Outcomes | Contain offered | Largest move (max) | Minutes | Night endings |
|---|---|---|---|---|---|---|
| advisor's follower, before | 0.94 (0.88 to 0.94) | 29 bridge then public, 1 public | 0 of 30 | 0.55 (0.64) | 18.2 | |
| advisor's follower, after | 0.88 (0.71 to 0.96) | 29 bridge then public, 1 public | 0 of 30 | 0.40 (0.70) | 16.8 | 22 escape, 8 never end |
| first-timer, before | 5.55 (4.81 to 6.47) | 30 public | 30 of 30 | 0.74 (0.93) | 30.3 | |
| first-timer linear, after | 2.34 (1.79 to 2.83) | 30 public | 3 of 30 | 0.39 (1.15, a removal) | 22.3 | 29 escape, 1 never ends |
| first-timer sprawling, after | 2.36 (1.76 to 2.73) | 30 public | 1 of 30 | 0.40 (1.27, a removal) | 24.3 | 30 escape |
| careful, before | 1.11 (1.04 to 1.18) | 28 public, 1 bridge then public, 1 sold | 0 of 30 | 0.65 (0.82) | 34.0 | |
| careful, after | 0.99 (0.88 to 1.10) | 13 public, 9 bridge then public, 8 sold | 0 of 30 | 0.58 (0.72) | 37.2 | 30 escape |
| twist-aware, before | 7.35 (6.74 to 8.31) | 30 public | 30 of 30 | 0.91 (1.08) | 41.7 | |
| twist-aware, after | 3.32 (2.70 to 3.86) | 30 public | 24 of 30 | 0.37 (0.44) | 39.4 | 29 escape, 1 never ends |
| thrill seeker, before | 9.36 (8.17 to 9.93) | 30 public | 30 of 30 | 0.94 (1.07) | 47.8 | |
| thrill seeker, after | 4.05 (3.38 to 4.50) | 30 public | 28 of 30 | 0.40 (0.52) | 42.3 | 24 escape, 5 contain, 1 never ends |

**The seed act and demo day.** Unchanged: the demo animal earns the Series A raise by its demo
moment. Its viewing point is now worth seeing in the builder too: at Series A's start the nearest
platform at the demo stegosaurus's fence shows +$9.8M "walk done" (the builder's frame showed
-$6.2M on trunk; src/core/ratings/firstView.test.ts). A platform on the far side, whose path is long
enough to drag (r27), still loses, and now says "long walk". A lone gallimimus demo still shows
-$10.4M when first seen: a one-gallimimus park does not cover the $4M base running cost (r33), so
seeing it is worth only its cash. Not changed this round (see below).

**Series A.** The first sentence asks that danger pay. It does in the order the advisor gives:
raptors, then a diplodocus, each raise the value in the hand, with or without a tyrannosaur (R84:
raptors alone +$26M to +$36M, beside a tyrannosaur +$89M to +$100M, the diplodocus after them +$150M
to +$174M; they were -$12M and -$74M to -$131M). Two causes, both fixed where they started: the hand
for an unseen pen charged it with the running costs of the whole park while the demo pen waited for
its walk, and the park's fear counted two looks at one animal as two of its three scariest moments
(r28 now takes each species once). The advisor leads to two thirds of the gate and says "That'll
open. The rest of the way to the IPO is yours." until the value shown reaches the gate, and only
then "That's an IPO number" (the builder's 16:07Z report heard it at $313.8M).

**The opening days and Series B.** One ticket price (R83, $88 now) took the square out of the value:
appeal brings guests and no longer also raises every ticket, a third look at one animal adds nothing
and a second a quarter, and the guest cap rose to 8,000 so the cap is not the ceiling of every large
park. Series B (a year of profit, after day 3) now buys a park about a fifth larger, not one 2.75 times
larger: the first-timer's first bell fell from 5.55 gates to 2.34, the thrill seeker's from 9.36 to
4.05, and the order of players is the order of danger: thrill seeker 4.05, twist-aware 3.32,
first-timer 2.34, careful 0.99, follower 0.88.

**The week's sirens (R86).** Every siren now costs something whichever button is pressed: a far
station costs guests hurt (an incident, -10% of the value), lethal costs the animal (2% of the value
and half its price), and stun sends the station's member, injured 10%, 20% or 50% of the time by the
animal's strength, which is an incident too and a member missing from the night. "Nobody's in reach
yet" is gone. On the thrill park (`pnpm play:node sirens thrillSeeker 1 30 3`, at 1cc6409): about 3
sirens a run; always pressing the first button (the nearest station, stun) costs $51.9M and 0.3
members a siren; reading the buttons costs $37.7M and 0.1 members; the reader's bell is higher on 18
seeds of 30, equal on 4 and lower on 8 (the injury roll), $63M higher on average, and it keeps 0.7
more members for the night. The careful park, which stuns everything, pays for it: it lost about 11%
at the bell, and the ticket rose from $80 to $88 to bring it back to about the gate.

**Loops (R85).** Walking a cell again costs 0.15 thrill (r27b), so a spur's way back has a price, and
cells laid between two parts of a finished walk join them: the walk goes round instead of back. The
hand shows the join before the click ("no walking back", +$3M to +$10M for $0.6M of path), small
beside an animal and never needed to open. The scripted sprawling first-timer joins whenever the hand
shows a gain (one loop a run on all 30 seeds; 29 cells walked again at the bell against the linear
one's 33) and the linear one never does. What the loop costs it later: on seeds where it joins first,
the join can take the ground the next deck wanted, and its median first bell is the same as the
linear player's ($836M against $832M), not higher.

**The bell, and the first sentence.** Did the most dangerous park pay most? Yes, by a factor that a
player can follow: each step up in danger is worth about another gate (0.99, 2.34, 3.32, 4.05), not
the factor of 8 between the careful park and the thrill seeker before. No ordinary move changes the
value shown by more than about a quarter of the gate at the median (0.37 to 0.58), the largest single
moves being a whole pen taken back (up to 1.27 gates). A careful park can still miss: it misses the
first bell on 17 seeds of 30 and is sold on 8.

**The choice, and the second sentence.** The contain choice goes to those who did well at the first
part: the thrill seeker 28 of 30, the twist-aware player 24 of 30, the first-timer 3 of 30 and 1 of
30, the careful player and the follower never. The contain line is $1,000M (it was $930M when the
first-timer reached $1,969M); it sits between the first-timer's best seeds and the thrill seeker's
worst.

**Not met.** (1) The first-timer's first bell is 2.34 gates, over the brief's one to two: the careful
park and the first-timer move together (the first-timer spends Series B, the careful park banks it),
and the careful park has to ring at about the gate. (2) The first-timer's first half is 22 to 24
minutes on this clock, not 35 to 50; the proof lane's real stranger took 46 minutes to the cut on R78
trunk, so the clock's 3 clicks a minute is fast, but I have not changed it to fit. (3) The follower
misses the first bell (0.88) as R83 asks, and after the bridge 8 of its 30 nights never end: the night
replays the same death after "reloaded at the door" (first bad at R83's commit, deterministic; asked
of the gameplay lane with the repro). (4) The gallimimus demo above. A base running cost of $1M fixes
it (+$5.2M on first sight) but moves the first-timer to 2.69 gates and the contain offer to 10 of 30;
it wants its own calibration round.

## Round four: the week is the player's, and danger is a choice seen (R92 to R94)

The fourth stranger got through the first half in 48 actions and was never near failing: "nothing
asked me to choose between safe and dangerous", and "the six days were 13 minutes of watching a
bar with three sirens". Against the owner's two sentences ("the most dangerous park you can
survive"; "contain vs escape; only if you did well at the first part"), this round made the week
short unless something asks for the player, and made danger something the hand and the pen's card
show before the click. Measured on lane/economy 1f162c2 with `node tools/play-node.ts arc
careful,followerLinear,thrillSeeker,twistAware,firstTimerLinear,firstTimerSprawling,firstTimerGentle,firstTimerDaring 1 30 4 noNight`
(.audit/r4-arc-final-30.txt); before is round three's e472023 (the table above).

**The week (R93).** A day nothing asks the player about now begins by itself and lasts 10 seconds
at Play (it was 30, and waited for "Start day" every time). The clock stops only for a siren, for
Series B, and for the bell. Four days, not six: two of takings and sirens before the board pays
Series B, two after to show what it bought. Fewer would leave Series B paid after a single day, or
nothing after it; more add only waiting. The value never moves during the week without its cause
in a word (`ConsoleView.moves`: Series B, guests hurt, keeper hurt, animal shot). On this branch
nothing moves at "Open the park" (round three's one ruler); the move after Series B's day was its
money, and it is now said and shown as a moment (`ConsoleView.seriesB`: "$62M from the board. Build
with it before day 3."). The clock below is the console's game time at Play, plus 10 seconds for
each stop to read and click.

| The first-timer's week | Before (e472023) | After (1f162c2) |
|---|---|---|
| Days | 6 of 30 s | 4 of 10 s |
| Console minutes at Play, median (p10 to p90) | 3.0 (3.0 to 3.2) | 0.7 (0.7 to 0.8) |
| Stops: "Start day" clicks | 6 | 0 (one, after Series B) |
| Stops: sirens, median | 3 to 4 | 3 (1 to 4) |
| Stops: Series B, the bell | 1, 1 (Series B never shown) | 1 (shown as a moment), 1 |
| Clock at a person's pace | about 5 minutes | about 1.5 minutes; a quiet week about 1.2 |
| Value moves with no cause on screen | 2 (opening, after day 3) | 0 |

**Danger shown (R94).** A pen's chance a day to get out now comes from its animal's red bar,
menace, behind its fence: 2% times menace times 1, 0.5 or 0.25 for wire, electric or moat (r47). It
came from strength minus tier, so a stegosaurus got out as often as a velociraptor and a park of
plant-eaters met more sirens than the thrill seeker's: the bar a player chose by said nothing about
the week. The forced minimum is one siren, not two, so past the first the sirens are the park's own.
The game now shows, for each pen, its chance of getting out in the days ahead (`PenPlan.weekChance`,
the forced siren included for the likeliest pen) and what one breakout costs with the cheapest
button (`breakoutCostM`, R86); and, for the part in hand, what it risks beside what it adds
(`GhostView.risk`: the change in the week's expected breakout cost, and the pen's chance after the
click). The fourth stranger's park, replayed on seed 1 (`node .audit/tools/stranger.ts 1`): the
advisor's raptor shows "+$86.4M once seen" and an 81% chance this week; its platform adds $105.8M
and $15.2M of expected cost; the diplodocus 4%; the tyrannosaur 71%; the first station takes $27.0M
of risk off; the whole park carries $43M of expected breakout cost for the week, on $642M. The animal's bars say once what they are (`ANIMAL_BARS`: Draws, Escapes).

Three first-timers who differ only in nerve (each a linear first-timer; seeds 1 to 30, first bell):

| Player | First bell, gates (p10 to p90) | Sirens in the week (p10 to p90) | What the sirens cost | Contain offered | Weeks with only the forced siren |
|---|---|---|---|---|---|
| every gentle choice (stegosaurus demo, plant-eaters for the advisor's animals) | 1.16 (1.08 to 1.29) | 1 (1 to 3) | $0M (p90 $50M) | 0 of 30 | 19 of 30 |
| the advisor's taste (raptors, then a diplodocus, then the hand) | 2.23 (1.78 to 2.60) | 3 (1 to 4) | $91M (p90 $194M) | 0 of 30 | 7 of 30 |
| every dangerous choice (dilophosaurus demo, the most menacing animal, menace weighed) | 2.89 (2.34 to 3.29) | 3 (1 to 4) | $104M (p90 $223M) | 16 of 30 | 7 of 30 |

What a player could say: the gentle park has the quietest week (no siren past the forced one on 19
seeds, its breakouts free at the median) and rings just past the gate; the advisor's park is worth
about twice as much and pays $91M for its sirens; the dangerous park is worth two thirds of a gate
more again, pays the most for it, and is the only first-timer offered contain (16 of 30). Each step
toward danger pays, and costs more in the week. (Two regressions of the demo path laid at Series A's
start were found and fixed on the way. At c7f7f66 the advisor stopped asking for its two animals
before the walk and the follower opened after one raptor: rule 110 now reads "before the player's
first viewing point", f73e05c. And the followers placed their first pens as beside a finished walk,
packed by the visitor center, so the sprawling first-timer's spurs ended too far apart to join (2 of
30 seeds made a loop, against 30 of 30 before): their first pens again go by the visitor center
keeping a way out, and a join between two spurs' tips re-orders the stops to follow the path, which
the walk had refused as "not joined", 1f162c2, src/core/park/joinOrder.test.ts.) The plan players keep their order: thrill seeker 3.76 (contain 29 of 30),
twist-aware 3.12 (24 of 30).

**The stranger's numbers.** The raptor in hand: "-$13.0M once seen for $14.0M" on trunk, +$113.7M
here; the builder lane is asked to draw one number ("+$113.7M once seen") and drop "for". The
feeding deck at the diplodocus: +$173.0M for $4.2M on trunk (half the gate in one click), from the
ticket that rose with appeal; here a deck at an already seen diplodocus is +$11M for $5M (seed 5),
and the best moves at the opening on seeds 1 to 5 are a new plant-eater or a first deck, +$25M to
+$88M (0.07 to 0.25 gates): no one click is the game. The lone gallimimus's first view: -$10.4M,
then +$5.2M once the base running cost was $1M, not $4M; since the builder lane's 22:43Z ask the demo
platform's path is laid as Series A opens, so the demo pen is seen from Series A's first frame
($120.1M on seed 1, nothing out of sight) and there is no first-view click left to read as a loss. The pens
are numbered 01, 02, 03 in the order placed (they shared one counter with every viewing point). The
strongpoint that read "-$40.1M price" for $6M now names the drill as its cause, when it costs more
than its price.

**R92.** The ticket went back to $80 (from $88): with four days, gentler plant-eaters and the demo
seen from Series A's start, the careful park rang at 1.08 and the first-timer at 2.76 at $88.

| Player | First bell, gates (p10 to p90) | Outcomes | Contain offered |
|---|---|---|---|
| careful | 0.95 (0.84 to 1.06) | 9 public, 4 bridge then public, 17 sold | 0 of 30 |
| first-timer linear | 2.23 (1.78 to 2.60) | 30 public | 0 of 30 |
| first-timer sprawling | 2.23 (1.78 to 2.58), one loop each | 30 public | 1 of 30 |
| advisor's follower | 0.87 (0.78 to 0.96) | 3 public, 27 bridge then public | 0 of 30 |

Both targets hold without a further change to the ticket: careful at the gate, the first-timer under
two and a half at the median (its p90 is 2.60).

**Not met.** The careful park is at the gate but is sold after the bridge on 17 seeds of 30: it banks
Series B and its bridge round adds little, so a careful player who only just misses usually misses
twice. The advisor's first-timer is offered contain on no seed: contain stays with the daring
first-timer and the plan players. The first-timer's top tenth rings above two and a half gates. The nights of these parks were not run in this table (see the ready line for the gate's
batch).

## Round five: you get to decide contain vs escape (R97)

"Yeah then you get to decide contain vs escape; only if you did well at the first part." The
brief's premise was that contain, at 100% against 35%, is always the right choice for a skilled player
who is offered it. Measured, it is not, but for a reason no card showed. Measured on lane/economy
00f77af (night rules as on trunk 86aa560) with `node tools/play-node.ts choice all 1 30 4`
(.audit/r5-choice-before.json; prices applied by `.audit/tools/price.ts`). Every scripted player and
both profiles played the night. At the first arrival at the strongpoint with contain offered, the
night was played on both ways from the same state: the choice the player made, then the other one.
The scripted rule (gameplay's) contains with a member alive and a flare, and only when the persona's
plan says contain (the thrill seeker). Five nights did not end within 90 minutes and are left out
(asks/gameplay.md, 2026-12-18).

**Who finishes a contain.** The headline waits at its pen and strikes as you come within 3 cells, and a
flare carries 12 m, so each member on the contain walk is one strike.

| At the strongpoint with | Arrivals | Contain finished | Deaths while containing, mean | Contain pays against escape, mean: r94 | R97 |
|---|---|---|---|---|---|
| three or more of the detail | 6 | 6 | 1.5 | x2.43 | x1.55 |
| two | 33 | 18 | 1.7 | x2.10 | x1.26 |
| one | 38 | 3 | 1.0 | x0.84 | x0.25 |
| nobody | 60 | 0 | (gives up) | x1.00 | x0.20 |

Under r94 the rules already punished a contain with one member, because a failed contain cost its
deaths. A player with two or more members, though, gained twice the escape and more, so for them the
card was a formality. It said nothing of the risk either: a failed contain paid the escape less 10
points a death.

**R97's three numbers** (FOUNDER_SHARE, src/core/data/breach.ts; the share is computed in
src/core/ratings/stakes.ts):
- **Escape pays 45%** for certain (was 35%). Against the whole value of a finished contain, this
  narrows the gain with two members to 1.26 times the escape, and with three or more to 1.55. At 50%
  it would be 1.09, too thin to be worth a member. At 35% it is 2.10, a formality.
- **A death while containing costs 20 points**, twice the 10 points a death costs on the way out
  (`containDeathTimes` 2, the ruling's word). A finished contain usually costs one or two members, so
  its real pay is 60% to 80%, not the 100% shown for "nobody else lost".
- **A failed contain pays 30%**, 15 points under the escape refused, less its deaths, with no floor,
  so it stays under that escape when the escape is at its 5% floor.

"Fails" and "while containing" are read from what the rules record. A contain counts as tried when
it ended in contain, when the headline is left in its contain phase (you walked back with nobody),
or when a death came after the strongpoint's save (you reloaded there from the contain walk). The
deaths while containing are the ones after the last save (`nightFacts`, src/core/breach/ending.ts).
Against the exact facts the measuring tool saw, the card's share agrees on 246 of 254 ended nights
(.audit/r5-choice-after.json). The 8 that differ are all a lone member lost on the contain walk
before a walk back, where the card counts that death once (10 points too generous). The exact fact,
the tick contain was chosen, is asked of the gameplay lane.

**The choice before and after**, the same nights (play does not depend on the prices). The last
column is a player who reads the card and contains only with two or more of the detail:

| Player, profile | Offered | Two or more at arrival | Took contain | Finished | Paid as played, median $M (r94 / R97) | The other choice would have paid (r94 / R97) | Wrong choice (r94 / R97) | Wrong if contains with two or more only (r94 / R97) |
|---|---|---|---|---|---|---|---|---|
| thrill seeker, skilled | 28 of 29 | 9 | 21 | 7 | 199 / 162 | 313 / 425 | 14 / 14 of 28 | 4 / 4 |
| thrill seeker, first-timer | 29 of 30 | 1 | 5 | 1 | 70 / 74 | 70 / 0 | 1 / 4 of 29 | 0 / 0 |
| twist-aware, skilled | 25 of 30 | 9 | 0 | 0 | 173 / 288 | 58 / 0 | 5 / 5 of 25 | 4 / 4 |
| twist-aware, first-timer | 25 of 30 | 7 | 0 | 0 | 58 / 155 | 58 / 0 | 4 / 4 of 25 | 6 / 7 |
| daring first-timer's park, skilled | 15 of 29 | 7 | 0 | 0 | 255 / 357 | 62 / 0 | 5 / 5 of 15 | 2 / 2 |
| daring first-timer's park, first-timer | 15 of 28 | 6 | 0 | 0 | 58 / 153 | 58 / 0 | 5 / 5 of 15 | 1 / 1 |
| careful, gentle, the advisor's first-timer, both followers | 0 of 30 each | | | | | | | |

The thrill seeker's skilled player takes contain 21 times, mostly with one member, and loses money
on 14 of them under either price. Under R97 the loss is larger: its median falls from $199M to $162M,
and the escape it refused would have paid $425M. A player who reads the card and contains only with
two or more members chooses wrong on 4 of 28: the two-member contains that failed. That is the
gamble. When finished, a contain takes 1.4 to 1.7 minutes after the arrival (median). The night to
the strongpoint takes 17.6 to 26.0 minutes.

**The card** (`FirstPersonView.hud.prompt.stakes`, `ContainStakes` in src/contract/view.ts): three sums
in $M of the founder's share, counted with the deaths so far and none after: `escapeM` (escape now),
`containM` (contain, finished), `failM` (contain, failed). Each is present only on the choice when
contain is offered. After a reload at the strongpoint from a contain that went wrong, `escapeM` is
what that failed contain pays. Example, thrill seeker seed 9, skilled, IPO $1,455M, one death on the
way, two of the detail: escape $509M, contain $1,310M, fails $291M. That night the contain was
finished with one more death and paid $1,019M (70%). Asked of look in asks/look.md.

**Who gets the choice (step 4).** "Did well" stays the IPO valuation at the bell against the contain
line ($1,000M). That valuation is the danger built, less what the week cost in guests hurt, keepers
hurt and animals shot. Offered over seeds 1 to 30: the thrill seeker 29, twist-aware 25, the daring
first-timer 16, and the gentle first-timer, the advisor's first-timer, the careful park and the
followers 0. The daring first-timer builds past the advisor's taste and is offered the choice 16
times in 30, which is about half, so the line stays where it is. It is not moved for the advisor's
follower.

**Sirens a few seconds apart (step 5).** With 10-second days the rolled times put one siren right
after another. Over seeds 1 to 30 (`pnpm play:node arc ... noNight`, .audit/r5-arc-before-30.txt),
the shortest gap on the day's running clock was 0.0 s (thrill seeker, twist-aware, daring
first-timer), and 41 of 250 gaps were under 3 s. A siren now comes at least 3 s of running clock after
the one before it and after the day's start (`OPERATIONS.sirenQuietSeconds`), so a day's end does not
break the rule either. A day holds three at that spacing. The careful park's shortest gap after the
change: 3.0 s (.audit/r5-arc-careful-bridge2.txt).

**The bridge round (step 5).** The careful park was sold after the bridge on 17 of 30 seeds because its
scripted plan was all built in Series A and it spent $0 of the bridge. The advisor's follower, which
rings lower (0.87 gates), spends $26M of its bridge where the advisor points and goes public on 27 of
27. The bridge rule was never the problem. The careful plan now spends the bridge by the advisor's
line with its own taste, plant-eaters only: $55M (its banked Series B and the bridge's $20M), and goes
public after the bridge on 21 of 21, at 1.74 gates (p10 1.55, p90 2.01). What a bridge buys is the
week's second chance to build. But money banked at the first bell counts at face value, and the same
money spent on animals grows about threefold. So a careful player who just misses ends well above
one who just makes it. That is a property of Series B banked, not of the bridge.

**Not met.** One member cannot finish a contain (3 of 38), so contain belongs to the player who kept
two of the detail. Whether one should be enough is the gameplay lane's to decide. The scripted thrill
seeker still contains with one member and loses (gameplay's bot). Five nights never ended: a
contain-walk death loop (thrill seeker seed 27, 543 deaths in 90 minutes) and four first-timer parks
that never reach the strongpoint. These parks are not in `batch all`. The card's share is approximate
in one case (above) until the choice's tick is recorded.

## Round six: the bridge costs the founder, one number for a round (rules 58, 59a)

"Probably like an IPO mechanic where you're incentivized to build the most dangerous park you can
survive." Round five left that false in one place: a careful player who just missed the first bell
and built with the bridge ended well ahead of one who just made it. That pays a player to be less
dangerous and miss on purpose. The coordinator's ruling for this round (reversible): the bridge is a
second chance that costs the founder, never a better road. For the same park, going public at the
first bell ends at least as well for the founder as missing it and going public after the bridge.

**How it is measured.** `node tools/play-node.ts bridge <players> 1 30 2 <out.json>` plays each park
to its first bell. A park that went public there is also played on through a forced bridge from that
same bell (the bell answered as a miss, the bridge round paid, three more days, the bell again). A
park that missed is compared with the gate it missed, the least a park that just made it is paid. The
founder's end is the IPO valuation times the stake the founder holds (before the night's share, which
multiplies both roads alike). Before: lane/economy 6555f3a (trunk's rules), .audit/r6-bridge-before.*.
After: 0dbfda9 and the stake, .audit/r6-bridge-face.* (the bridge's valuations do not depend on the
stake, so one run gives both stakes).

**The mechanism.** The bridge round's investors take 55% of the founder's stake for its $20M
(`FUNDING.bridgeStakeShare`). It shows on screens that exist: the bridge card says "A $20M bridge round
for 55% of your stake, and 3 more days."; the ending card's "You keep N% of the company" and the
strongpoint's three numbers are of the stake the founder still holds. The binding park is careful seed
22, whose bridge ends at 2.18 times the gate it missed, so the stake must be at least 54.2%. 55% is
the round number above it.

| Player | Seeds | Missed the first bell, before / after | First bell in gates (median, a miss counted at the gate), before / after | Founder through the bridge in gates, before | after | Bridge ahead of the first bell, before | after | Worst bridge / first, before | after |
|---|---|---|---|---|---|---|---|---|---|
| careful | 30 | 21 / 19 | 1.00 / 1.00 | 1.81 | 0.83 | 30 | 0 | 2.18 | 0.98 |
| firstTimerLinear | 30 | 0 / 0 | 2.23 / 2.23 | 2.07 | 0.94 | 8 | 0 | 1.02 | 0.46 |
| firstTimerDaring | 30 | 0 / 0 | 2.89 / 2.89 | 2.65 | 1.20 | 5 | 0 | 1.05 | 0.47 |
| firstTimerGentle | 30 | 0 / 0 | 1.16 / 1.18 | 1.34 | 0.60 | 29 | 0 | 1.94 | 0.86 |
| followerLinear | 30 | 27 / 27 | 1.00 / 1.00 | 1.29 | 0.58 | 30 | 0 | 1.80 | 0.80 |
| thrillSeeker | 30 | 0 / 0 | 3.76 / 3.76 | 3.52 | 1.58 | 16 | 0 | 1.06 | 0.48 |
| twistAware | 30 | 0 / 0 | 3.12 / 3.12 | 2.87 | 1.29 | 1 | 0 | 1.00 | 0.45 |

What the stake leaves. Every player of seven on seeds 1 to 30 (210 parks) ends at least as well
public at the first bell, and so do careful, the gentle first-timer and the advisor's follower on
seeds 31 to 60 (90 parks, worst 0.94; .audit/r6-bridge-31.txt). Careful, the binding case, is close to
even on its best seeds (0.98), so missing on purpose is never paid. The bridge is now dear for a park
that misses for real: the advisor's follower, which misses its first bell on 27 of 30 seeds, ends at
0.58 gates of the founder's stake where it ended at 1.29. That is what "a second chance that costs"
means, and it puts the follower's miss on the advisor (below).

**One event, one number (rule 58).** At Series B the builder saw the board's $35.6M on the card and
the value move +$31.4M. The cause was the bell, not the screen: the IPO valuation took each incident's
10%, each kill's 2%, the drill's loss and the seat's share of the whole rating valuation, cash
included, so money in the bank was shrunk by the week's events, against rule 8. Now cash counts at
face value at the bell too: the shares are of the park less its cash, and the valuation never falls
below its cash. So a round's money moves the value by exactly its amount. The one number the player
is shown for a round's money is that amount: `ConsoleView.seriesB.amountM`, and the Series B entry of
`ConsoleView.moves` is the same field (`weekMoves`), so the card and the value bar cannot disagree.
The advisor's two lines write it the way the screens write money ($35.6M). A test plays careful seed 1
to Series B, adds a guests-hurt siren answered with lethal rounds, and checks that the value moves by
exactly the board's money (src/core/acts/seriesB.test.ts). The careful park's first bell rose from
0.95 to 0.99 gates (median), since its banked Series B is no longer drilled; the follower's from
0.87 to 0.89; the first-timers' by under 0.01.

**Contain reads the fact (R97).** `nightFacts` uses `BreachState.containFrom` (gameplay's, on trunk):
contain was tried when the rules recorded the tick, and every death from that tick on is a death
while containing. Regression test: a lone member lost on the contain walk before a walk back and a
later save (src/core/ratings/stakes.test.ts).
Measured with `node tools/play-node.ts choice thrillSeeker,twistAware,firstTimerDaring 1 30 2`
(.audit/r6-choice.json; compared by .audit/tools/agree.py): the ending card's share agrees with the
night's exact facts on 262 of 262 ended nights, 91 of them with contain tried. In round five the
guess agreed on 246 of 254; the 8 that differed were a lone member lost before a walk back, counted
once and 10 points too generous. Nine of the daring first-timer's 60 nights did not end within the
cap (asks/gameplay.md, 05:55Z).

**The builder's two small asks.** The console says "Guests in. Watch the pens." on the first day only;
a quiet day after it says nothing. The day guests loved shows its figure in $M like every other sum:
the moment's share of a year at the gate (`DayReport.moved.unit` 'millions'), since a day's share in
$M rounds to $0.0M.

**Said, not fixed.** The choice card shows contain as if nobody else is lost, while each death while
containing costs 20 points; whether it needs a fourth mark is the look lane's and the owner's
(asks/look.md, 04:45Z). With one member a contain is finished 3 times in 38; whether one member can
finish one is the gameplay lane's (asks/gameplay.md, 04:45Z).

**Not met.** The advisor's follower misses its first bell on 27 of 30 seeds while doing what the
advisor says, and the bridge now costs it more than half its stake. The advisor aims Series A at two
thirds of the gate and leaves the rest to the player (R75); a follower who takes no more than the
advice rings at 0.89 gates. That is the advisor's aim, not the bridge's price, and is left for a later
round.

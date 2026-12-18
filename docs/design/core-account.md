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
1/2/3), puts a platform on every seen pen's front, walks the path and the lane as one tour from the
visitor center's door (the order means nothing; the night has no lane yet, so the lane is walked
like the path), maps control room, shelter and stations to the old one-cell buildings on the cell
beside each door, and supplies a command center and strongpoint on the free cell nearest the gate
when the park has none (any park before the licence). `cutAt` then adds the stations the old
regulation wants, values the park as the bell would and starts the breach. The test door's
reference parks need a scripted builder and a seed: `tools/core-cut.ts` writes any player's park at
the cut as JSON, and `nightOf(park, seed)` gives its night. The old valuation calls most of these
parks sold (it scores the walk's order, which no longer means anything).

## How it was measured

`node tools/core-table.ts --seeds 1-200 --jobs 4` plays 200 map seeds with each scripted player
(about 20 s on the worker, 30 to 90 s here) and prints the table. `--goals 0.9` and `1.1` scale
every demand for the engineer's cliff. Stuck is measured apart from the player: a build phase where
the demand is unmet, the player made no click, and no click the cash can pay (a pen, a move, a sale
and its replacement) would add guests (`sensibleClick`). Seeds 201 to 400 were run once, at the end,
after the last change to the rules or numbers (cd4b92b1).

## The targets

Seeds 1 to 200, at 16731b72 (the last change to rules or numbers was cd4b92b1; 16731b72 moved an
even side's gates to its higher middle for the art, a geometry fix, and both seed sets were run
again on it without any change after):

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| first deadline: Seed / A / B / licence / headline / IPO | 99 / 95 / 66 / 81 / 65 / 79 | 99 / 98 / 100 / 97 / 96 / 95 | 99 / 98 / 83 / 80 / 57 / 43 | follower 60-80 from B on but the licence (81); optimiser 85-95 at the IPO only, over elsewhere |
| all rounds | 81% | 97% | 76% | |
| stuck at most 5% of build phases | 5.1% (105 of 2058) | 5.4% (72 of 1344) | 1.3% (30 of 2240) | careful yes; follower and optimiser just over |
| three-star pens, optimiser over follower by 15 points | 58% | 85% | 69% | yes (27 points) |
| cliff: missed rounds at goals x0.9 / x1 / x1.1 move by under 1 | 0.41 / 1.16 / 2.60 | 0.05 / 0.17 / 0.66 | 0.46 / 1.42 / 2.72 | optimiser yes; follower (+1.44) and careful (+1.30) no |

Held-out seeds 201 to 400 (first run at cd4b92b1, once; again at 16731b72 for the geometry fix):

| target | follower | optimiser | careful | met |
|---|---|---|---|---|
| first deadline: Seed / A / B / licence / headline / IPO | 99 / 95 / 67 / 83 / 67 / 74 | 100 / 99 / 99 / 98 / 93 / 95 | 100 / 99 / 84 / 74 / 55 / 48 | as above |
| stuck | 4.3% (89 of 2088) | 3.2% (43 of 1343) | 0.6% (13 of 2234) | yes |
| three-star pens | 58% | 85% | 71% | yes (27 points) |
| cliff x0.9 / x1 / x1.1 | 0.29 / 1.16 / 2.48 | 0.01 / 0.17 / 0.82 | 0.51 / 1.42 / 2.60 | optimiser yes, the others no |

At cd4b92b1 (the first held-out run) the numbers were within a few points of these: follower
82%/83% of first deadlines on 1-200/201-400, optimiser 96%/97%, careful 78%/79%; stuck 5.4%/5.6%
follower, 4.9%/4.0% optimiser; three stars 58 vs 86 and 59 vs 85.

## What limits each number

- Seed and Series A are met by nearly every player because the first two rounds teach: Seed asks
  two pens, Series A a yard and two or three more, and a site that cannot hold them is a map the
  gate rule should not have chosen (the 1 to 2% that miss). Their demands could be raised to bite;
  I left them as the onboarding.
- The follower's later rounds are limited by land and by what the advisor names: once it has filled
  the parcel with what the advisor named first, nothing fits, and the sale-and-replace it is offered
  rarely pays. That is also where its stuck phases are (the headline and the IPO hold 78 of its 105):
  a missed round repeats its stuck phase through the bridge's days.
- The optimiser is limited by the parcel size in the headline and IPO rounds (the T. rex needs 5 by 5
  and its Act sections); in Series B it has slack, hence 99%.
- The careful player is limited by cash in the licence and the IPO: moats, spare stations and a
  second armoury.
- The cliff fails for the follower and the careful player because a deterministic player's guests
  sit in a narrow band (Series B's first day at cd4b92b1: follower 904 to 1114 between the 10th
  and 90th percentile), so a 10% higher demand crosses most of the band at once. The bridge does not catch
  it: the follower's limit is land, and two more days add takings, not room. Tried and not enough:
  a gentler bridge (more of the next grant kept), three-day rounds, and the bridge opening two (and
  four) columns of the next parcel early (kept at two: it moved the follower's stuck from 7% to 5%,
  not the cliff).
- Breakouts are about one or two a game; stun is always the cheaper answer at these guesses, so no
  scripted player ever answers lethal. The bill is small next to takings.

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
12. The advisor names only a need some click can meet now, and says 'save' when an animal fits but
    no spot is within the cash (found by playing: the follower idled a fifth of its phases).

## Constants still guesses

The ticket ($0.012M a guest a day), the bill ($1M and $0.15M a step, at most $6M), menace and
reach per species, fence risk and the moat's view, the scene tags, the yard's, station's, control
room's and shelter's prices and upkeep, the armoury's price, the bridge (2 days, $10M, 80% of the
next grant, 2 columns), the round table's grants, demands, days and parcels (tuned on seeds 1 to
200, not derived), stun's 1.5 and lethal's quarter.

## A first-timer's first two rounds (the follower, seed 1)

1. Seed opens: the founders want 100 guests a day by day 2; $25M, columns 0 to 13 open.
2. The advisor names the triceratops; the hand shows it west of the gate facing south: $10.2M with its path, +68 guests.
3. Next it names the stegosaurus (fewest of, best crowd): facing west beside the first, $9.0M, +60: 128.
4. Day 1 ends: 128 of 100, met. Series A opens: the Animal Welfare Board wants 440 by day 3; $35M; the two pens' lanes lay themselves from the lab.
5. A pen lacks the bowl (its back is beyond the lab's reach): the advisor names a yard, $6M; the pen is Kept, +45: 224.
6. It names the diplodocus: facing west, $18.9M with path and lane, +196: 420.
7. Then the gallimimus, $8.4M, +84: 504.
8. Day 2 ends: 504 of 440, met. Series B opens with the hunters and guests' sight.

## What was not reached

The screens' word tables (R118 (1) puts them with the screen), the night reading the lane and the
yards directly (gameplay's 07:50Z shape: `cutOf` has them), a test door reference park built by the
new players (the conversion is ready; the choice of seed and player is the builder's), and an
answer policy that ever picks lethal.

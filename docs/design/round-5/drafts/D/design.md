# Round 5, seat D: the rent gradient

Seat D, written 2026-12-19 from the brief's seat line: start from land and money. The owner's words
this answers: "So you get the land away from town super cheap (it's less desirable) to kinda help you
bootstrap your way up." Numbers carry a label: (sim) is measured by `sim.mjs` beside this file on
seeds 1 to 20; (research) is read from `../../research/`; (guess) is mine to tune.

## The idea in one sentence

The island is a price map between two poles, the town that sells day trippers and dear land and
the airstrip you build that brings rich guests to cheap land, and each zone's best setting follows
from how far it sits from each.

## The first hour on the island, for a first-timer, in the order met

Times are the end of each month for the sim's first-timer on seed 1 (sim; each act's seconds are
guesses). The assistant's lines are written out with their words counted. He speaks once per new
thing, in this order. Seed 1's first-timer did one thing out of order: raptors before prey.

1. **Landing, 0:00.** The island map: eight zones by four, the town far west, the boat at the beach.
   Each wild zone shows its price. A1, 28 words: "This is the landing. Land is cheap out here and
   dear near the town. Rich guests fly in, so the strip goes first. Put it on the beach."
2. **The pens, 0:30.** The zoo's crates sit on the strip. A2, 15 words: "Our pens came on the boat.
   Buy the zone next door and lock it down."
3. **Beds, 1:30.** A3, 13 words: "Guests sleep in a resort. Build it beside what they come to see."
   Month 0 ends at 5:50 with 27 guests staying (sim).
4. **The safari, 6:00.** A4, 17 words: "A safari is what they fly for. Buy the grass next door and set
   it to tours." Then A5, 12 words: "Seed the prey first. Press + on the zone's sign for
   gallimimus." The sign shows plants 40, prey 20, raptors 0, and "feeds 8".
5. **The control room, 8:00.** A6, 16 words: "The council counts no guest until we have a control
   room. Put it by the safari." It comes with the hatchery: one raptor a month into its pens.
6. **Raptors out, 10:00.** A7, 15 words: "The grass is full. Truck the raptors over from their
   pens and switch them on." The zoo's six run. A8, 16 words: "Every zone with guests needs a security station
   within one zone. The council counts nobody else." The first ask of 40 is met in month 2, at 11:40.
7. **The shelter, 13:00.** A9, 16 words: "Build a shelter beside the control room. From month six
   the council counts nobody without one."
8. **Growing, 14:00 to 18:00.** More grass joins the safari. Zones of one setting that touch share one
   herd and one sign.
9. **The red arrow, 18:00 (month 5).** The prey arrow turns red. A10, 21 words: "Red arrow: the raptors eat more
   than the prey can breed. Set a keep mark at the number on the sign." The first-timer loses two
   minutes here (guess).
10. **The VIP party, 21:00 (month 8).** A11, 16 words: "A VIP party has landed. They will pay well to
    see ten raptors on one safari."
11. **A hunt, 23:00 (month 9).** A12, 20 words: "Raptors over the mark go to market at half price. Hunters pay
    four times that. Forest makes a good hunt." A lodge in the forest takes the surplus.
12. **Roam, 28:00 (month 12).** A13, 20 words: "The town's day trippers like herds they can walk among. Roam pays
    near the town, once the people have sold."
13. **The second ask, 29:00 (month 12).** Missed at 72 of 150 on seed 1 (sim). A14, 18 words: "We
    missed the council's number. That is three million a month until we meet it. More beds help."
14. **The Ice Age letter, 31:00 (month 14).** A15, 25 words: "A letter from the Ice Age people. They
    will buy three hills zones side by side for their mammoths. You pick the hills. They pay."
15. **The cut, 33:00 (month 15).** The second hills click is the cut. Nothing warns of it. The threat
    meter reads low, as it always does.

## Numbered rules

1. **The grid.** 8 zones by 4 (guess). The town is column 0, row 1; the landing is column 6, row 3
   (owner: "3/4 of the way across"). A zone is 15 by 20 cells, half the night's 30 by 20 site
   (research: night/README).
2. **People.** Households by steps from the town (a corner counts as one step): 400 in the town,
   then 30, 16, 8, 4, 2, 0, 0 (guess).
3. **Buying.** The landing's zone is yours on arrival. A zone costs its clearing plus $1M a
   household (guess). You may buy a zone that shares an edge with one you own. The town's grid costs $400M; buying it is the cheevo.
4. **Terrain.** Five kinds, seeded per map, with at least three hills in columns 3 and 4 (guess):

   | kind | clearing | plants | cover | sight on tours |
   |---|---|---|---|---|
   | beach | $1M | 10 | 1 | 1 |
   | grass | $2M | 40 | 2 | 1 |
   | forest | $3M | 30 | 6 | 0.5 |
   | wetland | $4M | 60 | 4 | 0.5 |
   | hills | $2M | 20 | 4 | 0.75 |

5. **Settings.** Each owned zone is locked down, tours, roam or hunt. Changing one costs $1M
   (guess). Each animal kind on a zone's sign has a switch: off, it stays in pens; on, it runs loose
   in the zone. A truck carries a pen's animals to another owned zone for $0.5M (guess).
6. **Neighbours.** Roam and hunt are barred on a zone that touches an unbought zone with people.
7. **Ranges.** Zones of one setting that share an edge are one range: one herd, one sign, one keep
   mark.
8. **The herd step**, each month, per range. Plants K, cover S, prey P, large L, raptors R:
   share = 1 − (P + 3L)/K; prey born = round(P × share × 0.5); large born = round(L × share / 6);
   eaten = the lesser of ceil(R/2) and P − S; fed = the lesser of R and 2 × eaten; R becomes
   fed + floor(fed/2). The sign shows "feeds N" with N = floor((K − 3L)/5). Removals come last.
9. **Plants.** $3M adds 20 to a zone's plants (guess).
10. **Draw.** Resort guests a zone draws each month: tours, sight × (3 per raptor + 1 per large +
    0.5 per prey) and 20 for a tyrannosaur; roam, 0.5 per prey and 2 per large; locked, 3 per pen;
    a kitchen at a resort, 5 (guess).
11. **The airstrip** is a zone, $10M and $2M a month (guess). A resort's 40 beds fill by its steps
    from the strip: all at 0 or 1, then 75%, 50%, 30%, 15%, 10% (guess). Guests sleep within one
    zone of what drew them.
12. **Pay** per guest a month: $0.15M for the bed, plus $0.25M on tours, $0.1M on roam, $0.05M at
    pens (guess).
13. **Day trippers** come from the town to pens (40 a pen) and roam herds (12 a plant-eater), halved
    for each step out, $0.03M each, with no beds (guess).
14. **Hunts.** 12 hunters a month come to the island, 6 per lodge. Each takes a raptor over a keep
    mark for $2M, or a prey over half the plants for $0.5M (guess).
15. **The market.** "+" takes from the hatchery first, then your own roam herd ($0.1M a truck), then
    buys an egg. Egg prices rise 3% per egg you buy and 2% a month as rivals buy (guess). Raptors
    over a keep mark that no hunter takes sell at half the egg price, 5% less per sale that month.
16. **Breakouts.** Each raptor on open ground has a 2% chance a month of a $2M bill, halved in the
    control room's zone and the eight around it (guess).
17. **Buildings.** Resort $12M; lodge $6M, 6 beds, hunt zones only; armoury $4M beside a lodge or
    station; station $3M; kitchen $3M; control room $4M, one only, with the hatchery (one raptor a
    month into two pens, up to 12); shelter $3M, one only, sharing an edge with the control room's
    zone (guess).
18. **The council's ask** (Tuvalu's lease). Guests staying a month count where the lease holds: a
    control room stands, a station or lodge is within one zone, and from month 6 a shelter stands.
    40 by month 6, 150 by month 12, 300 by month 20. Each month past a date costs $3M until met
    (guess).
19. **The Ice Age.** A letter at month 14, or sooner once the second ask is met (month 10 at the
    earliest). Its senders buy hills zones for you: the first anywhere, each next touching one
    before. It needs the control room. The cut is the click on the Nth Ice Age zone, N = 1 + one
    for a station in every guest zone + one for every pack held at or under its sign. If no click
    comes, the mammoths land six months after the letter and the cut comes then.
20. **The quest.** At month 8 the VIP party comes if you run a safari, the hunter if you do not.
    Three steps pay $5M, $12M, $40M (guess).

## Land

The grid is 8 by 4 zones of 15 by 20 cells. The town fills column 0, row 1. People thin out
eastward: a zone two steps from town holds 16 households and costs $18M on grass; a zone beside
the landing holds 0 or 2 and costs $1M to $6M. Buying out is the price of a zone near people, and it
opens roam and hunt next door (rule 6). Terrain sets what a zone is good for. Grass feeds the most
raptors a dollar and shows them best. Forest hides prey, so a hunt there lasts. Wetland feeds the
most but shows little. Hills are the Ice Age's ground. Beach is cheap and thin.

The map is the game because the two poles pull the other way. The airstrip makes beds pay near the
landing, where land is cheap. The town makes pens and roam herds pay near people, where land is
dear. In the sim every setting is the best use of some zone on all 20 maps (sim). Tours wins 310 of
600 zones, at a median 5 steps from town; locked wins 164 at 2; roam 86 at 2; hunt 40 at 2 (sim).

## A zone

- **Locked down** holds up to 10 pens, one kind each, $1M a pen. This is the owner's "small zoo
  that's themed to go with the area": the zoo's pens come off the boat into it. Pens draw resort
  guests and, near town, day trippers.
- **Tours** is the safari: a track the guests never leave. Raptors draw three times a large animal.
- **Roam** lets guests walk among plant-eaters. Its spare prey fill other zones' "+" by truck.
- **Hunt** needs a lodge. Hunters take the raptors over the keep mark and the prey over half the
  plants.
- **The switch per animal kind** (the owner's "toggle individual dinos on/off") moves a kind
  between pens and the open zone. The zoo's raptors start off, in pens, and go by truck.
- **The resort** is a building in any guest zone. It fills by its distance from the strip.

## The herd

Five numbers: plants, cover, prey, large, raptors. The month's step by hand, on one grass zone
(plants 40, cover 2) with prey 21 and raptors 8: share = 1 − 21/40 = 0.475; prey born =
round(21 × 0.475 × 0.5) = 5; eaten = the lesser of 4 and 19 = 4; fed = 8; raptors = 8 + 4 = 12.
A keep mark at 8 sends 4 to the hunters or the market. Prey = 21 + 5 − 4 = 22.

**The sign** sits over each range: plants, prey with an arrow, raptors with an arrow, and "feeds 8".
The prey arrow is red when raptors eat as many as are born. **Seeding prey first** works: the zoo's
six out in month 3 hold at 8 for good (sim). **The crash:** raptors first peak at 19, then fall to 6
by month 6; a pack left alone peaks at 36, then falls to 6 (sim). **The hold:** a keep mark at the
sign's number holds a pack. A crashed pack read from month 8 is back to 8 by month 24 (sim).
**Plants** add 20 to a zone. Large animals eat three prey's share of plants, and the sign's number
drops when you add them. **Hunts** take the surplus at $2M a raptor. **The restaurant** (a kitchen)
serves four prey a month from a range over half its plants. **Sales** take what no hunter does.

## Money and the objective

**One party, one number, three dates.** The Tuvalu council asks for guests staying a month: 40 by
month 6, 150 by month 12, 300 by month 20. A guest counts only where the lease holds (rule 18). A
player who is behind pays $3M a month and can: add beds near a safari (the fastest), join a zone to
the safari, plant it, or set a hunt (hunters count as guests). The island starts with the zoo's
cash and the round-4 grant (research: median $54.7M) and the zoo's pens as crates.

## The hunter's quest, and what a safari player meets instead

A player with no tours zone at month 8 meets the hunter, in the owner's words: "man, I sure would
pay a lot of money to mount one of these big ol' T-Rex heads on my lodge." He asks for a raptor
kill ($5M), then a large animal in a hunt with an armoury ($12M), then a tyrannosaur in a hunt
($40M). A safari player meets the VIP party instead: ten raptors in one safari range ($5M), six
large ($12M), then a tyrannosaur on tours beside an armoury ($40M). Both end with the tyrannosaur
on the island before the cut. The hunt never takes a named animal.

## The Act, the Ice Age, the cut, the morning after, going on

- **The Act** becomes the lease's conditions (rule 18): the control room, a station within a zone,
  the shelter. Guests outside them are not counted.
- **The Ice Age** comes as a letter (rule 19). The senders pay, so a poor park still gets there.
- **The cut** is the Nth click on an Ice Age zone. A park with stations everywhere and every pack
  held gets three clicks; a careless one gets one. Nothing on screen says so.
- **The morning after:** the island as it stood, less what the night killed. The council's third
  ask still stands. The mammoths land.
- **Going on:** land toward the town costs more each step. The last zones are the people's, and the
  town's grid at $400M is the cheevo.

## At night

The night is played across two zones: the control room's and the shelter's, which share an edge.
Each is 15 by 20 cells; side by side they are the generator's 30 by 20 site (research). A range
with a zone on the piece brings all its raptors (R149). The walk runs 1,800 m from the control
room's door to the shelter's helipad. Every part I add, as the proxy reads it:

| part | its day job | at night (proxy facts) |
|---|---|---|
| control room | halves breakouts around it; the lease | the walk's start; a station at 0 m |
| hatchery pens | free raptors for "+" | 12 raptors in wire pens, 24 m off the walk |
| tours range | the safari | pairs on open ground 6 to 66 m off the walk, 700 m frontage |
| hunt range | hunters | pairs in cover 12 to 132 m back, 500 m frontage |
| locked pens | the small zoo | raptors in wire pens, 24 m off the walk |
| station | the lease | a station 24 m off the walk, 450 m along its zone |
| armoury | the quest | the station's rack holds rifles |
| lodge | hunters' beds | a station |
| shelter | the lease's storm rule | the walk's end, at 1,800 m |
| large animals | draw; the quest | on the walk within 12 to 60 m |
| resort, kitchen, airstrip, Ice Age zone | guests, mammoths | nothing; the night adds nothing |

## The floor

Every park that clicks an Ice Age zone has a control room (rule 19), and every control room has
had the hatchery for most of a year. At the cut the hatchery holds 10 to 12 raptors in every one
of the 100 scripted games (sim). The zoo's six are switched on in the safari the control room
watches. The lowest piece in 100 games holds 12 raptors (first-timer, seed 4); the median is 28 to
59 by player (sim). A park under 20 still gets its night, shorter and quieter: the 12-raptor piece
costs a first-timer 0.18 men (sim, by the proxy). Only the bell could bring a cut with no control
room, and the bell never rang in 100 games (sim).

## How it is taught

The assistant says one line per new thing, in the order above, the month it first matters. No word
of the game's own is on screen before his line explains it. Coined words, each with the line that
explains it: **zone** (A1, shown as the grid), **locked down** (A2), **resort** (A3), **tours** (A4),
**the sign** and **feeds** (A5), **control room** and **hatchery** (A6), **switch** (A7), **station**
(A8), **shelter** (A9), **keep mark** and **red arrow** (A10), **VIP party** (A11), **hunt** and
**lodge** (A12), **roam** (A13), **the council's number** (A14), **Ice Age** (A15). Size marks are
Large and Colossal only.

## Storyboard: allocate, stock and change a zone

Every word and number on screen, counted as tokens.

| frame | what the stranger sees and does | words |
|---|---|---|
| 1 | The grid. Wild zones are grey with a price tag. Pointer over a grass zone. Tag: "$2M" | 1 |
| 2 | Click. A card: "Grass", "$2M", "Buy". Click Buy. | 3 |
| 3 | Four icons ring the zone: "Locked", "Tours", "Roam", "Hunt". Click Tours. | 4 |
| 4 | The zone turns sand-coloured with a track. The sign: a leaf "40", a gallimimus "0 +", a raptor "0 +", "feeds 8". | 7 |
| 5 | Click "+" by the gallimimus. Each click shows "$0.3M" and the count rises. Twenty clicks. | 1 |
| 6 | A month passes. The prey arrow turns green. On the pens' zone the raptors' card shows "off" and a truck. Drag the truck to the safari; its card there shows "on". | 2 |
| 7 | Click the zone's tours icon. The ring returns with "$1M" over each of the other three. Click Hunt. | 3 |
| 8 | The hunt ring needs a lodge: the card says "Lodge $6M". Click it. The zone turns forest-green. | 2 |

Tokens on screen in total: 23. The sim cannot test a stranger. Build step 2 below can.

## Kept, reworked, deleted

- Kept: the zoo, rounds 1 to 3, with its asks a day.
- Kept: the threat meter, all game, never warning.
- Kept: the night generator, 05's rules and its proxy targets.
- Reworked: the Act becomes the lease's conditions per zone.
- Reworked: the control room and stations move from the park's parcel to zone buildings.
- Reworked: the tyrannosaur moves from the headline round to the quest's last step.
- Deleted: the licence, the headline and IPO rounds (04's rounds 4 to 6) and their askers.
- Deleted: the bridge after a missed deadline in rounds 4 to 6; the council's fine replaces it.
- Deleted: the IPO's largest parcel and its number.
- New art: the zone grid with price tags; the sign; four setting icons; the hatchery; the shelter
  and helipad; the airstrip; a resort; a lodge; the Ice Age zone with fences and no mammoths yet.

## 06's decisions marked mine, one by one

1. The zoo is 04's first three rounds: stands.
2. The threat meter stays all game: stands.
3. Two towers sharing one animal lose nothing, two cost a quarter each: stands.
4. The move comes at the lease, with money and animals: stands; the pens come as crates.
5. The number is resort beds filled a month: stands, as guests staying a month where the lease
   holds, hunters included.
6. The Act becomes the lease's conditions, per zone: stands (rule 18).
7. The attack is at the Ice Age click: stands, refined to the Nth click, N set by security.
8. The night is the control room's zone and its neighbours, ending at the airstrip: **overturned.**
   It is the control room's zone and the shelter's, ending at the helipad. The generator takes one
   30 by 20 site, which is two zones, and the airstrip sits on the beach, often zones away.
9. The night adds nothing: stands. The hatchery's raptors hatch by day.
10. Tame-and-ride as a use of roam: **overturned** for this round. Roam's job on the map is the
    town's day trippers, and a ride is a second game the map does not need.
11. Rivals are text: stands, with egg prices rising 2% a month.

06's guesses I changed: the island is 8 by 4, because a first-timer owns 5 to 10 zones at the cut
(sim, median 8) and 32 leave room to go on; a zone is 15 by 20; a month runs 12 s on screen and about two minutes of play for a
first-timer (sim).

## My own decisions, for the owner

1. Two poles: the town for day trippers, the airstrip for beds.
2. The airstrip is a zone the player buys and places.
3. Roam and hunt are barred beside unbought people.
4. One plant-eater feeds two raptors a month, and the sign says "feeds" plants ÷ 5.
5. The control room comes with a hatchery. It is the floor.
6. The shelter is the lease's storm rule and the night's end.
7. The Ice Age's senders buy the hills, so money never stops the cut.
8. N = 1 + security, so care earns more day before the cut, unseen.
9. The council fines $3M a month past a date and never ends the game.
10. 12 hunters a month island-wide, so hunts stay small.

## Build order

Each step ends in a check that can fail and a game playable from the first screen to the last.

1. **The herd as a pure function** (rule 8), with the sim's four herd cases as tests. Check: a pack
   left alone must fall under a third of its peak. The game is unchanged: rounds 1 to 6 as built.
2. **The island map behind a flag**: grid, prices, buying, settings, signs, "+", the switch. Check:
   one stranger allocates, stocks and changes a zone with no instructions, or the step fails. The
   game is unchanged for players.
3. **Money on the island**: airstrip, resorts, guests, the council's asks, the fine. Check: the
   sim's bootstrap row (90% in pocket by month 3) replayed on the built rules. Still behind a flag.
4. **The lease and the night's piece**: control room, hatchery, stations, shelter, the piece handed
   to the generator. **Here the island replaces rounds 4 to 6.** The day before, a player finishes
   round 3, gets the licence round and plays on to IPO. The day after, round 3 ends with the lease
   letter, the move, and the island; the cut is the bell at month 20. Check: every scripted park
   has 12 or more raptors on its piece.
5. **The Ice Age letter and the click cut.** Check: cut by click in 95 of 100 scripted games.
6. **Hunts, roam, the market, kitchens, day trippers, the quest.** Check: every setting is the best
   use of some zone on 20 of 20 maps.
7. **The morning after and going on.** Check: the game runs from the night to month 40 with no
   error on all 100 scripted games.

## The sim

`node sim.mjs` in this folder, 0.3 s (measured). Five players on 20 seeds: the follower does what
the assistant says; the optimiser buys what pays back soonest; the careful player keeps a reserve
and sets keep marks at once; the neglectful player builds as told and never tends a herd; the
first-timer follows late, loses time on each new thing, and sets the keep mark two months late.
The night is `../../research/night/proxy.mjs` on each park's piece. Its final table:

```
thing    what                                                          target                       value                            
herd     prey first, sign read: raptors, months 6-24                   never under 6; ends at 8     8-8, ends 8                      met
herd     raptors first: raptors at month 6                             under half the peak          peak 19, then 6                  met
herd     pack left alone: peak, then month 12                          over twice 8; then a third   36, then 6                       met
herd     crashed, then the sign read from month 8: raptors at 24       back to 8                    8                                met
economy  first three zones bought 5 or more from town                  90% or more                  99%                              met
economy  far land bootstraps: in pocket by month 3, never broke to 8   90% or more                  93%                              met
economy  maps where each setting is the best use of some zone          20 of 20                     20 of 20                         met
economy  zones each wins (tours/hunt/roam/locked), median steps        each over 0                  310 at 5/40 at 2/86 at 2/164 at 2 met
economy  games using each setting at the cut (tours/hunt/roam/locked)  each in half or more         100% / 25% / 37% / 100%          MISSED
economy  safaris' share of takings to the cut, beds included           median under 60%             72 [36-90]%                      MISSED
economy  games where safaris are the largest source                    75% or more                  99%                              met
economy  takings by source, median share (%)                                                        tours 72, locked 10, quest 9, sale 3
economy  games that bought people out by the cut; households           half or more                 100%; 12                         met
cut      raptors on the night's piece: fol/opt/car/neg/first           20 or more (median)          38 / 59 / 36 / 30 / 28           met
cut      month of the cut, all five; cut by the bell                   12-22; bell 5 of 20 or fewer 14-15 [11-15]; 0 of 100          met
night    packs in reach: fol/opt/car/neg/first                         10-17; none under 6          15 / 22 / 14 / 12 / 12; 0        opt MISSED
night    men lost, skilled (mean), all five                            0-1                          0.0                              met
night    men lost, first-timer (mean): fol/opt/car/neg/first           1-2                          0.6 / 1.1 / 0.6 / 0.5 / 0.5      opt met
night    first nights lost of 100, first-timer: fol/opt/car/neg/first  20 or fewer                  1 / 3 / 1 / 1 / 1                met
night    proxy's targets met, of 9: fol/opt/car/neg/first                                           6 / 8 / 6 / 6 / 6
time     first-timer: island minutes, landing to the cut               30-50                        31 [28-34]                       met
time     first-timer: whole day game (zoo 24 + move 5 + island)        90 or fewer                  60 [57-63]                       met
time     first-timer: longest run of months with nothing to do        3 or fewer                   1 [0-5]                          met
time     first-timer: share of island minutes lost                     a third or less              23 [21-28]%                      met
```

The printout gives each player its own rows; this is the same table with the five players' rows
joined. Herd counts (prey/raptors) on one grass zone, months 0 to 12 (sim):

```
prey first, the zoo's 6 in month 3, sign read  10/0 14/0 19/0 21/8 22/8 23/8 24/8 25/8 26/8 27/8 27/8 27/8 27/8
raptors first, the zoo's 6 with the first prey 10/6 11/9 10/13 7/19 5/15 4/9 4/6 4/6 4/6 4/6 4/6 4/6 4/6
prey first, raptors in month 3, left alone     10/0 14/0 19/0 21/9 21/13 19/19 14/28 7/36 5/15 4/9 4/6 4/6 4/6
```

The first-timer, seed 1 (sim): month 0, strip, pens, resort; month 1, the safari, control room,
raptors out; month 2, first ask met; month 3, shelter; months 5 to 6, two more safari zones; month
8, the VIP; month 9, the keep mark and a hunt; month 12, the second ask missed; month 14, the
letter; month 15, the cut. Time lost (guess): 2.5 min learning the map, 1 min on a resort that
fills only beside its zone, 2 min on the red arrow, 1.5 min on the letter.

**How long, and where it sags.** The first-timer's island runs 31 minutes and the whole day game
60 (sim; zoo 24 measured by stranger N, move 5 a guess). It sags in months 4 to 7 (15:00 to
21:00 on seed 1): the first ask is met, the safari grows, and nothing new comes until the VIP.

**What cannot be shown.** The first-timer's 1 to 2 men on most parks: only the optimiser's piece,
with 59 raptors, costs a first-timer 1.1 men; the others cost 0.5 to 0.6 (sim). `need.md` reports no
measured night meets it either; the proxy's roomy pairs at 20 to 40 raptors cost under one man. Hunt and roam stay under half the games: near the landing every zone touches
people, and rule 6 bars both until someone sells. The safari's share stays at 72% for the same
reason. The optimiser's 22 packs are a harder night it chose.

## What the sim made me change

1. A guest paid $0.15M a month and every player went broke; I raised pay and prices.
2. One prey fed one raptor and the zoo's six crashed a grass zone; one prey now feeds two.
3. Births rounded down stuck a held pack at a low balance; they round to nearest.
4. A late keep mark at the sign's number could not save a crashed herd; the keep mark is read
   down while the arrow is red.
5. Hunts won half the map when hunters were unlimited; 12 a month now.
6. Raptors on the night's piece were under 20 for every careful player; the control room gained
   the hatchery.
7. Poor maps never reached the Ice Age and the bell rang in a third of games; the senders now buy
   the hills, and the letter is said the month it comes.
8. The safari was bought out of reach of the resort's beds; the assistant now points beside them.
9. The cut came at month 6 on rich maps; the letter waits until month 10.
10. Large animals ate the safari's plants unseen; the sign's number now counts them.

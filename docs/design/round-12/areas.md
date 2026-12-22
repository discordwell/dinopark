# The island as areas, each round a heart

Written 2026-12-22 by the areas lane, for `docs/design/10-release-quality.md` section 7. The owner's words it answers to
are in `docs/owner-notes.md`: "the island is much larger, ofc"; "the precon zone + built zoo per area is intended to
inentivize the player to build their own future levels"; "The days should happen kinda like roller coaster tycoon".
Rulings R251 to R254. It is behind `?areas=1`; `?areas=1&seed=2&months=30` opens a later island, and
`?areas=1&seed=2&months=30&cut=stables&way=map` the night on an area. `?areas=1&cut=landing&attack=door&way=map`, with no
seed, is the night on the island last built in that browser. Labels: **His** marks the owner's words; (measured)
is from the tools named; (guess) is a guess.

## 1. The shape of it

An island of nine areas joined by roads, wild land between them, the town past the east shore. Each area is one whole
site of the zoo's builder, 30 by 20 cells, 720 by 480 m. The sites do not touch: 130 to 160 m of woods, rocks and road
lie between, so an area reads as a clearing. The island is 2.9 by 1.9 km, six times the ground of the zoo's site and
3 times that of the squares it replaces.

| Area | Its heart | Built | Price |
|---|---|---|---|
| The landing | airstrip, hotel, command center with its tunnel and guard post | yes | ours |
| The stables | two barns, a riding yard, a treat store, one paddock | yes | $30M |
| The open range | lodge, jeep yard, gun room, a gate onto open range | yes | $44M |
| The cliffs | the aviary | on paper, section 3 | |
| The high land | the mammoths' ground | on paper | |
| The old woods | the night walk | on paper | |
| The hatchery | the hatchery | on paper | |
| The lake | the lake house | on paper | |
| The town road | the ticket hall | on paper | |

**One view, no break.** One camera goes from the whole island to a guest's hat. The wheel, a click on an area, or the
Island button moves it; it eases down in under a second and nothing is loaded on the way. Above about 470 m of half
height the tools of the area give way to the island's: each area's name, its guests, what it earns, what is for sale.

**One area drawn whole, the rest pictures of themselves.** The area in view is drawn by the builder's own layers. Every
other area of ours, and each one for sale with its heart already standing, is a picture taken by the same camera angle
and laid where it stands. The angle never changes, so the picture and the real thing cannot be told apart from above. A
picture is taken again when its area changes. What was built is therefore seen from above, always.

**What holds it.** One cash, one clock (`Isle` in `src/core/areas/state.ts`). An area holds a site, which is the zoo's own
park value (`FbPark`), and beside it only what the zoo had not: resorts, ranges, the riding loop. The zoo's acts, stars,
towers, lanes and night read an area exactly as they read the zoo. A save is the state as text, about 15 KB for three
built areas.

**What it costs** (measured, `tools/areas/shots.ts` on scripted islands of 40 and 44 months, software renderer):

| | Draw calls | Triangles | Pictures |
|---|---|---|---|
| Whole island, one area live, two pictures | 260 to 280 | 461,000 to 511,000 | 5.2 MB each |
| An area in view | 190 to 359 | 437,000 to 527,000 | |

The builder's own zoo at the same size draws 287 calls (`PLAN_LOOK.farPlan`). Nine areas instead of three add six pictures,
31 MB, and one draw call each to the frame: only the area in view is whole. A picture is taken on a 47 MB plate that is
thrown away after it. The page's own work was 6 to 27 ms a frame on a software renderer; no graphics card was measured.

## 2. The three hearts, and the question each asks

A heart is data (`HEART` in `src/core/data/areas.ts`): pieces on whole cells, each with how it stands (`solid`, `rooms`,
`open`, `rail`), its floors, its height and what is inside. By day it is drawn as built; at night it goes to the level as
`ParkState.stands`, so that whichever way the night's ground is shaped can raise the same piece.

**The landing: loud or near.** The planes are heard four squares from the strip. A hotel stands there and lets half its
rooms. A resort is worth more for each thing its front looks on: water, an animal, a herd. Pens near the strip draw less.
So the quiet ground by the lagoon is wanted by beds and by pens, and far ground costs path.

**The stables: a loop is a ride and a wall.** The player draws a riding loop out of the red arch and home by the blue.
Riders want length and different things to see: each kind of animal, a herd, water, woods, rocks. Every place a path or a
lane crosses the loop takes an eighth of them. The animals that carry riders must stand where the grooms can walk to them.
A long loop encloses the ground its own sights need, and each pen inside it costs a crossing.

**The open range: one fence, two hungers.** A range is any joined shape of ground the player drags out; its price is its
fence, so a square is cheap and a long arm is dear. The one that takes in the jeep gate is driven and hunted. Hunters eat
and are shot faster than they breed, so a second range that shares a fence feeds the first. The guns are heard five
squares off, by pens and by beds, and the hunters want beds here.

## 3. The other hearts, on paper

Each names what it wants beside it, the question that makes, and what it is at night.

- **The cliffs: the aviary.** A net hung from four masts over a gorge, a ramp of keepers' ledges, a hatch in the rock.
  It wants height: the net is priced by its span and its masts stand only on rock. Pteranodons draw by how far guests see
  them against the sky, so the viewing walk wants to be opposite the net and not under it. Question: what the net covers
  is safe and dark, what it leaves is the only ground for anything else. Night: the one roof the player built is torn.
  **His:** "flying dinosaurs is such a vibe"; an escape here grounds the helicopters.
- **The high land: the mammoths.** A snow shed, an ice house, a ring of standing stones. It wants cold: the herd stays
  only within reach of ice houses, each fed by a lane, and heat (resorts, yards) melts them back. Question: guests want to
  stand near, and everything that lets them warms the ground. It holds the built Ice Age's letter and its parts, and so
  the moment of the cut. Night: snow keeps footprints, theirs and the player's.
- **The old woods: the night walk.** A tree house, lamp posts, a walk on boards between the crowns. It wants trees: cut one
  and the walk is worth less. Pens stand among trunks, small and hidden; guests come after dark for what they hear.
  Question: a keeper lane through the wood is a scar the walk sees. Night: the only area that was always dark, and the
  walk is still up there.
- **The hatchery.** Three long houses of nests, an incubator hall, a nursery yard, a feed silo. It wants pairs: two pens of
  one kind within reach give an egg a season, which is an animal for nothing or money. Question: breeding wants the same
  kind twice where the crowd pays half for the second. **His:** "You may find yourself wanting to start a breeding
  operation". Night: something in the nursery is still being fed.
- **The lake house.** A hotel on piles, a boat dock, a kitchen. It wants shore: rooms are priced by the water they face, and
  boats go round what stands at the water's edge. Question: everything wants the same shore, and there is one lake.
  **His:** "Or serve dinosaur in your restaurants!" is this kitchen, fed from the ranges by road. Night: the boats.
- **The town road: the ticket hall.** A gate in the containment wall, a coach park, a hall. Visitors come from the town by
  day and need no bed, pay less, and want everything within a short walk. **His:** the parking lot "brought people in more
  than anything else". Question: the coach park takes the best ground, and what stands near the gate is what the town sees
  first. Night: the gate itself, and the last level.

## 4. What the hands do

- **As in the zoo:** pens turned front and back, paths and keeper lanes that lay themselves, yards, stations, towers,
  names, coats, moves and sales. The hand shows the stars, the guests, the price and what spoils a view before the click.
- **New:** resorts, open range, the loop, larger planes, and crating an animal up to stand in another area. The zoo's
  animals come over in crates and stand by the plane with their names on them until each is placed.
- **A guest** comes by plane (a seat), sleeps in a resort (a room), goes by road to an area and does one thing there. The
  guests are the least of the seats, the rooms and those who want to come, and the letter's second line says which. The
  roads take a share: 85% go one road from their beds, 65% two. Whoever comes for an area sleeps in the rooms nearest to it,
  so a resort never sends a guest away, and one near what people come for brings more.

## 5. Money, letters and wishes

- An area brings its rooms and what its guests do there, and costs its animals, its buildings and its share of the lease.
  The account by the money lists each. An animal costs three tenths more for each of its kind on the island, and a resort
  $3M more for each built, so the island grows many kinds.
- **The bank** lends in tens, $20M at the landing and more with each letter met, for a fiftieth a month of what is owed. It is
  the line under the clock. Two plays without it had a minute or more of waiting for the price of a place already chosen.
- **The lease** takes $1M a month and three tenths of what the island takes over $12M. Without it one scripted island had
  $660M at an hour and nothing to spend it on; with it the median is $40M.
- **Letters** ask for guests in beds, one at a time, from the day each opens: the council 40 in 5 months, the Tourist Board
  100 in 12, the investors 180 in 16, the airline 270 in 20. Late once by three months, for six tenths of the money.
- **Wishes.** The person who runs each heart asks for one thing to place at a time, and pays for it: the hotel manager a
  resort out of earshot, the head groom a loop past water, the safari guide a second range against the first. This is how a
  heart says what it wants, one new thing at a time, in the mouth of somebody with a reason to want it.

**What the hand says before a click.** The price, the guests, the month's money, what the place looks out on, what spoils it
and by how much ("keepers 16 squares off, and they carry food 14"), and what stands in the way ("on the keepers' lane").
Short of the price it says all that still, so a player saves for a place and not for a number.

### Played by rule, an hour (measured, `tools/areas/table.ts 1-10 60`)

Medians over ten seeds, the least and the most in brackets. A month is a minute at the first speed. A placement is a pen, a
building, a resort, a range, a loop, a tower, a move or an area; lots let loose on a range are not counted.

| Player | Seeds | Placements | Longest gap, min | Idle 2-min windows of 30 | Stables, safari bought | Guests at 20, 40, 60 | Money at 20, 40, 60 $M | Letters met | Wishes done |
|---|---|---|---|---|---|---|---|---|---|
| sensible | 10 | 43 (34 to 46) | 6 (5 to 17) | 11 (7 to 13) | 1 (1 to 2), 29 (3 to 54, never on 1) | 128, 184, 186 | 9, 16, 40 | 2 (1 to 2) of 4 | 11 (7 to 12) of 20 |
| zookeeper | 10 | 29 (25 to 31) | 10 (7 to 13) | 15 (13 to 17) | 27 (17 to 31), 52 (47 to 57, never on 3) | 70, 115, 125 | 27, 11, 62 | 1 (1 to 1) of 4 | 1 (1 to 3) of 20 |
| hasty | 10 | 40 (9 to 46) | 7 (4 to 58) | 9 (4 to 29) | 2 (1 to 2), 32 (16 to 60, never on 1) | 96, 139, 159 | 12, 17, 23 | 1 (0 to 2) of 4 | 8 (1 to 12) of 20 |

The sensible one places something in 19 of the 30 two-minute stretches of the hour, not in all of them; its longest wait is
six minutes, nearly always saving for the open range, which it buys late. A person who borrows for it buys it in month 8
(below). The aim, a placement at least every two minutes, holds for the first twenty minutes by hand and not for the whole
hour by rule. What would hold it is a fourth heart: by month 25 the three sites are mostly full.

### Played by hand

Two sittings on the real screen from the landing, 24 and 23 months, and a third of six months between them; the notes are in
`docs/play/areas-1.md`. Neither was the forty minutes asked for by the clock.

## 6. The clock, and where the running days join

A month is 30 days of two seconds at the first speed; pause and three speeds. Guests fill the beds a little each day,
money moves each day, herds breed at a month's end. **`passDay` in `src/core/areas/month.ts` is the only function that
moves the island's time**, and `runClock` in `src/game/areas/areasGame.ts` the only place it is called from the page.
`home/running-days` runs the zoo on a clock of ticks with an evening, walking guests and escapes that interrupt. It joins
there: its clock calls `passDay` once a day in place of `runClock`; its walking guests replace `guestWalks` (`herds.ts`);
and its escape replaces the line and the bill that `breakouts` in `month.ts` gives, with the same pen, area and steps.

## 7. The night on it

`areaNight` (`src/core/areas/night.ts`) hands an area's site to today's night as the zoo's is. The herds on the ranges are
its packs on open ground. The heart's buildings and the resorts are solid blocks drawn where they stand; yards and the
strip are floors to walk over. What the night cannot do without and the area has not (a command center, a shelter, a
station by each path) is stood on free ground, unpaid. Each of the three hearts cuts to a night on every seed tried
(three seeds, 30 months), the plain night and the map's (`tools/areas/nights.ts`), and so did an island built by hand.

What it does not do yet: the map's night sets its airfield where the old rule sets it, not on the landing's own strip; a
player goes nowhere from an area at night, since the road between areas is not a level; a heart
has no rooms, floors or height; and an area with few hunters of its own is filled up by the old night's count (05), which
the owner's rule ("hostile dinosaurs only from the park") wants gone.

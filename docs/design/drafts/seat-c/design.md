# Dinopark mechanics, seat C: the most dangerous park you can survive

This design began with twist resistance: the claim that no build dominates for
a player who knows the breach is coming, then rules meant to make it true, then
a simulation to test them. The first rule set failed, and the rules changed
eighteen times. Every rule below runs in `sim/` (plain Node, no install), and
`sim/rules.js` keeps every version with the reason it changed. Read
`sim/results.md` first.

Numbers are marked (d) derived by arithmetic, (m) measured by the simulation, or
(j) my judgment. Every rule constant is judgment tuned against the simulation; a
table whose values share one mark says so once.

This design departs from the frame in four places:

1. **Keeper tunnels are not safe.** A tunnel is safe from everything except the
   loose animals of the two pens it joins, plus the headliner if one end is the
   headliner's pen. In v5 the simulation used tunnels as free corridors that the
   stalker could not enter, and every twist-aware park built two or three.
2. **Each species has a fixed pen size, and pens have no terrain or welfare.**
   The fence and the viewing point set visibility. I cut the rest for the clock.
3. **The detail is a fixed six, with no hiring.** In v1 the valuation builder
   hired the minimum of two, and the cull left it to start the breach alone.
4. **The lab is inside the command bunker.** The visitor centre stands at the
   ferry dock and the player does not place it. In the seed act the player
   places the first pen and the bunker.

## 1. The design in one page

**A minute of building.** You drag a 4 by 4 Tyrannosaurus pen across the
island; the outline turns green where it fits. You give it Wire, because a Wall
hides a fifth of the animal, and a Deck, whose exhibit thrill of 16 is the
largest number on the board. The guest route redraws through the exhibits in
the order you set. Pacing ticks up because the Deck beats the Raptor Rail before
it, and Fear moves from 6.1 to 7.4, still in the green band. Three new route
squares fall outside every station's 500 m disc, so the Regulator adds a
station and the valuation estimate drops about $28M (d). You slide the next pen
two squares south, the route comes back inside the old disc, and the extra
station goes.

**The whole builder act.** In the seed act (10 minutes) you pick a seed species
from the island's offer of five; its Spectacle sets your Series A budget. You
place its pen and the bunker, then walk into the pen in first person. Nothing
there can hurt you, and the walk teaches the controls. In Series A (35 to 45
minutes) you build one dinosaur viewing experience (DVE): up to seven pens, each
with a fence and a viewing point, in an order the route follows, plus the
stations the regulation demands, keeper tunnels and the strongpoint. The ratings
and an estimated valuation update on every placement, drawn against the IPO
line.

**An operations day.** Operations runs three seasons of one console day each,
about five minutes. The console shows the park from above, with each station's
locker count, the bunker and the response team. A card appears:
"Velociraptors, pen 3, fence down. Response 2.6 min. Stun: about 6 injuries.
Lethal: about 3 injuries, a $5M restock and a news story." You choose, the team
drives out, and the card closes with the injuries and the change in reputation.
Before the last season you may give the investors a VIP tour, a first-person
ride along your route. Then the board values the park, and $1,500M takes it
public.

**A minute of the breach.** You carry 10 shells and 1 dart, and Ortiz, the
last of your detail, is at your shoulder. Guests died on the Dilophosaurus Deck
ahead. Something with a frill moves in the grass; four shells and it drops. The
next one lands a hit. Ortiz steps in front of you, kills it and dies. You are
alone, and the keeper room, with 6 shells in its staff locker and a save, is
100 m ahead.

**The whole run.** Seed 10 minutes, builder 40, operations 18 (j), the breach
36 to 48 minutes for a clean run (m), the ending 5: 109 to 121 minutes (d). The
riskiest parks average 63 breach minutes with reloads (m), which is risk 1.
The park's numbers become the level's: every pen is a keeper room you must
restore, every Deck a carcass site, every station a locker and a save, and the
headliner that sold the tickets breaks into the bunker.

## 2. Rules

### The island and the money

1. The island is 32 by 20 squares of 50 m each, and nothing can be built on its rock outcrops.
2. The visitor centre stands at the ferry dock on the south shore, and the guest route starts and ends there.
3. The island offers 5 of the 7 species, and at least one of them is a seed species: Compsognathus, Dilophosaurus, Velociraptor or Triceratops.
4. Your Series A budget is $100M plus $5M for each point of your seed species' Spectacle.
5. You cannot spend more than your budget, and any cash you keep adds to your valuation.

### Building the DVE

6. A pen holds one group of one species, has that species' size, covers no rock, and stands one clear square away from other pens and the visitor centre.
7. A DVE has at most seven pens.
8. Every pen has one fence: Wire, Wall or Moat.
9. Every pen has one viewing point: an Overlook two squares away, a Rail at the fence, or a Deck over the pen.
10. You set the order in which guests visit the pens, and the route is the shortest path from the visitor centre through each viewing point in that order and back.
11. "Regulations require a security station located within 500m of all public areas." The route, the visitor centre and the strongpoint are public areas.
12. The park cannot open until every public square is within 500 m of a station, and the Regulator button adds the fewest stations it can to close the gaps.
13. A keeper tunnel joins two pens underground, and its two entrances are inside those pens.
14. You place one command bunker and one strongpoint at least 600 m apart.
15. Your headliner is the species with the highest Danger in the park; a tie goes to the bigger pen.
16. You may walk into any pen before opening day, and the walk cannot hurt you.
17. A walk-in finds the pen's hidden fault, if any, and makes the exhibit 10% more thrilling.
18. Each pen has a 30% chance of a hidden fault, fixed by the island seed when you place the pen.
19. Each walk-in adds 1 to your risk, and a member of your detail stays on post near that pen.

### Ratings

20. An exhibit's thrill is Spectacle times the viewing point's proximity times the fence's visibility, times 1.1 if you walked in.
21. An exhibit less than 3 route squares after the one before counts half, because guests blur them together.
22. Pacing adds 10% for each exhibit that beats the one before it and takes 5% for each one that falls short, between x0.85 and x1.3.
23. Park Thrill is the sum of the exhibits' thrill times pacing.
24. An exhibit's scare is Danger times proximity times the fence's fear factor, and park Fear is the average scare.
25. Guests want Fear between 5 and 9, and outside that band they come less often (Table 3.3).
26. Guests per day is the least of three numbers: 80 per route square, the total capacity of the viewing points, and 250 times Thrill times the Fear fit.
27. A ticket costs $30 plus $2 per point of Thrill, and a year has 300 days.
28. Upkeep is paid every year (Table 3.1).
29. Valuation is 10 times (revenue minus upkeep), times the headliner multiplier of 1 plus 0.05 per point of its Danger, times reputation, plus cash, minus restocks and repairs.

### Operations

30. Operations lasts three seasons, and in each season every pen can have one incident, at its species' rate times its fence's factor.
31. An unfound fault doubles a pen's incident rate, and a pen with a keeper tunnel has 30% fewer incidents.
32. An incident reveals the pen's fault, and the repair costs $1M.
33. Response time is 1 minute, plus 1 minute per 300 m from the bunker, plus 1 minute per 400 m from the nearest station.
34. An incident within 300 m of the bunker knocks out the console, and the response takes 1.5 times as long.
35. A keeper tunnel at the pen cuts the response time by 30%.
36. Injuries are Danger times proximity times response time times 1 plus 1/40 per square to the strongpoint, times 0.3.
37. At every incident you choose stun or lethal: stun keeps the animal, and lethal halves the injuries but costs half the animal's price to restock and makes the news.
38. Reputation starts at 100 and loses 0.6 points per injury and 2.5 points per kill, down to a floor of 60.
39. Before the last season you may give the VIP tour, which multiplies the valuation by 1.1, adds 2 to your risk, and sends two members of the detail with the investors to the headliner's pen.

### The IPO

40. After three seasons a valuation of $1,500M or more takes the park public, and the IPO day is the breach.
41. Below $1,500M the board grants one bridge round: you may sell parts back for half their price, rebuild, and run three more seasons.
42. If the bridge round also misses, the board replaces you and you start the Series A again on the same island.

### The breach

43. On IPO day the power fails: Wire holds nothing, a Wall holds Strength 2 or less, and a Moat holds Strength 3 or less.
44. A fence whose rating equals the animal's Strength fails one time in four, and a fence with an unfound fault always fails.
45. The headliner always gets out and breaks into the bunker, where it kills three of your detail if its Danger is 5 or more, and one otherwise.
46. Your detail is six, and after the cull one survivor is scattered for every two points of risk, but one always stays with you.
47. A scattered member waits at the station nearest the pen where they were posted.
48. Every pen has broken, and you must restore its keeper room, at the pen's centre, before the strongpoint door will open.
49. You restore the keeper rooms in any order.
50. The headliner stalks you everywhere above ground, at 2% plus 0.15% per point of its Danger per 50 m, times 1.25 if you walked into its pen.
51. A loose animal roams within its range of its pen (Table 3.5).
52. An animal still in its pen is dangerous only inside the pen, three times as often, and attacks once when you come in to restore it.
53. Where guests died, at the Rail or Deck of a loose predator of Danger 5 or more, fodder gathers within 150 m: 1.5 times as often at a Rail and twice as often at a Deck.
54. You meet at most one animal per 50 m, and the chance of meeting one is at most 15%.
55. A keeper tunnel carries the loose animals of the two pens it joins, 1.5 times as often, and the headliner too if one end is its pen.
56. Gunfire draws the headliner, 1.5 times as often, for the next 150 m.
57. You leave the bunker with 8 shells and 1 dart, and you can carry 30 shells and 3 darts.
58. Each station's locker holds 12 shells and 1 dart, once.
59. A restored keeper room opens a staff locker with 6 shells.
60. Fodder dies to shells, and if you have enough for that species a hit still lands at its land chance; without enough, 45% of hits land.
61. A large animal, or the headliner, charges, and a dart stops a charge half the time.
62. A landed hit is lethal: a member of the detail appears, stops the threat and dies, and with nobody left you die.
63. Restoring a keeper room takes a minute, and anything nearby may find you while you work.
64. Every station you reach and every keeper room you restore saves the game, and dying reloads the last save.
65. If you reload with nobody left, one member is waiting for you.
66. Wherever the chance of meeting an animal is 5% or more, the level shows a harmless sign of it: tracks, a carcass, a call.

### Endings

67. When every keeper room is restored, the strongpoint door opens.
68. If your IPO valuation reached $2,000M, the strongpoint offers a choice: contain or escape.
69. Escape: the helicopter lifts you and your detail off, the stock collapses, and you keep a quarter of the IPO value.
70. Contain: you hold the strongpoint with 30 shells against three waves of your worst loose fodder and three chances of the headliner's charge, and if you hold, you keep the park and the full value.
71. If the hold breaks with nobody left to take the hit, the park is overrun and you keep nothing.

## 3. The numbers

### 3.1 Economy (all j unless marked)

| Item | Cost $M | Upkeep $M a year |
|---|---|---|
| Series A budget | 100 + 5 x seed Spectacle: 110 to 130 (d) | |
| Route square | 0.2 | 0.02 |
| Security station | 6 | 1.5 |
| Keeper tunnel, per 50 m | 0.5 | 0.1 |
| Command bunker | 4 | 1 |
| Strongpoint | 5 | 1 |
| Fence, per perimeter square | Wire 0.1, Wall 0.3, Moat 0.6 | |
| Viewing point | Overlook 1, Rail 1.5, Deck 3 | |
| Fault repair | 1 | |
| Restock after a kill | half the species cost | |
| Ticket, 300 days a year | 30 + 2 x Thrill | |
| IPO line; contain line | 1,500; 2,000 | |

The prices of choices, worked on the thrill-seeker's park in section 4 (all d):

| Choice | Change in valuation |
|---|---|
| One more station | about -$28M: $6M cash, $1.5M a year x 10 x 1.5 |
| Wall, not Wire, under the Tyrannosaurus Deck | about -$250M: 4.2 Thrill x $2 x 6,000 x 300 x 10 x 1.65 |
| Walking into a 10-thrill exhibit | about +$77M: 1.3 Thrill at $59M each |
| Allosaurus, not Tyrannosaurus, as headliner | -7% from the multiplier, 1.40 against 1.50 |

### 3.2 Thrill (j)

| Factor | Overlook | Rail | Deck |
|---|---|---|---|
| Proximity | 0.6 | 1.0 | 1.6 |
| Capacity, guests per day | 1,500 | 1,200 | 600 |

| Factor | Wire | Wall | Moat |
|---|---|---|---|
| Visibility | 1.0 | 0.8 | 0.6 |
| Fear factor | 1.0 | 0.8 | 0.6 |
| Operations incident rate | x1.0 | x0.5 | x0.25 |
| Holds in the breach, Strength up to | 0 | 2 | 3 |

Walk-in x1.1. An exhibit less than 3 route squares after the last counts x0.5.
Pacing is +10% per rise and -5% per fall, clamped to x0.85 to x1.3.

### 3.3 Fear and guests (j; the fit values are d)

| Park Fear | 2 | 3 | 4 | 5 to 9 | 10 | 11 | 12 | 13.7+ |
|---|---|---|---|---|---|---|---|---|
| Fear fit | 0.58 | 0.72 | 0.86 | 1.00 | 0.85 | 0.70 | 0.55 | 0.30 |

Below 5 the fit is 0.3 + 0.14 x Fear. Above 9 it is 1 - 0.15 x (Fear - 9), with
a floor of 0.3. Guests per day are min(80 x route squares, total capacity,
250 x Thrill x fit).

### 3.4 Operations and valuation (j)

| Quantity | Formula |
|---|---|
| Response, minutes | 1 + bunker km / 0.3 + station km / 0.4; x1.5 within 300 m of the bunker; x0.7 with a tunnel |
| Injuries | Danger x proximity x response x (1 + strongpoint km / 2) x 0.3; halved by lethal |
| Reputation | 100 - 0.6 per injury - 2.5 per kill, floor 60 |
| Headliner multiplier | 1 + 0.05 x Danger: Tyrannosaurus 1.50, Allosaurus 1.40, Velociraptor 1.35 (d) |
| VIP tour | x1.1 |
| Valuation | 10 x (revenue - upkeep) x headliner x VIP x reputation + cash - restocks - repairs |

Lethal is the cheaper call when the projected injuries exceed 8.3 plus 167 x
the species cost / the valuation (d). On a $3,000M park the line is about 8.5
injuries for a Compsognathus and 10 for a Tyrannosaurus, so you kill dangerous
animals at Decks with slow responses and stun the rest.

### 3.5 Species (j)

| Species | Kind | Spectacle | Danger | Strength | Pen | Cost $M | Upkeep $M/yr | Incidents per season | Cull | Breach range, m | Encounter per 50 m | Shells to kill | Land chance |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Compsognathus | fodder | 2 | 3 | 1 | 2x2 | 3 | 0.5 | 0.25 | 1 | 300 | 9% | 4 | 7% |
| Dilophosaurus | fodder | 4 | 5 | 1 | 3x3 | 7 | 1.0 | 0.20 | 3 | 250 | 6% | 4 | 14% |
| Velociraptor | fodder | 6 | 7 | 2 | 3x3 | 10 | 1.5 | 0.30 | 3 | 350 | 7.5% | 6 | 12% |
| Triceratops | large | 4 | 3 | 2 | 4x4 | 10 | 2.0 | 0.12 | 1 | 200 | 4.5% | | |
| Brachiosaurus | large | 5 | 1 | 2 | 5x5 | 18 | 3.0 | 0.06 | 1 | 250 | 1.5% | | |
| Allosaurus | large | 7 | 8 | 2 | 4x4 | 15 | 2.5 | 0.18 | 3 | 350 | 3.75% | | |
| Tyrannosaurus | large | 10 | 10 | 3 | 4x4 | 25 | 3.0 | 0.15 | 3 | 400 | 4.5% | | |

As a headliner, the stalker finds you at 2% + 0.15% x Danger per 50 m (j):
3.5% for a Tyrannosaurus and 3.05% for a Velociraptor (d). The cull column is
derived from one rule: 3 if Danger is 5 or more, otherwise 1. If the headliner is
a pack animal, the leader stalks you and the rest of the pack roams.

### 3.6 Parts and their two meanings (costs j)

| Part | Cost | In the builder | In the breach |
|---|---|---|---|
| Pen | species price | The exhibit: thrill, Fear, incidents. | A keeper room to restore; an ambush if the animal stayed home. |
| Wire | $0.1M a square | Full visibility, most incidents. | Holds nothing. |
| Wall | $0.3M a square | 80% visibility, half the incidents. | Holds Strength 2; Strength 2 escapes 1 time in 4. |
| Moat | $0.6M a square | 60% visibility, a quarter of the incidents. | Holds all but the headliner. |
| Overlook | $1M | Proximity 0.6, 1,500 a day. | No carcass site. |
| Rail | $1.5M | Proximity 1.0, 1,200 a day. | Carcass site x1.5 if a predator is out. |
| Deck | $3M | Proximity 1.6, 600 a day. | Carcass site x2 if a predator is out. |
| Route square | $0.2M | 80 guests a day of capacity. | The level's spine. |
| Station | $6M + $1.5M a year | The 500 m rule; response time. | 12 shells, 1 dart, a save, waiting members. |
| Keeper tunnel | $0.5M per 50 m | Fewer incidents, faster response. | A shortcut carrying both pens' loose animals. |
| Command bunker | $4M | The console; response time. | The break-in and the cull. |
| Strongpoint | $5M | The regulator's vault; evacuation. | The goal and the contain fight. |
| Walk-in | risk +1 | Finds the fault; +10% thrill. | Scatter; that animal finds you x1.25. |
| VIP tour | risk +2 | Valuation x1.1. | Scatter toward the headliner's pen. |

## 4. Three example parks

All three are on island seed 3, which offers Dilophosaurus, Compsognathus,
Velociraptor, Tyrannosaurus and Brachiosaurus. The simulation's builders made
them, and `node sim/examples.js v19 3 200` draws them; outcomes are measured
over 200 trials (m), ratings computed (d).

Key: `T` Tyrannosaurus, `R` Velociraptor, `D` Dilophosaurus, `C` Compsognathus,
`#` rock, `V` visitor centre, `:` route, `o` `r` `d` an Overlook, Rail or Deck,
`$` station, `X` bunker, `S` strongpoint. One character is 50 m.

### The careful first-timer

Walls, Rails, no Decks, one walk-in: every choice looks responsible.

```
............................RRR.
...................###......RRR.
...................###......RRR.
...................###..........
..............::::::::::::o$....
.........##DDD:...........:.....
........###DDD:...........:.....
......S.##.DDD:###........:.....
........##:::r:###........:.....
....CC.##::..::###........:.....
....CC.##:..$::###........:.....
.....r:::::::::::::::::::::.....
.............:r:::::::::::r.....
............RRR:..........TTTT..
............RRR:....X.....TTTT..
.##.........RRR:..........TTTT..
.##............:..........TTTT..
...............:................
...............VV...............
...............VV...............
```

| Pen | Species | Fence | View | Walk-in | Thrill (d) |
|---|---|---|---|---|---|
| 1 | Dilophosaurus | Wall | Rail | yes | 3.5 |
| 2 | Compsognathus | Wall | Rail | no | 1.6 |
| 3 | Velociraptor | Wall | Overlook | no | 2.9 |
| 4 | Velociraptor | Wall | Rail | no | 4.8 |
| 5 | Tyrannosaurus | Wall | Rail | no | 8.0 |

Sprawling; 3.75 km route, 2 stations, 1 tunnel, risk 1. Thrill 26.0, Fear 4.7
(fit 0.95), 6,000 guests a day, $82 ticket (d). Valuation $1,823M, IPO 100%,
contain offered 0%, clean survival 47% (m).

### The thrill-seeker (the greedy builder)

Wire and Decks on the biggest exhibits, walk-ins everywhere but the
Tyrannosaurus, and the VIP tour.

```
................................
...................###..........
.......RRR.........###..........
.......RRR.........###..........
.......RRR......................
.........##.....................
........###o:::.................
........##.::::###...........DDD
........##...S:###...........DDD
.......##.TTTT:###.RRR.......DDD
CC.....##.TTTT:###.RRR..........
CC$.......TTTT::::$RRR:::::o....
.r::::::::TTTTd::::d:::....:....
.::::::::::::::::d::::::::::....
..............::.DDD............
.##...........::.DDD..........X.
.##...........::.DDD............
..............::................
...............VV...............
...............VV...............
```

| Pen | Species | Fence | View | Walk-in | Thrill (d) |
|---|---|---|---|---|---|
| 1 | Velociraptor | Wall | Overlook | yes | 3.2 |
| 2 | Dilophosaurus | Wire | Deck | yes | 7.0 |
| 3 | Velociraptor | Wire | Deck | yes | 10.6 |
| 4 | Tyrannosaurus | Wire | Deck | no | 16.0 |
| 5 | Compsognathus | Moat | Rail | yes | 1.3 |
| 6 | Dilophosaurus | Wall | Overlook | yes | 2.1 |

Linear (long axis 2.8 times the short); 3.75 km route, 2 stations, a
Dilophosaurus-Velociraptor tunnel, risk 7. Thrill 52.3, Fear 7.1, 6,000 guests
a day, $135 ticket (d). Valuation $3,167M, IPO 100%, contain offered 100%, clean
survival 23% (m).

### The twist-knower (the twist-aware builder)

It keeps the Wire Tyrannosaurus Deck, the island's biggest exhibit, and buys
safety around it: a third station, walled Compsognathus, a tight cluster of
pens and two tunnels.

```
.......$S.......................
...................###....RRR...
...................###....RRR...
...................###....RRR...
....................RRR::::dd...
.........##.........RRR:TTTT:CC.
........###.........RRR:TTTT:CC.
........##.....###::::d:TTTT:d..
........##.....###:...::TTTT.:..
.......##......###:...X:.....:..
.......##......###:....:...:::..
...............::::....:...:CC..
...............:......$:...:CC..
...............:.......:...:....
...............:.......:..o:....
.##............:.......:..:.....
.##............:......:r:::.....
...............::::::::CC$......
...............VV......CC.......
...............VV...............
```

| Pen | Species | Fence | View | Walk-in | Thrill (d) |
|---|---|---|---|---|---|
| 1 | Compsognathus | Wall | Overlook | no | 1.0 |
| 2 | Compsognathus | Wall | Deck | yes | 2.8 |
| 3 | Velociraptor | Wire | Deck | yes | 10.6 |
| 4 | Tyrannosaurus | Wire | Deck | no | 16.0 |
| 5 | Compsognathus | Wire | Rail | yes | 2.2 |
| 6 | Velociraptor | Wire | Deck | no | 9.6 |

Sprawling; 3.15 km route, 3 stations, 2 tunnels, risk 5. Thrill 41.0, Fear
7.8, 5,040 guests a day (route-bound), $112 ticket (d). Valuation $2,054M,
IPO 99%, contain offered 61%, clean survival 60% (m). Knowing the twist bought
37 points of survival and cost $1,113M against the thrill-seeker (d). The
careful park is worth $231M less and survives less: its headliner gets out
whatever the wall, and its spread-out pens make the longest walk.

## 5. The levels

Digits are the keeper rooms in the order the scripted player restored them in
trial 2; `@` is a station where scattered members wait. In all three the stalker
is the Tyrannosaurus, at 3.5% per 50 m above ground (d).

### From the careful park (sprawling)

```
............................RRR.
...................###......R5R.
...................###......RRR.
...................###..........
..............::::::::::::o$....
.........##DDD:...........:.....
........###D2D:...........:.....
......S.##.DDD:###........:.....
........##:::r:###........:.....
....CC.##::..::###........:.....
....C3.##:..$::###........:.....
.....r:::::::::::::::::::::.....
.............:r:::::::::::r.....
............RRR:..........TTTT..
............R1R:....X.....TTTT..
.##.........RRR:..........TT4T..
.##............:..........TTTT..
...............:................
...............VV...............
...............VV...............
```

- **Route:** from the central bunker south-west, north, west, then east along
  the whole route to the Tyrannosaurus and the far raptors, and back west to
  the strongpoint: the longest walk, 67% of the route (m).
- **Spawns:** the walled Dilophosaurus and Compsognathus are almost always
  home, so both are ambushes. Each raptor Wall just holds; each pack is loose
  in 34% of breaches (m). No Deck, so no carcass site.
- **Detail:** three culled; with risk 1, all three survivors start with you.
- **Length:** 46 minutes clean; survival 47% (m).

### From the thrill-seeker's park (linear)

```
................................
...................###..........
.......RRR.........###..........
.......R6R.........###..........
.......RRR......................
.........##.....................
........###o:::.................
........##.::::###...........DDD
........##...S:###...........D1D
.......##.TTTT:###.RRR.......DDD
CC.....##.TTTT:###.R2R..........
C5@.......TT4T::::$RRR:::::o....
.r::::::::TTTTd::::d:::....:....
.::::::::::::::::d::::::::::....
..............::.DDD............
.##...........::.D3D..........X.
.##...........::.DDD............
..............::................
...............VV...............
...............VV...............
```

- **Route:** the bunker is at the east end; the walk runs west along the spine
  and doubles back to the strongpoint in the middle, 37% of the route (m).
- **Spawns:** the Wire Velociraptor and Dilophosaurus are always loose, and
  their Decks are carcass sites, so the middle of the park around the centre
  station is at the 15% cap on every square (d). The walled north-west raptors
  get out in 31% of breaches (m). The Compsognathus and east Dilophosaurus are
  home and ambush you.
- **Detail:** three culled; with risk 7, two are scattered to the far west
  station, 1.4 km away, and one stays with you.
- **Length:** 47 minutes clean; survival 23% (m).

### From the twist-knower's park (sprawling)

```
.......$S.......................
...................###....RRR...
...................###....R5R...
...................###....RRR...
....................RRR::::dd...
.........##.........R6R:TTTT:CC.
........###.........RRR:TTTT:C3.
........##.....###::::d:TT4T:d..
........##.....###:...::TTTT.:..
.......##......###:...X:.....:..
.......##......###:....:...:::..
...............::::....:...:CC..
...............:......@:...:C2..
...............:.......:...:....
...............:.......:..o:....
.##............:.......:..:.....
.##............:......:r:::.....
...............::::::::CC@......
...............VV......C1.......
...............VV...............
```

- **Route:** south past the two waiting members, north-east through the pens
  around the Tyrannosaurus, then a long walk west to the strongpoint in the
  corner, 44% of the route (m).
- **Spawns:** both raptor packs and the east Compsognathus are loose on Wire;
  the Velociraptor-Tyrannosaurus tunnel carries a pack and the stalker; the
  walled Compsognathus are home.
- **Detail:** three culled; two scattered, one at each southern station on the
  way to the first keeper room.
- **Length:** 41 minutes clean; survival 60% (m).

**Linear against sprawling.** A linear park decides the order for you, and the
danger sits where the line crosses the loose animals. A sprawling park makes
the order a puzzle that the stations solve, since each is the next save and
refill.

## 6. Paper playtest: the thrill-seeker's breach, minutes 0 to 14

Trial 2 of the thrill-seeker's park: the dice are the simulation's trace, the
decisions and alternatives are mine. You start with 8 shells and 1 dart.

**0:00. The cull.** The bell, the power cut, the Tyrannosaurus through the
bunker wall. Three of the six die in a scripted scene. The radio says two
members are pinned at the west station, where you posted them. Ortiz pulls you
up.

**2:00. Where first?** (a) The east Dilophosaurus keeper room, 650 m north: a
certain ambush, since the pack is home behind its Wall, but a locker and a
save. (b) The centre station, 700 m west, inside the Velociraptor Deck's
carcass zone. (c) The two members, 1.5 km west through every loose animal. You
take (a): nearest, and the danger is known.

**2:00 to 6:20. The walk north.** Thirteen squares, most at the stalker's 3.5%:
a 56% chance of meeting something before the door (d). Nothing comes, and on
paper this beat was dull: four minutes with no event. **Fix: rule 66**, a harmless sign on every square at 5%
or more; here, the stalker's prints on the service road and its call from the
bunker behind you. It changes no simulated number.

**6:20. The ambush.** The pack meets you at the keeper door: 4 shells, a 14%
chance the hit lands (j). It misses; 4 shells left. Backing out only delays
it, because the ambush comes whenever you enter (rule 52).

**6:50 to 7:50. Restoring the room.** Four rolls at the 15% cap, a 48% chance
of another fight (d). None comes. The staff locker brings you to 10 shells, and
the game saves.

**7:50. The broken beat.** In v14 there was no staff locker, and here you had
4 shells. The next keeper room and station both sit in the Velociraptor zone,
near the cap on every square, and a raptor takes 6 shells. Every raptor fight
there was a fight with empty guns: 45% of hits landed instead of 12%, and Ortiz
died before you had made a mistake. Under v14 the first lethal hit came with
empty guns in 31% of thrill-seeker breaches (m, on the v16 picks). **Fix: v15,
rule 59, a 6-shell staff locker in each keeper room.** A 12-shell bunker locker
came first and was rejected: it lifted the twist-aware parks too, and test A
failed on 2 of 24 seeds. The staff locker lifted them as well, so v16 raised
the stalker's base rate from 1.5% to 1.8%. On the final rules the first lethal
hit comes with empty guns in 15% of thrill-seeker breaches, against
33% on the same parks without the staff locker (m).

**7:50. Station or keeper room?** Both lie 13 squares west in the same zone.
The station first means 22 shells, a second dart and a save before the
raptors; the keeper room first means an objective and 6 shells, with the
station still there afterwards. You take the keeper room. A cautious player
should take the station: the difference is one raptor fight's worth of
shells.

**12:10. Velociraptors.** The walk west had an 80% chance of an encounter (d),
and it comes one square short of the keeper room. You spend 6
shells, a hit lands 12% of the time, and this one misses. You have 4 shells
left.

**13:00. The raptor keeper room.** The pack is out, so no ambush. By 14:00 two
of six rooms are restored, you have 10 shells, and Ortiz is alive. The rest of
the trace: the south Dilophosaurus Deck, the empty Tyrannosaurus pen, the west
station (two members, 26 shells), the Compsognathus ambush, the last raptor
room, a dart that stops the Tyrannosaurus at the strongpoint door, and a
contain hold that costs one member. The run ends **Contained**.

## 7. Data shapes

The builder writes `ParkState` and everything else reads it. It holds a list of
DVEs so a later round can add a second; version 1 has exactly one.

```ts
type SpeciesId = 'compy' | 'dilo' | 'raptor' | 'trike' | 'brachio' | 'allo' | 'rex';
type FenceId = 'wire' | 'wall' | 'moat';
type ViewId = 'overlook' | 'rail' | 'deck';
type PartId = 'pen' | FenceId | ViewId | 'route' | 'station' | 'tunnel' | 'bunker' | 'strongpoint' | 'walkIn' | 'vipTour';
interface Square { x: number; y: number }          // 50 m squares

interface Species {
  id: SpeciesId; name: string; kind: 'fodder' | 'large';
  spectacle: number; danger: number; strength: 1 | 2 | 3;
  pen: { w: number; h: number };
  cost: number; upkeep: number;                     // $M, $M per year
  incidentPerSeason: number; cull: 1 | 3; seedEligible: boolean;
  breach: { rangeSquares: number; perSquare: number; shellsToKill?: number; landChance?: number };
}

interface Part {                                    // one catalogue entry per PartId
  id: PartId; cost: number; per: 'each' | 'square' | 'perimeterSquare'; upkeep: number;
  stats: Record<string, number>; builderMeaning: string; breachMeaning: string;
}

interface Pen {
  id: number; species: SpeciesId; at: Square; fence: FenceId; view: ViewId;
  walkedIn: boolean; fault: boolean; faultFound: boolean;   // fault is rolled from the seed, hidden
}

interface Dve { pens: Pen[]; order: number[]; route: number[] }   // route: squares in walk order, derived

interface ParkState {
  schema: 1; seed: number;
  island: { w: 32; h: 20; rock: Uint8Array; dock: Square; offer: SpeciesId[] };
  seedSpecies: SpeciesId; budget: number; cash: number;
  dves: Dve[];
  stations: { at: Square }[]; tunnels: { a: number; b: number; squares: number }[];
  bunker: Square; strongpoint: Square;
  risk: { walkIns: number[]; vipTour: boolean; score: number };
  operations: {
    season: 0 | 1 | 2 | 3;
    incidents: { season: number; pen: number; response: number; injuries: number; choice: 'stun' | 'lethal' }[];
    reputation: number; restocks: number; repairs: number; bridgeRound: boolean;
  };
  valuation: number;                                // ratings are derived from the rest
}

interface BreachLevel {                             // generateBreachLevel(park, risk, seed)
  seed: number; risk: number;
  walkable: Uint8Array; edges: { from: number; to: number; squares: number; tunnel?: number }[];
  start: Square; goal: Square;
  headliner: { pen: number; species: SpeciesId; stalkPerSquare: number; cull: number };
  pens: { pen: number; loose: boolean; why: 'tooWeak' | 'justHeld' | 'fault' | 'headliner' | 'held' }[];
  spawns: { square: number; chance: number; table: { species: SpeciesId; weight: number }[] }[]; // capped at 15%
  tunnels: { a: number; b: number; perSquare: number; species: SpeciesId[] }[];
  keeperRooms: { pen: number; at: Square; ambush: SpeciesId | null; locker: 6 }[];
  stations: { at: Square; shells: 12; darts: 1; waiting: number }[];
  detail: { size: 6; culled: number; withYou: number; scattered: number };
  carry: { shells: 8; darts: 1; maxShells: 30; maxDarts: 3 };
  finale: { offered: boolean; waves: 3; fodder: SpeciesId | null; charges: 3; shells: 30 };
  expectedMinutes: number;
}
```

The scripted player (`playBreach` in the sim) needs only the `BreachLevel`: it
runs Dijkstra over `edges` weighted by `spawns[].chance` toward the nearest
keeper room, waiting member or needed locker.

## 8. Risks

**1. The thrill-seeker's breach runs long and hard.** The riskiest parks take
48 minutes for a clean run and 63 with an average of
2.9 reloads (m), against the frame's 30 to 40. The player who built
what the game rewarded most may feel punished. *Measurement:* in playtests, log
breach minutes and reloads against park Fear. It holds if players with Fear 7
or more finish in a median of 45 minutes and 80% finish within three reloads;
the sim says 72% (m). The levers are the 15% encounter cap and the
staff locker, and quiet twist-aware parks rarely reach the cap, so loosening
either barely helps them.

**2. The builder is not good enough to be the whole game.** The sim shows the
valuation optimum is not one park (Q1), but it cannot show that placing pens
is fun. *Measurement:* with unspoiled testers, count rebuilds before opening,
minutes spent in Series A beyond need, and the spread of their park shapes, and
ask after the cut: "Did you think the builder was the game?" The target is two
or more rebuilds and a yes from most.

**3. The scripted player is not a person.** Land chances, the 50% dart and the
shortest-danger route stand in for an average player. A good shooter may reopen
a dominant build; a weak one stalls. The careful sim builder also reaches the
IPO on its first attempt only 53% of the time (m), because it never adds a
Deck however far below the line it sits. *Measurement:* log shells per kill,
hits per encounter and darts per stopped charge, fit the land chances to them,
rerun `sim/` and check test A again. Log the share of unspoiled testers who
reach the IPO on the first attempt and within the bridge round, against the
sim's 62% (d).

## 9. The seven decisions

### Q1. The DVE builder: pens in a guest order

**Choice.** The player places pens (species, position, fence, viewing point)
and sets the order the guests visit them. The route is the shortest path through
the viewing points in that order, so the player shapes the route by placing
pens. The other parts are stations, tunnels, the bunker, the strongpoint, and
two harmless first-person actions: the walk-in and the VIP tour. The
constraints are rules 5 to 14.

**Why a few parts make many good layouts.** Four tensions. Proximity against
capacity: a Deck sells 1.6 proximity but holds 600 guests, and guests are the
least of route, capacity and demand, so a park of Decks starves. Proximity
against the Fear band: predators up close push Fear past 9. Route length
against stations: a square adds 80 guests but costs $0.2M and may need a $6M
station. Order against itself, through pacing and blur. In 500 seeds the valuation-only
optimum used Overlooks, Rails and Decks 29%, 37% and 33% of the time, its shapes were
77% sprawling, 22% linear and under 1% compact, and its headliners were Tyrannosaurus 54%, Allosaurus 33% and Velociraptor 13% (m).

**Rejected: a freehand track, as in RollerCoaster Tycoon.** It is the owner's
reference and draws the level's spine directly. But a drawn track makes route
length a free number (80 guests per square), so it grows to the budget, and the
generator faces arbitrary shapes. Routing through the pen order keeps every
decision a placement a scripted builder can search; waypoints can come later.

### Q2. Ratings, valuation and funding gates

**Choice.** Rules 20 to 29 and Tables 3.2 to 3.4. Thrill pays for Spectacle
seen up close. Fear is one gauge read both ways: guests want 5 to 9, and what
raises it bites in the breach. The headliner multiplier pays for the most
dangerous animal. The gates: the seed (a $110M to $130M Series A), the IPO at
$1,500M, contain at $2,000M, and one bridge round. The valuation-only optimum clears the IPO line
in 100% of runs (m). A careful builder who refuses Decks and walls every
predator clears it in 53% (m), and 62% within the bridge round
(d). The line pushes a cautious player toward danger: the owner's "incentivized
to build the most dangerous park you can survive".

**Rejected: a separate Safety rating that investors weigh against Thrill.** It
reads naturally as perceived safety, but it hands a twist-knower one number that
both prices the park and predicts the breach, the very optimisation pillar 2
forbids. One Fear band, with breach rules behind each part, couples the halves
through the parts instead.

### Q3. Operations: incident cards, stun or lethal

**Choice.** Each season every pen rolls for an incident, and the card shows
the response time and projected injuries. Stun keeps the animal and takes the
full injuries; lethal halves them but costs a restock and 2.5 points of
reputation. The answer depends on the park: Decks, far stations and a distant
strongpoint raise the injuries, and a bunker within 300 m knocks out the
console. A run sees 1.8 to 2.7 incidents (m), the frame's two or three small
breaches. The owner did not want fake mechanics, and in v16 the scripted
operator chose lethal at every incident. v17 added the news cost, and now
lethal is the cheaper call at 26% to 36% of incidents (m).

**The wrong expectation.** Operations teaches four lessons that the breach
reverses: breaches are local, the team fixes them from the bunker, a dart drops
a Tyrannosaurus, and stations exist for response time. In the breach every pen
breaks at once, the bunker is where the headliner goes first, the team is your
lives, a dart stops a charge half the time, and a station is 12 shells and a
save.

**Rejected: a full real-time strategy console**, where you drive the team and
position marksmen. It matches the owner's "little RTS" more literally. But the
decisions that carry into the breach (where the stations, the bunker and the
Decks are) were made in the builder. Driving the team adds 10 minutes of a game
the breach throws away.

### Q4. The park-to-level generator

**Choice.** `generateBreachLevel(park, risk, seed)` is pure and runs eight steps:

1. **Power fails:** fences against Strength (rules 43 to 45); the seed rolls
   the one-in-four failures.
2. **Ground:** the route, stations, pens, bunker, strongpoint, and service
   paths joining them to the route.
3. **Threat:** the stalker on every square, loose animals in discs, home
   animals inside their pens, carcass sites; capped at 15% per square, with
   the weights of what can appear there. Squares at 5% or more get signs.
4. **Tunnels:** edges whose threat comes from their two pens.
5. **Objectives:** a keeper room per pen, an ambush where the animal is home,
   then the strongpoint.
6. **Detail:** the cull, then the scatter to the stations nearest the posts.
7. **Stock:** lockers at stations and keeper rooms.
8. **Expected minutes:** the scripted player's mean over 200 seeds.

Every exhibit the player built is a place the player must go: the level
covers 100% of the pens, and the scripted player walks 37% to 50% of the route
squares (m). Section 5 shows it on a linear park and two sprawling ones.

**Rejected: breakages only at the pens that earned the most thrill**, as in v1.
It focuses the level on the showpieces, but a twist-knower could hide danger in
pens the level never visited. When every pen breaks, every exhibit's cost
returns in person.

### Q5. The first-person half

**Choice.** You jog at 150 m a minute with a shotgun for fodder and a dart
rifle for charges. Fodder (Compsognathus, Dilophosaurus, Velociraptor) comes in
packs and dies to shells. Large animals cannot be killed; you avoid them, and a
dart stops a charge half the time. The headliner is always the stalker. The
detail is your lives (rules 62 to 65). The opening cull is a scripted scene in
the bunker: a headliner of Danger 5 or more kills three of the six, a smaller
one kills one. Scattered members wait at stations, so a player who took risks
in the first half crosses the park to find their lives.

**Rejected: a health bar and medkits, with the detail as AI fighters.** It is
the genre default and easier to tune. The owner asked for lives that are people
who appear, take the hit and die, and an AI squad that fights beside you makes
the breach easiest exactly when the park was riskiest.

### Q6. Twist resistance

**The argument.** A twist-knower wants a park that both reaches the IPO and
survives the breach. Three facts make those goals conflict:

1. **The valuation pays for danger three ways:** Spectacle mostly follows Danger,
   Fear below 5 costs guests, and the headliner multiplier is 1 + 0.05 x
   Danger.
2. **Each is also a breach rule:** the headliner is the stalker and sets the
   cull, Wire and Decks let animals out and make carcass sites, and every pen
   that earns is a keeper room you must enter.
3. **Every safety purchase lowers the valuation:** walls and moats cost
   visibility, Overlooks proximity, a station about $28M (d).

The breach comes only at $1,500M, so safe parks that miss the line never meet
it.

**The tests**, fixed before the first run. A build dominates if (A) on 5% of
seeds or more a twist-aware pick reaches the IPO in 95% of trials and survives
90% of breaches, (B) the median twist-aware valuation is 90% of the greedy one
or more, or (C) one archetype (shape and headliner) is 60% of picks or more.

**Result, 500 seeds x 200 trials (m).** Test A passes on 4 of 500 seeds
(0.8%), test B's median ratio is 0.73, and the commonest archetype (sprawling,
Tyrannosaurus) is 39% of picks. **The twist-aware builder did not find a
dominant build.** It reaches the IPO in 97.5% of runs and survives 66% of
breaches, against 17% for the greedy builder, and gives up 27% of the greedy
valuation to do it. It does not build a fortress: 98% of its picks keep a Deck,
none has zero risk, and 1.4% moat the headliner. Its edge is more stations (42%
of picks have more than the greedy pick), more walls (33% against 23%) and a
tighter park (67 route squares against 76). The best survival its search ever
saw falls with valuation: 87% just above the IPO line, 76% at 1.25 to 1.5 times
the line, 55% at 1.5 to 2 times, and 36% above twice the line (the mean over
seeds of the best candidate found). Section 4 shows the trade on one island:
23% survival at $3,167M, 60% at $2,054M, and 47% for the careful park at
$1,823M. In v1 the same search found a dominant build on 40% of seeds: posted
members dodged the cull, and the builder never walked into its own headliner's
pen. `sim/results.md` lists the 18 changes that closed it.

**Why an unspoiled first run is still winnable.** Clean survival is the
dominance measure, but players reload: death reloads the last station or keeper
room, and a player who reloads alone gets one member back. The careful
first-timer finishes the breach within three reloads 84% of the time, and the
thrill-seeker 72% (m). Reaching the breach is the harder gate: the careful
builder clears the IPO in 53% of first attempts and about 62% within the
bridge round (d), which is risk 3.

### Q7. Pace and tone

| Minute | Beat | Tone |
|---|---|---|
| 0 to 10 | Seed act and the first walk-in | Wonder |
| 10 to 50 | Series A against a live valuation | A management game, played straight |
| 50 to 68 | Operations, incident cards, the VIP ride | Confidence; danger is a card |
| 68 to 70 | IPO bell, power cut, the headliner in the bunker, the cull | The cut to first person, unannounced |
| 70 to 110 | Keeper rooms, lockers, found members | Survival horror in your own park |
| 110 to 115 | The strongpoint: contain or escape | The bill for what you built |

Nothing says "horror" before minute 68; the only tell is the locker count on
each station icon. The endings: **Contained** (you keep the park),
**Escaped** (you live and keep a quarter), **Overrun** (the hold broke), and
**Bridge failure** (the board replaces you before the IPO).

## 10. Cuts and merges

**Cut:** pen terrain and welfare, hiring the detail, placing the visitor
centre, a freehand route, and (by the frame) later rounds and a second DVE,
which `dves` leaves room for.

**Merged:** the lab into the bunker; the inspection walk into the controls
tutorial; the station into regulation, response time, locker and save point;
the headliner into multiplier, stalker and cull.

**Cut first if the build runs late: the live console view.** Keep the incident
card and its stun or lethal choice, and drop the animated team. The simulation
models only the card, so no number here changes. The second cut is the contain
fight, leaving escape as the only ending.

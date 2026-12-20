# Dinopark mechanics, seat B: breach-first

This draft starts from the second half. A breach is frightening when every hit costs a named person, fair when every threat traces back to something the player placed, and personal when the level is the park the player built. I worked out what the breach needs, then the builder that produces it, and every part earns its place in both halves.

The design keeps every rule in the owner's notes and the frame. It adds three things the frame leaves open: investors pay for personal risk (the founder premium), breakages go to the most thrilling exhibits first, and you face the apex at the bunker door alone, only once. The simulation and the paper playtest forced all three. Section 2 lists the rules, section 3 the numbers, and `sim/results.md` the runs.

Number tags: **[D]** derived from the owner's notes, the frame or other numbers; **[M]** measured by the simulation in `sim/`; **[J]** my judgment. A table tags each number or column.

## 1. The design in one page

**A minute of building.** You drag a 6 by 6 pen onto the east shelf and drop a Tyrannosaurus in it. The thrill meter jumps. Wire would show it best, but the safety meter turns red: guests feel too much danger. You fit an electric fence (visibility 0.9 instead of 1.0) and a feeding deck, then slide the raptor pen to within 100 m of the triceratops so both get the predator-prey bonus. The 500 m regulation ring shows a gap at the far window. A station there costs $4M and $8k a day, and the valuation preview drops by about $44M. You bend the route back inside the ring instead.

**The whole builder act.** In the seed act (10 minutes) you place the visitor center and the lab, pick a first species and walk into its pen in first person; the game warns you, and nothing happens. Series A (35 to 45 minutes) builds the dinosaur viewing experience (DVE): pens, fences, viewing points, the guest route, the bunker and strongpoint, the regulator's stations and keeper tunnels, against live ratings. The puzzle is local: neighbours, the order guests meet them, and a shared fear budget.

**An operations day.** The console shows the park from above. A raptor alarm sounds. The nearest team leaves the station 400 m away. You choose stun (slower: two more guests hurt for a large animal, one for a pack) or kill (a $7M replacement and bad press). You stun, because it is cheaper. The raptor goes back in its pen and quietly learns the way out. After three days the bankers value the park.

**A minute of the breach.** The opening bell rings and the screen cuts to the bunker. The Tyrannosaurus you put 150 m from it tears the door open. Three of your six detail members die holding it. On the radio roll call the other three answer from stations across the park, and nobody is beside you. You light your one flare and slip past the Tyrannosaurus. At the overlook where guests watched it, three scavengers are feeding. Each takes a round, and you have twelve. Station 2 is 500 m on. You touch it: rounds refilled, the game saved, and Mendes waiting.

**The whole run.**

| Act | Minutes [J] | View | What happens |
|---|---|---|---|
| Seed | 10 | Top-down, one first-person walk | Visitor center, lab, first pen, the pen walk |
| Series A | 35 to 45 | Top-down | Design the DVE against live ratings |
| Operations | 15 | Console | Three days, at least three incidents, stun or kill, rebuild between days |
| Breach | 20 to 60 | First person | Escape the bunker, fix the breakages at your best exhibits, reach the strongpoint |
| Ending | 5 | First person | Escape, or contain after a strong IPO |

The breach lasts a median of 37 minutes for an unspoiled thrill-seeker and 29 for a prepared player [M], deaths included.

## 2. Rules

Each rule is one sentence, as the manual prints it.

### 2.1 The run and the island
1. A run has five acts in order: seed, Series A, operations, breach, ending.
2. The island is a grid of 40 by 24 squares, each 50 m on a side, and nothing can be built on water.
3. The seed round gives $15M and Series A gives $60M, and you can never spend more than you have.
4. Every part refunds in full until the park opens.

### 2.2 Placing the park
5. In the seed act you place the visitor center on the coast and the lab beside a path, then build your first pen.
6. In Series A you place parts in this order and may return to any earlier step: pens, viewing points, the guest route, the bunker and strongpoint, security stations, keeper tunnels.
7. A pen is a square sized by its species, and a roomy pen is two squares wider.
8. Pens may not touch: at least one square of open ground separates any two.
9. Each pen has one fence: wire, electric or wall.
10. Each pen has one viewing point on a side you choose: an overlook two squares out, a window against the fence, or a feeding deck over it.
11. A window or overlook that also reaches a second pen scores that pen at 80%; a deck sees only its own pen.
12. A pen's keeper gate is the middle of its fence on the viewing-point side.
13. The guest route starts at the visitor center and must reach every viewing point and keeper gate; it may branch and loop.
14. Every building must touch the route.
15. The strongpoint must stand at least 400 m from the bunker.
16. Regulation: every route square and the visitor center must lie within 500 m of a security station.
17. A keeper tunnel runs underground from the nearest staff building (bunker, lab or station) to one pen's keeper gate and is at most 700 m long.

### 2.3 Ratings
18. A viewing point's thrill is the species' thrill times the view's proximity times the fence's visibility.
19. A carnivore pen and a herbivore pen within 100 m of each other both get 20% more thrill.
20. Guests meet viewing points in order of walking distance from the visitor center, and a viewing point more thrilling than the one before it earns 15% more.
21. Each further sighting of a species counts half as much as the one before it.
22. A roomy pen shows its animal at 90%.
23. Park thrill is the sum of the viewing points' thrill.
24. Each viewing point adds fear equal to the species' danger times the view's fear factor times the fence's fear factor.
25. Safety is 100 minus 2.5 per point of fear plus 3 per security station, kept between 0 and 100.
26. Guests are comfortable at safety 50 to 80; each point below 50 costs 3% of guests and each point above 80 costs 1.5%, because the park feels tame.
27. A viewing point draws 60 guests a day per point of its thrill, up to its capacity.
28. The route carries at most 30 guests a day per square.
29. A ticket costs $40 plus $1 per point of park thrill.
30. Daily upkeep is the species' upkeep plus $8k per station, $2k per tunnel and $100 per route square.

### 2.4 Valuation and funding
31. Yearly profit is 365 times the daily ticket revenue minus the daily upkeep.
32. The multiple is 5, plus one tenth of park thrill, plus 0.5 per risk point.
33. Confidence starts at 100% and loses 4% for each guest hurt and each animal killed in operations, to a floor of 50%.
34. The valuation is profit times multiple times confidence, plus cash, and a park that loses money is worth its cash.
35. The park goes public when the valuation at the end of operations reaches $340M.
36. A valuation of $425M or more is a strong IPO and unlocks the contain ending.
37. A park below the gate gets a bridge round: one more operations day to rebuild with full refunds, then a new valuation.

### 2.5 Personal risk
38. The walk into your first pen in the seed act is required and records 1 risk point.
39. Walking into a pen to inspect it records 1 risk point and shows whether the pen stands on bad ground, which costs $0.5M to fix.
40. Filming the founder's footage on a feeding deck records 1 risk point and raises all thrill by 10%, once per park.
41. The game calls each of these dangerous, and none can hurt you in the first half.

### 2.6 Operations
42. Operations last three days, and each pen rolls for an incident each day.
43. The daily chance is 3% when the fence tier meets the species' strength, 15% one tier short, and 40% two tiers short.
44. Bad ground adds 10%, a predator-prey neighbour 5%, a keeper tunnel −5%, a roomy pen −4%, and the lab within 150 m −3%.
45. A day without an incident ends with one at the pen most likely to breach.
46. The nearest team, from a station or the bunker, responds, and you choose stun or kill.
47. The response hurts one guest per 250 m of distance for a carnivore and per 400 m for a herbivore.
48. A stun hurts one more guest for a pack species and two more for a large one, and the stunned animal learns the way out.
49. A kill costs the species' price for a replacement and 4% confidence in bad press.
50. You may rebuild between days.

### 2.7 The breach begins
51. The breach starts the moment the park goes public.
52. The apex, your most dangerous species, breaks into the command bunker.
53. The cull kills as many detail members as the apex's cull number, one fewer if the bunker is 300 m or more from the apex's pen, and one fewer if that pen is walled.
54. You leave the bunker alone by getting past the apex once, and a death at the door restarts you outside it.
55. Of the survivors, one per risk point waits at a security station, the station farthest from the bunker first, and the rest wait at the station nearest the bunker.
56. A radio roll call names every survivor and where each one waits.

### 2.8 Where the animals are
57. The apex hunts across the whole park.
58. An animal behind wire roams the park, behind electric it stays within 200 m of its pen, and behind a wall it stays home.
59. A pen on unfixed bad ground holds its animal as if its fence were one tier lower.
60. An animal stunned in operations roams the park whatever its fence.
61. A pen whose animal is out is open ground you can cross.
62. The lab's hatchery releases three raptors that roam the park.
63. Scavengers feed at every viewing point: three at an overlook, two at a window, one at a deck.
64. Roaming animals find you more often in a small park: their rate scales with 250 divided by the walkable squares, between 0.6 and 2 times.

### 2.9 Moving and fighting
65. You walk at 3 m/s, sprint at 6 m/s for 6 seconds, crouch silently at 1.5 m/s, and move at half speed in the jungle off the paths.
66. You carry a rifle with up to 24 rounds and up to 2 flares, and you leave the bunker with 12 rounds and 1 flare.
67. A raptor takes two rounds; a compy, a dilophosaurus or a scavenger takes one.
68. Rifle fire does not stop a large animal, and a lit flare turns it away 20% more often.
69. A fodder animal crouches for 0.8 seconds before it leaps, and a large animal's footsteps carry 60 m.
70. Touching a security station refills rounds and flares, collects the members waiting there, and saves the game.

### 2.10 The detail
71. You have six named detail members from the seed act, and they are the response teams in operations.
72. Every hit from a dinosaur is lethal to you.
73. When a lethal hit would land and a member is with you, the member appears, stops the threat and takes the hit: wounded out of the run against fodder, killed against a large animal.
74. When a lethal hit lands and no member is with you, you die and restart at the last station you touched, as you were when you touched it.
75. A member who is with you never dies offscreen.

### 2.11 Objectives and endings
76. The strongpoint door opens when every breakage is fixed.
77. Breakages sit at the keeper gates of your most thrilling exhibits, most thrilling first, added while the planned walk stays within 18 to 22 minutes, and there are always at least two.
78. If every gate is used and the walk is still under 18 minutes, relays at your most thrilling viewing points are added.
79. Fixing a breakage takes ten seconds and calls the nearest loose fodder pack to you, unless you came through a keeper tunnel.
80. A keeper gate in a pen whose animal is home notices you 60% of the time for a large animal and 80% for a pack, unless you arrive by tunnel.
81. At the strongpoint you choose escape by helicopter, or after a strong IPO, contain: re-arm the fences from the vault and hold it for three minutes.

## 3. The numbers

### 3.1 Economy

| Item | Value | Tag |
|---|---|---|
| Seed round, Series A | $15M, $60M | J |
| Lab, bunker, strongpoint | $5M, $3M, $3M | J |
| Route | $0.05M a square, $100 a day | J |
| Security station | $4M, $8k a day | J |
| Station's cost in valuation | about $44M ($4M + 365 × $8k × multiple 13.7) | D |
| Keeper tunnel | $0.3M a square, $2k a day, at most 14 squares | J |
| Fixing bad ground | $0.5M | J |
| Ticket | $40 + $1 per thrill point | J |
| Guests drawn per thrill point at a viewing point | 60 a day | J |
| Route capacity | 30 guests a day per square | J |
| Multiple | 5 + thrill/10 + 0.5 per risk point | J |
| Confidence loss | 4% per guest hurt or animal killed, floor 50% | J |
| IPO gate | $340M (9th percentile of the greedy builder's valuations) | M |
| Strong IPO | $425M (1.25 × gate) | D |
| Typical good park | thrill 52, 1,700 guests a day, $92 ticket, $36M a year, multiple 13.7, $380M to $410M | M |

### 3.2 Thrill

| Factor | Overlook | Window | Feeding deck | Tag |
|---|---|---|---|---|
| Proximity | 0.6 | 1.0 | 1.5 | J |
| Reach | 100 m | 50 m | over the fence | J |

| Factor | Wire | Electric | Wall | Tag |
|---|---|---|---|---|
| Visibility | 1.0 | 0.9 | 0.75 | J |

| Modifier | Value | Tag |
|---|---|---|
| Predator and prey within 100 m | × 1.2 | J |
| Build-up (more thrilling than the previous view) | × 1.15 | J |
| Panorama, second pen | × 0.8 | J |
| Roomy pen | × 0.9 | J |
| Founder's footage, park-wide | × 1.1 | J |
| Second, third sighting of a species | × 0.5, × 0.25 | J |

Worked example [D]: a Tyrannosaurus at a window behind wire scores 14; at a deck behind electric it scores 14 × 1.5 × 0.9 = 18.9.

### 3.3 Safety and comfort

| Factor | Overlook | Window | Deck | Tag |
|---|---|---|---|---|
| View fear | 0.4 | 1.0 | 1.8 | J |

| Factor | Wire | Electric | Wall | Tag |
|---|---|---|---|---|
| Fence fear | 1.0 | 0.6 | 0.3 | J |

| Rule | Value | Tag |
|---|---|---|
| Safety | 100 − 2.5 × fear + 3 per station | J |
| Comfort band | 50 to 80 | J |
| Below 50 | −3% guests per point | J |
| Above 80 | −1.5% guests per point, floor 40% | J |
| Tyrannosaurus deck behind wire | fear 16.2, safety −40.5 | D |
| Same behind electric | fear 9.7, safety −24.3 | D |

### 3.4 Capacity and valuation

| Item | Overlook | Window | Deck | Tag |
|---|---|---|---|---|
| Cost | $0.5M | $1.5M | $3.0M | J |
| Guest capacity a day | 500 | 300 | 150 | J |
| Scavengers in the breach | 3 | 2 | 1 | D (capacity ÷ 150) |

Valuation [D from rules 31 to 34] = 365 × (guests × ticket − upkeep) × (5 + thrill/10 + 0.5 × risk) × confidence + cash.

### 3.5 Species

| Species | Pen side | Price | Thrill | Danger | Strength | Upkeep a day | Cull | In the breach |
|---|---|---|---|---|---|---|---|---|
| Compsognathus | 150 m | $2M | 2 | 1 | 1 | $3k | 0 | pack of 6, 1 round each, leap 25% |
| Dilophosaurus | 150 m | $4M | 5 | 3 | 2 | $4k | 1 | pack of 3, 1 round each, leap 50% |
| Velociraptor | 200 m | $7M | 9 | 6 | 3 | $6k | 2 | pack of 3, 2 rounds each, leap 80% |
| Triceratops | 250 m | $6M | 5 | 3 | 2 | $6k | 1 | large, avoided 70% |
| Brachiosaurus | 300 m | $8M | 6 | 1 | 1 | $8k | 0 | large, avoided 85% |
| Tyrannosaurus | 300 m | $14M | 14 | 9 | 3 | $10k | 3 | large, avoided 55% |

All species numbers are [J]. Strength is the fence tier that holds the species in operations (wire 1, electric 2, wall 3). "Avoided" is the scripted average player's chance to get clear of a large animal that finds them, before the flare bonus.

### 3.6 Parts and their two meanings

| Part | Cost [J] | In the builder | In the breach |
|---|---|---|---|
| Pen | species price | Holds a species; size and neighbours set thrill and incidents | An arena; an empty pen is open ground and a shortcut |
| Wire fence | $0.05M a square | Full visibility, full fear, frequent incidents for strong species | The animal roams the whole park |
| Electric fence | $0.10M a square | Visibility 0.9, fear 0.6 | The animal lurks within 200 m of its pen |
| Wall | $0.15M a square | Visibility 0.75, fear 0.3, almost no incidents | The animal is home: its gate is inside an occupied pen |
| Overlook | $0.5M | Cheap, 500 guests, 0.6 proximity | Three scavengers feeding; a wide sightline |
| Window | $1.5M | 300 guests, full proximity | Two scavengers; a chokepoint at the fence |
| Feeding deck | $3.0M | 150 guests, 1.5 proximity, most fear | One scavenger; a perch over the pen |
| Guest route | $0.05M a square | Reaches every view; carries 30 guests a day a square | The spine of the level |
| Keeper gate | free | Where keepers enter | Where the breakage is |
| Security station | $4M, $8k a day | The 500 m regulation; response team base; +3 safety | Ammunition, save point, where scattered members wait |
| Keeper tunnel | $0.3M a square | −5% incidents | A safe way to a gate; a quiet repair |
| Command bunker | $3M | Response base for operations | The start; its distance from the apex's pen sets the cull |
| Strongpoint | $3M | The regulator's vault and helipad, 400 m from the bunker | The goal and the ending |
| Lab | $5M | Vets cut incidents within 150 m | The hatchery: three raptors |
| Visitor center | free | Where guests enter; the start of the route | Scenery; the route's root |

### 3.7 The breach

| Number | Value | Tag |
|---|---|---|
| Detail | 6 | J |
| Rounds, flares | start 12 and 1, carry 24 and 2 | J |
| Scripted player's aim per fodder animal | 85% | J |
| Apex finds you | 2% per 50 m walked, times the density factor | J |
| Roaming large animal, roaming pack | 1%, 1.2% per 50 m, times density | J |
| Lurking large animal, lurking pack | 6%, 8% per 50 m inside its 200 m zone | J |
| Home animal notices you at its gate | 60% large, 80% pack | J |
| Repair noise calls the nearest pack | 70% | J |
| Flare | +20% to get clear | J |
| Planned walk | 18 to 22 minutes at 150 m a minute, at least 2 breakages | J |

## The seven open questions, decided

### Q1. The DVE builder

**Choice.** Six part types on a 50 m grid, placed in the order of rule 6, under four constraints: pens never touch, the route reaches every view and gate, every route square lies within 500 m of a station, and the money stops at $75M. A few parts make many good layouts because each part's value depends on its neighbours: predator and prey within 100 m, a window that scores two pens, the order guests meet the views, and one shared fear budget. The station ring pulls the park together and route capacity pushes it apart. The greedy builder's IPO parks spread over 18 archetypes and all six shape classes, and no class holds more than 37% of them [M].

**Rejected: a ride track.** A coaster-style rail through the exhibits is the closer copy of Rollercoaster Tycoon, with a crisp ride rating. But a rail is one line, so every breach would be one corridor, and a vehicle needs its own physics, camera and rating. The branching route keeps the coaster's best idea, the build-up order, and gives the breach junctions and choices.

### Q2. Ratings and valuation

**Choice.** Rules 18 to 37 and tables 3.1 to 3.4. Thrill sells tickets and raises the multiple. Fear is capped by the comfort band, because guests want some danger but not much. Capacity sits on each viewing point and each route square. Cost enters twice: the $75M budget caps what you build, and upkeep cuts profit, so a station costs about $44M of valuation. The gate is $340M, so a strong player clears it at the first valuation 91% of the time [M] and a bridge round catches the rest. Personal risk adds 0.5 to the multiple per point (rule 32); Q6 explains why.

**Rejected: one danger dial with a sweet spot.** It is the simplest thing to show. One number cannot be placed on a map, so it gives no puzzle, and a prepared player could read the breach difficulty straight off it. Thrill and fear come from the same views but add up differently: thrill rewards the best views and decays on repeats, while fear adds every view at full weight. The placement puzzle lives in that gap.

### Q3. Operations and small breaches

**Choice.** Three console days, at least one incident a day, a team from the nearest station or the bunker, and stun or kill. The prices make stun the obvious choice: a kill costs the animal's price plus 4% confidence, a stun one or two more hurt guests. The real cost of a stun arrives in the breach, when the animal roams (rule 60). Operations sets up three wrong expectations on purpose: breaches are local and priced in dollars, stations are response posts, and the founder watches from a safe console. The breach reverses all three: it is everywhere, stations are ammunition and lives, and the console is the first room the apex enters.

**Rejected: no operations act.** Going straight from builder to breach saves the most work. Without operations the breach has no setup, stun and kill have no consequence, and the detail members are strangers when they die. The console is where the player learns their names.

### Q4. The park-to-level generator

**Choice.** `generateBreachLevel(park, risk, seed)` reads only the park and runs seven steps.

1. The apex is the most dangerous species; a tie goes to the lower fence.
2. The cull and the scatter follow rules 53 and 55.
3. Each animal's state follows from its fence, its ground and its operations history (rules 57 to 60).
4. The walk graph holds route squares, buildings, keeper gates and the pens of animals that are out, with tunnels as edges.
5. Spawns follow rules 62 to 64.
6. Shortest paths join every key point. A lurk zone counts three times its length, and a home gate costs 15 squares more unless the path arrives by tunnel.
7. Objectives follow rules 77 and 78. The seed only breaks ties and rolls dice.

On a **linear park**, a chain of exhibits running out from the dock, step 7 takes the best exhibits along the line, as many as four when they sit close. The level runs out and back, and the choices are when to detour to a station and whether to cut through an empty pen. On a **sprawling park**, a hub with spokes, the same step picks exhibits on different spokes. The player plots the order, and the stations between the spokes become the decisions. Section 5 shows both.

**Rejected: a breakage at every exhibit.** It shows the most park. Version 1 of the simulation measured the cost: sprawling parks ran to 61 minutes at the 90th percentile [M]. Trimming by walking time made it worse, because a prepared player could place a dangerous exhibit far out and have it trimmed. Thrill order fixes both problems: the walk has a budget, and your headline exhibit is always on it.

### Q5. The first-person half

**Choice.** Rules 65 to 75. Walk, sprint, crouch and use. The rifle kills fodder; large animals cannot be shot down and must be avoided, with flares to help. Every hit is lethal and is taken by a detail member who appears: wounded out against fodder, killed against a large animal. The cull opens the breach, the roll call says who waits where, and death returns you to the last station you touched.

**Rejected: a health bar with the detail as extra lives.** It is the genre default and it forgives aiming errors. With a health bar, hits become routine and detail deaths become rare. The owner's Alien reference asks for every hit to cost a person you can name.

### Q6. Twist resistance

**The argument.** A prepared player wants three things: lives early, few loose animals, and short exposure. Each one costs valuation, and the gate leaves little valuation to spend.

- **Lives** come from a small cull and little scatter. A small cull needs the bunker 300 m from the apex, which slows every operations response near the apex's pen. Little scatter keeps members at the station nearest the bunker, and it means no inspections and no footage, which costs 0.5 of multiple per point and leaves bad ground unfound.
- **Contained animals** need electric fences or walls, which cost visibility (0.9 and 0.75) and money. A walled animal stays home, and rule 77 makes the best exhibits the breakages, so a walled headline animal means walking into its occupied pen or buying a tunnel at $0.3M a square.
- **Short exposure** cannot be bought. The generator fills 18 to 22 minutes of walking whatever the park's size, and a smaller park packs its roaming animals tighter (rule 64).

Every lever moves the same valuation that the gate demands. That is the frame's pillar: the prepared player plays "the most dangerous park I can survive", and the unspoiled player plays "the best park I can build".

**The evidence.** Version 1 had no founder premium. Its twist-aware builder skipped every optional risk action, so that 1.6 members on average left the bunker with you, and added one tunnel. Its median build survived 92% of breaches against 44% for the greedy builder [M]: a dominant build. Version 2 added the founder premium and thrill-ordered breakages and moved the gate to $340M. Version 3 made the bunker door happen once (section 6). A twist-aware search with nine times the budget then found the old recipe on 7 of 45 islands, at 82% to 100% survival [M], so version 4 sends unscattered members to the station nearest the bunker. In version 4 the twist-aware builder's median build survives 59% against 44% for the greedy builder; 3% of its IPO parks reach 75%, and its most common archetype covers 16% of them [M]. The survival costs $33M of median IPO valuation. Nine times the search lifts the median to 67%, and no build passes 83% [M].

**Example builds.** On the island of section 4 the prepared player survives 68% of breaches, the careful player 49% after a bridge round, and the thrill-seeker 43% [M].

**Why an unspoiled first run is winnable.** Death costs time, not the run: you restart at the last station (rule 74). The greedy builder's breaches average 1.0 reloads, and all of them are completed [M]. The unspoiled player also gets something the prepared player gives up: 49% of greedy runs unlock the contain ending against 11% for the twist-aware builder [M].

**Rejected: hide or randomise the breach.** If the breach did not depend on the park, knowing the twist would not help, but the park would no longer be the level. Fairness requires that the prepared player gains something, and they do: about 14 points of survival.

### Q7. Pace and tone

**Choice.** The beats of a two-hour run:

| Minute [J] | Beat | Tone |
|---|---|---|
| 0 | Dock, lab, first species | Wonder |
| 6 | The seed pen walk in first person: "Entering an active pen is dangerous." Nothing happens. | Unease, then relief |
| 10 to 50 | Series A: the puzzle of thrill against fear | Management, pride |
| 50 to 65 | Operations: three alarms, named teams, stun or kill | Control |
| 65 | The bell; cut to the bunker; the cull; the roll call | Shock |
| 66 to 105 | The breach: the door, the first station, your best exhibits, empty pens | Dread, then grit |
| 105 to 115 | The strongpoint: escape, or contain after a strong IPO | Release |

The cut is a hard cut on the IPO bell with no warning in the user interface. The endings name the detail one by one: alive, wounded or dead. Escape saves you and loses the park. Contain asks for three more minutes in the vault with whoever is left, and in return the park reopens under your name.

**Rejected: permadeath.** It makes the lives matter most. A two-hour run lost at minute 100 is a refund request. Station saves keep deaths costly in time and in the detail's lives without ending the run.

### What I cut or merged, and what to cut first

I cut ride vehicles, staff paths, terrain beyond water, guest rescue, a health bar, a second weapon, detail hiring and any failure ending for the IPO. I merged the frame's "send the detail on errands" into the scatter itself, and the per-platform tests into one founder's footage. If the build runs late, **cut the operations console first**: replace it with incident cards that offer stun or kill at the same prices. The card keeps every number that the breach reads, and it drops a real-time map, unit pathing and a camera. Panoramas are the second cut.

## 4. Three example parks

The simulation's builders made all three parks on the same island (seed 11), and `sim/examples.js` drew them. Every rating is measured [M]. Legend: `@` visitor center, `L` lab, `B` bunker, `X` strongpoint, `S` station, `#` route, `O` overlook, `W` window, `F` feeding deck, `G` keeper gate, pen borders `:` wire, `+` electric, `=` wall, and pen letters `t` rex, `r` raptor, `d` dilophosaurus, `k` triceratops, `b` brachiosaurus, `c` compsognathus, `~` water. Empty rows are cropped.

**4.1 The careful first-timer** keeps guests comfortable (safety 55 or more), keeps carnivores off wire, stuns in operations and stays out of the pens. Its first park is worth $224M against the $340M gate. The bankers call it tame and ask to see the founder in the pens. In the bridge round the player inspects every pen, films the footage (risk 1 becomes 7) and rebuilds:

```
..::::::....~~~~~~~~~...................
..:bbbb:.....~~~~~~~....................
..:bbbb:......~~~~~.....................
..:bbbbGW.......~.......................
..:bbbb:###################.............
..::::::O.........~~~#....#X............
....#####........~~~~#....##............
@####L++G+........~~~#+++..###..........
....S.+rr+.........~O#Gd+....###+++++...
......+rr+...++++++..#+++......#+kkk+...
......++++...+tttt+..#S....~~~.WGkkk+...
.............+tttt+..#.....~~~~.+kkk+...
.............+tttt+..#....~~~~~.+++++...
.............+tttt+###.....~~~..........
.............+++G++#B......~~~..........
................F###........~...........
```

**4.2 The thrill-seeker** maximises valuation and takes every risk the game offers:

```
........@...............................
........#........~......................
......###.....~~~~~~....................
.....##......~~~~~~~....................
....##......~~~~~~~~~...................
....#........~~~~~~~......++++++........
....#.........~~~~~.......+tttt+........
....#.....L.....~.........+tttt+........
..##############..........+tttt+........
..#..X....S::::#..~~~.....+tttt+........
..#::::::..:rr:#.~~~~.....+++G++........
..#:bbbb:..:rrGW#.~~~........#....B.....
..#:bbbb:..::::.##.~.......S.O#######...
..WGbbbb:.####################.:::::#...
...:bbbb:##................~~~.:kkk:#...
...::::::#.................~~~~:kkkGW...
......W###................~~~~~:kkk:....
.....+G+...................~~~.:::::....
.....+d+...................~~~..........
.....+++....................~...........
```

**4.3 The player who knows the twist** starts from the thrill-seeker's park and trades valuation for survival. It moves the bunker 800 m from the Tyrannosaurus, tunnels from the east station to its gate, and keeps every risk point because the founder premium pays for them:

```
........@...............................
........#........~......................
......###.....~~~~~~....................
.....##......~~~~~~~....................
....##......~~~~~~~~~...................
....#........~~~~~~~....................
....#.........~~~~~.......++++++........
....#.L.........~.........+tttt+........
..########B...............+tttt+........
..#......#S::::...~~~.....+tttt+........
..#::::::#.:rr:..~~~~.....+tttt+........
..#:bbbb:#.:rr:...~~~.....+++G++........
..#:bbbb:##::G:....~.......S.########...
..WGbbbb:.###W###############O#:::::#...
...:bbbb:.#........X.......~~~.:kkk:#...
...::::::.#................~~~~:kkkGW...
........W##...............~~~~~:kkk:....
......::G::................~~~.:::::....
......:ddd:................~~~..........
......:ddd:.................~...........
......:ddd:.............................
......:::::.............................
```

| Measured [M] | Careful, after the bridge | Thrill-seeker | Knows the twist |
|---|---|---|---|
| Exhibits (fence, view) | T. rex (electric, deck), triceratops (electric, window), raptor (electric, overlook), dilophosaurus (electric, overlook), brachiosaurus (wire, window) | raptor (wire, window), T. rex (electric, overlook), dilophosaurus (electric, window), brachiosaurus and triceratops (wire, window) | as the thrill-seeker, with the dilophosaurus roomy on wire and a tunnel to the T. rex |
| Thrill, safety | 52.3, 64 | 52.0, 67 | 52.0, 64 |
| Guests a day, ticket | 1,680, $92 | 1,700, $92 | 1,700, $92 |
| Profit a year, multiple (risk) | $36.3M, 13.7 (7) | $36.1M, 13.7 (7) | $35.7M, 13.7 (7) |
| Stations, tunnels, route squares | 2, 0, 58 | 2, 0, 75 | 2, 1, 66 |
| Bunker to the T. rex pen | 100 m | 150 m | 800 m |
| Operations | four incidents, all stunned | raptors stunned three times, triceratops killed | the same |
| Valuation at the IPO | $379M | $409M | $404M |
| Shape | loop, sprawling | hub, sprawling | hub, sprawling |

## 5. The levels the generator makes from them

All figures come from `generateBreachLevel` and 200 scripted plays per level [M]. "Planned" is the walk the generator budgets, with no fights or reloads.

**5.1 The careful first-timer (sprawling loop).** The bunker is 100 m from the Tyrannosaurus, so the cull is 3, and risk 7 scatters all three survivors: two to the west station by the dock, one to the central station. The Tyrannosaurus hunts, and the stunned raptors and the brachiosaurus roam. The careful player's electric fences keep the triceratops and dilophosaurus lurking, and their zones cover the central station, so the middle of the loop becomes slow ground. The objectives are the T. rex gate (thrill 23.9, from the deck), in an empty pen 100 m from the bunker, then the raptor gate by the dock. Spawns: three hatchery raptors at the lab and eleven scavengers at five views. Planned 2,900 m and 25 minutes; measured 49% clean, median 40 minutes, 0.7 reloads.

**5.2 The thrill-seeker (sprawling hub).** The bunker is 150 m from the Tyrannosaurus, so the cull is 3, and risk 7 scatters all three survivors: two to the west station by the lab, one to the east station. The raptors roam because they were stunned three times; the brachiosaurus and triceratops roam because they are on wire; the dilophosaurus lurks to the south-west. The breakages in thrill order are the raptor gate (13.7) and the T. rex gate (13.3), on different spokes, and the strongpoint sits far west, 1,650 m from the T. rex gate. The player plots the order. Planned 2,050 m and 20 minutes; the traced play walked 4,550 m with its detours for members. Measured: 43% clean, median 41 minutes, 1.0 reloads.

**5.3 The player who knows the twist (sprawling hub).** The bunker sits 800 m west by the lab, so the cull is 2. Risk 7 scatters all four survivors, two at each station. The objectives are the same two gates, but the T. rex gate is reached through the tunnel from the east station, so its repair is quiet. The walk is shorter because the bunker, the west station and the raptor gate sit together. Planned 1,950 m and 19 minutes; measured 68% clean, median 19 minutes, 0.4 reloads. The extra survival cost $19M of expected valuation [M].

**5.4 A linear park.** On island 5 the thrill-seeker built a corridor running east from the dock:

```
......+++.........~~~~~~~...............
.###O#Gd+.........~~~~~~~~..............
##..#.+++........~~~~~~~~...............
@...#.............~~~~~~~++++++....~....
....#.............~~~~~~~+tttt+..~~~~...
....#................~...+tttt+.~~~~~~..
....#..............####O#Gtttt+.~~~~~~~.
....##......:::....#X.S#.+tttt+..~~~~~..
.....##.S...:cGF####...#L++++++..~~~~~..
......#####.:::#.......######O#.:::::...
......#:::######............B###:kkk:...
......FGd:.................::G:WGkkk:...
.......:::........~~~~~~~..:rr:.:kkk:...
.................~~~~~~~~..:rr:.:::::...
..................~~~~~~~..::::.........
```

The corridor packs the exhibits close, so four breakages fit the walking budget: the triceratops gate (thrill 18.5, from the predator-prey and build-up bonuses), then the T. rex, raptor and compy gates. The first three sit with the bunker at the east end, and the compy gate lies west of the strongpoint. The level is a corridor: clear the east cluster, walk west past the strongpoint to the compy gate, and come back. The decisions are whether to fetch the two members at the far-west station before the east cluster, and when to cut through empty pens. The small park gives a density factor of 1.51, so roaming animals find you more often. Planned 1,850 m and 21 minutes; measured 34% clean, median 44 minutes, 1.1 reloads.

## 6. Paper playtest: ten minutes of the thrill-seeker's breach

The park is 4.2 and the level is 5.2. The dice are the traced play (`node sim/examples.js --rules v4 --seed 11 --trace 1`) under the final rules. Timestamps are judgment: walking at 3 m/s (rule 65) and about 20 seconds per fight. The section runs from the bell to the west station, a little over ten minutes. The detail is Okafor, Reyes, Lindqvist, Mendes, Abara and Kowal.

**The first pass found a broken beat.** Under version 2 this seed killed the player at the bunker door three times running: alone, they restarted in the bunker, where the Tyrannosaurus was. Nothing they chose changed between deaths. A bodyguard who always left with you fixed the loop but raised the twist-aware median to 88% on 40 seeds, which is dominant, so I dropped it. Rule 54 is the fix that stayed: you pass the door once, and a death there restarts you outside. Version 3 added only that rule. The beats below run under the final rules, which play this breach the same way.

1. **0:00, the bell.** The game cuts to the bunker camera. The Tyrannosaurus you penned 150 m away comes through the wall, and Okafor, Reyes and Lindqvist die holding the door. On the roll call Mendes answers from the east station, Abara and Kowal from the west station, and nobody is with you. *No decision:* this is the bill for the bunker's position and seven risk points.
2. **0:30, the door.** The Tyrannosaurus stands between you and the door. *Decision:* light your one flare (75% to get clear) or keep it for the walk (55%); hiding fails, because a hunting apex does not leave. The player lights it and dies anyway, the 25% case, and restarts outside with 12 rounds and the flare back.
3. **1:00, which way.** *Decision:* walk 500 m to the east station for Mendes, walk 300 m to the T. rex gate alone with the apex on the same ground, or walk 1,600 m to the west station for two members. The player chooses Mendes, because every hit is lethal and one member is one more chance.
4. **2:30, the T. rex overlook.** Three scavengers are feeding where 500 guests a day watched the Tyrannosaurus. *Decision:* shoot (one round each, 85%, and a miss gives a 35% leap) or skirt through the jungle at half speed for twice the exposure to the apex. The player shoots: three rounds, three kills.
5. **4:15, the east station.** Touching it refills you to 24 rounds and 2 flares, saves the game and adds Mendes. *Decision:* fix the T. rex gate 250 m away now, with one life, the apex close and a 70% chance that the repair calls a pack, or walk 1,100 m west for two more lives first, through the herbivores' ground and past the raptor window. The player goes west. It is the best decision of the ten minutes: both options are sound, and both follow from the park.
6. **4:45 to 7:30, the crossings.** Brachiosaurus twice and triceratops twice: both roam because they were on wire, and neither can be shot. *Decision each time:* flare, crouch and wait, or sprint. The player spends both flares on the brachiosaurus (85% becomes 97%) and meets the triceratops twice at 70%; both pass, a 49% outcome. A human would save the flares for the triceratops, one reason the scripted figures are conservative [D].
7. **8:30, the raptor window.** Two scavengers are at the window. *Decision:* shoot, or cross the empty raptor pen (rule 61) to skip the window and come out 100 m nearer the station. The player shoots. One scavenger leaps, and Mendes steps in and is wounded out.
8. **9:30, the raptors.** The three raptors stunned on all three operations days have learned the way out. *Decision:* stand and fire with nobody left to take a hit (two rounds each), or run for the station with a pack that leaps 80% of the time. The player stands, spends six rounds, and no leap lands. Operations set this up three times with "raptor stunned, 1 guest hurt".
9. **11:30, the west station.** Abara and Kowal join, and the game saves. The raptor gate is 300 m away with its animals dead, so its repair will be quiet. The T. rex gate is 1,000 m back east, and the hatchery's three raptors are still loose.

**What the ten minutes show.** Every threat traces to a choice: the cull to the bunker's position, the scattered detail to the risk points, the crossings to wire, the scavengers to the views, and the raptors to three stuns. No beat in the ten minutes is dull. The last leg, 1,650 m to the strongpoint, has no Tyrannosaurus meeting about 44% of the time [D: e^−(0.02 × 1.23 × 33)]. I kept it: a quiet walk while the apex hunts is dread, not dead time.

## 7. Data shapes

The builder writes `ParkState`; `generateBreachLevel(park, risk, seed)` reads it and returns `BreachLevel`. Cells are indices `y * 40 + x`.

```ts
type Cell = number;
type SpeciesId = 'compy' | 'dilo' | 'raptor' | 'trike' | 'brachio' | 'rex';
type Fence = 'wire' | 'electric' | 'wall';
type View = 'overlook' | 'window' | 'deck';
type Side = 'N' | 'E' | 'S' | 'W';

interface Species {
  id: SpeciesId; name: string; penSide: number;          // squares
  price: number; upkeepPerDay: number;                    // $M, $k
  thrill: number; danger: number; strength: 1 | 2 | 3;    // strength = fence tier that holds it
  cull: number;
  breach: { kind: 'pack'; size: number; rounds: number; leap: number }
        | { kind: 'large'; avoid: number };
}

interface PartDef {                                       // one row of table 3.6
  id: 'pen' | Fence | View | 'route' | 'station' | 'tunnel' | 'bunker' | 'strongpoint' | 'lab' | 'visitorCenter';
  cost: number; costPer: 'each' | 'square'; upkeepPerDay: number;
  builderMeaning: string; breachMeaning: string;
}

interface Exhibit {
  id: string; species: SpeciesId; anchor: Cell; roomy: boolean;
  fence: Fence; view: { type: View; side: Side; cell: Cell };
  gate: Cell; tunnelFrom?: Cell;
  inspected: boolean; badGround: boolean;                 // badGround is hidden until inspected
}

interface ParkState {
  rulesVersion: string; islandSeed: number;
  island: { w: 40; h: 24; water: Uint8Array };
  visitorCenter: Cell; lab: Cell; bunker: Cell; strongpoint: Cell;
  route: Cell[]; exhibits: Exhibit[]; stations: Cell[];
  cash: number; footageFilmed: boolean; risk: number;     // 1 + inspections + footage
  detail: { name: string }[];                             // six, named in the seed act
  operations: { day: number; exhibit: string; action: 'stun' | 'kill'; hurt: number }[];
  learnedWayOut: string[];                                // exhibits stunned in operations
  ratings: { thrill: number; safety: number; guests: number; valuation: number };
  ipo: 'below' | 'ipo' | 'strong';
}

type AnimalState = 'hunt' | 'roam' | 'lurk' | 'home';

interface BreachLevel {
  seed: number; apex: string;
  culled: string[];                                      // nobody leaves the bunker with you
  waiting: { station: Cell; members: string[] }[];
  animals: { exhibit: string; state: AnimalState; zone?: Cell[] }[];
  spawns: { kind: 'apex' | 'hatchery' | 'scavengers'; at: Cell; count: number }[];
  walkable: Uint8Array; tunnels: { from: Cell; to: Cell; length: number }[];
  objectives: { kind: 'gate' | 'relay'; at: Cell; exhibit?: string; thrill: number }[];
  checkpoints: Cell[];                                    // the stations
  strongpoint: Cell; endings: ('escape' | 'contain')[];
  density: number; plannedMeters: number; plannedMinutes: number;
}
```

## 8. Risks

1. **The gate is tuned to an optimiser.** The gate sits at the 9th percentile of a builder that tries 5,000 layouts. The careful first-timer in section 4 misses it by $116M on the first valuation. If human players stall in bridge rounds, the run passes two hours. *Measure:* in playtests, the share of first-time players who clear the gate by minute 70, and their bridge rounds. Below 80% means lower the gate toward the greedy builder's 5th percentile and rerun the dominance test.
2. **A stronger prepared player.** Every survival figure assumes an 85% shot, fixed escape chances and a bounded search, and more search already buys more survival: the median twist-aware build rises from 59% at the simulation's budget to 67% at nine times it [M]. *Measure:* log hits, leaps and escapes per encounter in the first-person prototype, fit them by skill band, feed them to `sim/`, and rerun the dominance test at nine times the search for the top band. A median above 75% means raising tunnel prices or the founder premium.
3. **The twist reads as a cheat.** A diligent player who inspected every pen finds the detail scattered and may blame the game, not their choices. *Measure:* a one-question survey after the breach ("Could you have seen this coming?"), the share of second runs that change risk actions, and deaths in the first five minutes of the breach. That last number caught the death loop in section 6. A median below "somewhat" means the warnings in the builder are too quiet.

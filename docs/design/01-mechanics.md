# Dinopark mechanics

The one mechanics document Dinopark version 1 is built from. It merges five drafts
under the coordinator's rulings R1 to R16 (`drafts/judges/rulings.md`) on seat-a as the
base, in seat-a's terms and units, with rules renumbered from 1. It keeps the frame
(`00-frame.md`) except in three places the simulation settles: the seed act takes 12
minutes against the frame's 10, operations may bring four console breaches against its
two or three (rule 48), and a bridge round takes the run to about 127 minutes against its
120. Section 13 traces every rule and every owner row read another way.

**Marks.** **[J]** judgment. **[D]** derived by arithmetic; "[D, hand]" is worked by
hand here and recomputed by the merged simulation. **[Ma]** measured by seat-a's
simulation (run C, `drafts/seat-a/sim/results.md`). **[U]** unmeasured: a ruling or
this document changed or added the rule, and the number holds until the merged
simulation runs. No simulation was run for this document.

**Scale.** A cell is 50 m on paper, so the 500 m regulation is ten cells. The world draws
a cell `CELL_WORLD_METRES` wide (24 by default). Rules and signs use cells and paper
metres; first-person speeds are world metres a second.

## 1. The design in one page

**A minute of building.** You drop a tyrannosaurus into a 5-by-5 pen three cells from the
stegosaurus, so it glows hungry. You route the walk to reach it last, after six quiet
cells of forest, for the reveal and the finale. A feeding deck at its fence pushes fear
to 8.1, so you swap it for a glass tunnel earlier in the walk and fear settles at 6.6.
One stretch of walk turns red, more than 500 m from a station along the paths; rather
than pay $10M you bend the walk back past the station you have.

**The whole builder act (about 50 minutes).** The seed round buys the visitor center,
the lab (the game places both, R34) and a demo pen (R31: no walk into it). Demo day
turns it into a Series A of about $100M for three or four exhibits, the walk that orders
their moments, the stations the regulation forces, the bunker and the strongpoint. An
inspection, an errand and the test ride are called dangerous and pay in the builder.

**An operations day (about 3 minutes).** Thirty seconds of guests, then a siren: the
raptors are through the wire. You pick the west station's team, choose stun to avoid the
kill fee, and watch its dot walk seven cells. Two guests are hurt at the raptor deck.

**A minute of the breach.** The IPO bell cuts to black. The tyrannosaurus you sold to
investors is through the bunker wall and three of your detail die holding it. The radio
names the rest: Okafor beside you, Dana at the west station "since the raptor-pen
inspection". At the stegosaurus deck three compy packs are feeding where guests stood
that morning; a leap that would kill you becomes Okafor stepping in front of it. A roar
to the east: the tyrannosaurus will come within 150 m of walking.

**The whole run (about 115 minutes).**

| Minutes | Act | View |
|---|---|---|
| 0 to 12 | Seed, demo day | top-down (R31: no first-person walk) |
| 12 to 52 | Series A | top-down (R31, R33: the risky acts are choices) |
| 52 to 70 | Operations, six days, the drill, the IPO | console |
| 70 to 72 | The bell, the cull, the roll call | first person |
| 72 to 107 | The breach: members, relays, strikes | first person |
| 107 to 112 | The strongpoint: escape, or contain past the line | first person |
| 112 to 115 | The ending card | card |

A bridge round adds about 12 minutes [J].

## 2. The rules

Each rule is one sentence as the manual would print it, except the rules marked
**design only**, which are true in the code and never appear in any text the player can
read (R2). No text before the IPO bell shows rules 61 to 94, so the breach stays a
surprise to a player who has not been told (pillar 1, O35). Every number in a rule is [J]
unless section 3 marks it otherwise; the speeds in rules 49 and 80 are new and [U].

### 2.1 The seed act

1. A run has five acts in order: the seed, Series A, operations, the breach and the ending.
2. The site is 30 by 20 cells of 50 m; the map seed draws one river, two ridges and four forest patches, and nothing can be built on or across water.
3. Your security detail is six named members, hired with the seed round, in a fixed roster order.
4. The seed round pays $28M; the game places the visitor center ($6M) on the south edge and the lab ($6M) beside it before you start (R34; this rule had you place them, the lab on any dry cell), and you place one demo pen holding a gallimimus, a stegosaurus or a dilophosaurus.
5. You do not walk into the demo pen: you have no body before the break, and the demo is presented as soon as its pen and viewing point stand (R31 overturns this rule, which had you walk into the demo pen once in first person, warned, recording no risk).
6. **Design only:** nothing in the first half can hurt the player.
7. On demo day investors score the demo moment's thrill before its bonuses (awe times proximity times visibility); below 3 you rebuild the demo, otherwise Series A pays $80M plus $3M per point.
8. Unspent money carries over and counts toward valuation at face value.

### 2.2 Series A: pens and animals

9. A pen is a square whose side the species sets (3, 4 or 5 cells), and pens may not touch each other, water or buildings.
10. A pen costs $2M, $3M or $5M by side, plus its animal's price.
11. Every animal delivery costs $5M, unless you send a detail member on an errand to escort it, which waives the fee and adds 8 risk.
12. A pen comes with a tier-1 wire fence; tier 2 (electric) costs $0.25M and tier 3 (moat and wall) $0.6M per cell of fence length, and a pen's fence is four times its side long.
13. A pen's outer ring of cells is its fence, and its gate is the fence cell nearest the walk.
14. A pen at least one third forest is a habitat: it breaches 4 points less a day and its moments lose 20% visibility.
15. A predator whose pen is within 3 cells of a herbivore pen is hungry: its moments are worth 20% more, it breaches 4 points more a day, and it is one point stronger in the breach.
16. A keeper tunnel runs underground from the lab to one pen for $0.4M per cell of its length, and that pen breaches 4 points less a day.
17. Each pen hides a defect 35% of the time, decided by the map seed and the pen, which adds 6 breach points a day until an inspection finds it.

### 2.3 Series A: the guest walk and its moments

18. The guest walk leaves the visitor center, passes your viewing points in the order you set, and returns; it may reuse its own path, and you pay for each cell once.
19. Path costs $0.2M a cell and a glass tunnel through a pen $1.5M a cell.
20. A viewing point stands on the walk facing one pen, at the fence (gap 0), near (gap 1) or far (gap 2), and on a ridge cell it sees one cell farther.
21. A platform costs $2M; a feeding deck costs $4M, must stand at the fence, and makes its pen breach 4 points more a day.
22. Every viewing point and every glass tunnel is a moment, and a glass tunnel counts as inside the pen, where the fence tier changes neither its visibility nor its fear.
23. A moment's thrill is the species' awe times proximity times visibility times novelty times its bonuses (table 3.2).
24. The first moment of a species counts in full, the second counts a quarter, and later ones nothing. *(R83: it was a half and then a quarter for ever, so a $2M platform on a pen already seen always added guests, and one Series B rebuild bought twenty of them.)*
25. A moment reached after five or more walk cells without a moment is a reveal and is worth 25% more.
26. The last moment of the walk is the finale and is worth 50% more.
27. Every stretch of more than 12 walk cells without a moment is a lull and costs 3 thrill.
27b. **(R85.)** Every walk cell guests walk again (a spur's way back, rule 118, and the cell it leaves from) costs 0.15 thrill (`BONUS.walkBackThrill`).
28. A moment's fear is the species' menace times its proximity fear times its fence fear, 20% more on a deck, and the park's fear is the mean of its three scariest moments. *(Amended, R84: the three scariest animals, each at its scariest moment. A second look at the same animal is not a second scare, so a platform and a deck at one tyrannosaur no longer fill two of the three and push the owner's raptors into "too scary".)*
29. Guests want fear from 4 to 7; each point below 4 costs 10% of appeal, each point above 7 costs 15%, and appeal never falls below 40% of thrill.
30. Appeal is the park's thrill times that fear fit.

### 2.4 Series A: money

31. Guests a day are 40 times appeal, up to capacity: 400 per platform, 300 per deck, 500 per glass tunnel, and 8,000 at most. *(R83: 4,000 before; with one ticket price that cap would make every large park worth the same.)*
32. A ticket costs $80 (R83, R85, R86, R92: $88 from R86 until the four-day week, the cheaper operating base and the demo seen from Series A's first frame put the careful player over the gate), and revenue is guests times ticket times 365. *(R83: it was $30 plus $1 per point of appeal, so appeal paid twice, in guests and in each ticket, and value grew with the square of the park.)*
33. Operating cost is $4M a year plus $1M per station, $1M per pen and 10% of the animals' prices (R67: a station's upkeep was $3M, which made the stations the regulation needs take most of a first-timer's park; see `docs/design/economy-account.md`).
34. Your headline is your most menacing species that a moment on the walk sees, or, when no moment sees any, your most menacing species (on a tie, the one in the larger pen, then the one placed first), and the multiple is 6 plus its menace times the closeness of its closest moment: inside or at the fence 0.5, near 0.3, far 0.15, never seen 0. **(R67: the headline was the most menacing species whether seen or not, so a pen placed before its viewing point dropped the multiple; the breach's beast follows the same headline, rule 61.)**
35. Valuation is yearly profit times the multiple, plus unspent cash; a park that loses money is worth its cash, since a loss is not multiplied (R69).

### 2.5 Series A: security and buildings

36. Every cell of the walk must be within 500 m (10 cells) of a security station, measured along the walk and the station's service road, and the game states the rule as "Regulations require a security station located within 500m of all public areas."
37. A security station costs $10M.
38. Every building gets a free service road to the nearest cell of the walk.
39. The command bunker costs $4M and goes on any dry cell.
40. A bunker at least 12 cells (600 m) in a straight line from every pen is a bolt hole.
41. The strongpoint costs $6M, stands at least 10 cells from the bunker and within 10 cells of the walk, and halves the chance that a breach within 10 cells of it hurts guests.

### 2.6 Series A: risky acts

42. An inspection is a choice in the builder that resolves at once and says what it found in a line (R33; R31 overturns the first-person walk into the pen): it adds 8 risk, gives the pen its sweet spot (its moments are worth 15% more), and finds and fixes its hidden defect if it has one.
43. The test ride is booked on the console between days and taken the next operations day, with no first-person scene (R33; this rule put you on the feeding deck in first person); it adds 10% to the IPO valuation and adds 10 risk, and you may take it once.
44. Before every risky act the game warns that it is dangerous; before the break it names no detail member, though each act still records the member it involves: the inspection's cover, the errand's escort or the ride's spotter (R37; R26 had the warning name them).
45. Your risk is the sum of your risky acts' points, and the game keeps the acts in the order you took them.

### 2.7 Operations

46. **(R93.)** Operations last four days (`OPERATIONS.days`), each played as 10 seconds of sped-up guests on the console; they were six of 30, which a stranger spent watching. Four is the fewest in which a park's danger can show itself and Series B can land: two days of takings and sirens before the board pays, two after to show what it bought. A day begins by itself unless the clock is paused, Series B waits to be spent or the bell is due: the clock stops only for something the player decides (a siren, Series B, the bell). The last day's report (rule 68 of R68) stays up while the next day runs.
47. **(R94.)** Each day each pen breaches with chance 2% times its animal's menace (the red bar) times its fence's share (wire 1, electric 0.5, moat and wall 0.25), adjusted by rules 14, 15, 16, 17 and 21, never below 1% (`SMALL_BREACH`). It was 3% times (strength minus fence tier plus 2), so a stegosaurus got out as often as a velociraptor and the bar a player chose by said nothing about the week.
48. If the last opening day ends with no breach so far, the pen most likely to breach breaches on it (`OPERATIONS.minBreaches`, one: the console is met once; it was two, so a gentle park met two sirens whatever its owner chose), and any breach after the fourth is caught by keepers and never reaches the console.
49. For each breach on the console you choose which station's team goes and whether it carries stun or lethal rounds, and the team walks to the pen along the paths at one cell a second.
50. A breach hurts guests with chance 6% per cell of the team's path beyond 3, half as much again with stun rounds, at most 70%, and halved near the strongpoint (rule 41).
51. Guests hurt make an incident at the first viewing point on the walk that faces the pen, and each incident costs 10% of valuation. **(R86.)** A member injured stunning (rule 55) is an incident too.
52. A lethal response kills the animal and costs 2% of valuation plus half its price at once, and a replacement arrives the next day.
53. A stunned animal goes back into its pen.
54. **Design only:** an animal stunned in operations has learned the way out (rule 72).
55. **(R86, amends the strength-3 rule.)** Every stun sends with the team the member who staffs the sending station (R37), or when that one is out the first uninjured detail member after the first in roster order. The animal injures that member with a chance by its strength (10% / 20% / 50% for strength 1 / 2 / 3, `STUN.injuryChance`); an injured member is an incident (rule 51) and misses the breach. So every siren costs something whichever button is pressed: the station's distance costs guests hurt, lethal costs the animal, stun risks the member sent. The console shows each (`ConsoleAlarmView.costs`).
56. Between days you may rebuild at full price.

### 2.8 The IPO

57. After day six the underwriters' drill times a team from the bunker to the headline's pen along the walk and service roads, ignoring stations, and the valuation loses 2% for every step of that path beyond 6, counted to the cell beside the pen, at most 30%.
58. The IPO valuation is the valuation at the bell less 10% for each incident, 2% for each kill and the drill's loss, plus 10% of the result if you took the test ride, less half the price of each animal killed. **(Round six, rule 8 at the bell.)** Unspent cash counts at face value at the bell too: the shares for incidents, kills, the drill and the seat are of the park's valuation less its cash, and the IPO valuation is never below its cash (R69). So a round's money moves the value by exactly its amount, and the screens show one number for it (R93): at Series B the builder saw the board's $35.6M move the value by +$31.4M, the week's incident share and the drill taken off the money too. The careful park, which banks its Series B, rings its first bell at 0.99 gates instead of 0.95 (median, seeds 1 to 30).
59. The IPO needs $355M (R24); a miss brings a bridge round of $20M with a board card that names the two largest gaps to the gate in dollars, a rebuild and three more operating days, and a second miss sells the park, so you keep no stake but the breach still comes on the buyer's opening day. **(R67: the board card's levers include another animal, named, worth the most a new exhibit adds with the bridge round's money; the IPO valuation is never below zero, R69.)**
60. An IPO valuation of $1,000M or more (R24, re-measured for R67 and R83) passes the contain line, which offers the contain ending, and nothing in the breach takes that offer away.

### 2.9 The breach: the bunker and the opening scene

61. At the IPO bell the screen cuts to first person in the bunker and the headline breaks in; if the headline is a dilophosaurus or a velociraptor, its pack's alpha breaks in, one larger animal that follows every headline rule, and the rest of its pen is loose. **Amended by R41, R51:** the cut puts you in the command center's dome, facing the console, and the breach opens with a scene in beats: `dome`, `tunnel`, `door`, `outside`, `map`, then the breach proper (`sneak`, the `crossing` phase). The inside is one fixed plan in metres for every park (`OPENING_PLAN`, src/core/data/opening.ts): a dome of radius 8 m, a tunnel 24 m long and 2.4 m wide at its back, and a door at the tunnel's end on the edge between the command center's cell and the cell outside it, facing out. The park's animals and the headline wait until the opening ends.
61a. **(R41, R51) `dome`.** You can look from the cut. One second after it the claw breaks through the dome above the console; 0.6 s later it has the member in the room (rule 62), and from then you can move. You stand 35.5 m from the door. **(R71: the console, 3 m across and 1.2 m deep, 3.4 m ahead of where you stand, stops you as the dome's wall does.)**
61b. **(R51) `tunnel`.** 1.3 s after the grab a velociraptor drops through the claw's hole and runs at you at 5 m/s, faster than your 3 m/s walk and slower than your 6 m/s sprint; in the dome with you in the tunnel it makes for the tunnel's mouth. If it comes within 1.2 m of you, you die. **(R64: it drops 3 s after the grab; with you out through the doorway it makes for the doorway, and you die if it comes within 1.2 m of the doorway before the door is shut.)**
61c. **(R51) `door`.** Within 1.5 m of the door, holding use shuts it in 1.5 s; letting go keeps how far it is shut. Shut, you are outside, 2 m beyond it in the cell outside the command center. Measured with a scripted runner (`.audit/tools/opening-margin.ts` in the gameplay lane): running at once you shut it with the raptor 8.9 m behind; standing 1.25 s first, 2.5 m behind; standing 1.5 s or more, it catches you. **(R64, amends R51: reaching the door you step out through the doorway, 2 m beyond it, and shut it from outside facing in; you cannot walk off or back in until it is shut. Measured again (`.audit/tools/opening-margin.ts`, sprinting): at once, shut with the raptor 18.7 m from the doorway (3.7 s); standing 1 s, 13.7 m; 2 s, 8.5 m; 3 s, 3.5 m (0.7 s); 3.5 s or more, caught; walking at once, caught in the tunnel. The rules emit the opening's moments as events for sound: `clawTear`, `grab`, `raptorDrop`, `doorSlam`, `chomp`.)**
61d. **(R51) A death in the opening** restarts it at the grab, where you stood at the cut, with the claw holding the member. It costs no member, is no reload and is not on the ending card. **(R71: you restart turned to face the tunnel, the claw's swipe having thrown you round; from the second catch on, each catch drops the raptor a second later on the next try. The first try is as above.)**
61e. **(R41, R51) `outside`.** The game owns the view for 4 s and turns it from the door to a large animal taking a small one. The level places the pair three cells out from the door along the way it faces (the nearest walkable cell to that point ahead of the door): the park's tyrannosaurus if it has one, else the headline's species, and a compy. The compy runs 9 m across the door's line; the large one lunges 6 m from 1.6 s and bites at 2.4 s (`CHOMP`). **(Asked by the opening's screens, round three: the pair stands 13 m out in the cell outside the door, the small one is a gallimimus, the lunge starts at 2.3 s and the attack clip at 3.1 s, its jaws down at 3.7 s, before the 4 s turn ends; the map lies 3.5 m ahead along the turned view.)**
61f. **(R51) `map`.** The map lies on the ground at the door; holding use within 2 m of it picks it up and ends the opening. The roll call (rule 66) plays then, the door save is made where you stand, and the door's grace (R30) starts.
62. The detail in the bunker is the six less the injured, and the first of them in roster order is your companion, who always leaves the bunker with you. **Overturned by R52:** the first present member in roster order is the one in the room with you, and the claw takes them. You leave alone.
63. The cull kills as many of the others as the headline's strength, one fewer with a bolt hole, and the seed chooses who. **Amended by R52:** the cull is the headline's strength, one fewer with a bolt hole, and never fewer than one; the member in the room is its first, and the seed chooses the rest from the others, who die off screen (the roll call: "no answer").
64. Each of your first two risky acts sends one cull survivor other than the companion to wait at a security station: the member the act named if they survived, otherwise the first unassigned survivor in roster order, to the station farthest from the bunker door by walking distance first and the next farthest second, or both to one station if there is only one.
65. Every other survivor leaves the bunker with you. **Overturned by R52:** every other survivor staffs a station, in roster order over the stations from the nearest to the door outward, cycling. The first one you find is your first companion. **(R60: a station within 4 cells of the command center, walking, is dark: a refuge that saves, with no one in it and nothing in its locker, and no lamp. The survivors staff the stations beyond it, nearest first; when every station is that near, the farthest is staffed. One loose velociraptor or dilophosaurus pack feeds on the walk to the first staffed station instead of at its relay, on the middle cell of that way more than 4 cells from the door, so the walk to the rifle crosses a hunter's ground.)** **(R74, amends R60: no park arms you at the door. A staffed station nearer the door than 90 seconds of walking (11.25 steps at the step costs, a step on the walk 8 s at 3 m/s; `FIRST_RIFLE.minWalkSeconds`) has no power until a relay comes on: the relay for which the walk from the door to it and on to the station, with the relay's hold of 45 s counted (`HOLDS.relaySeconds`), is the shortest that is at least that long (or the longest there is), preferring one with no hunter pack within 3 cells, since an unarmed player holds it. The tour visits that relay before the station. Till then the station is dark as a dark station is (it saves; it gives nothing, and the detail waiting in it does not come out); its lamp lights with that relay, and the roll call says "No power at the west station (x, y): the locker opens when the relay at (x, y) is on." The hunter pack moved by R60 feeds on the middle of the whole way, door to relay to station, out of the relay's earshot (3 cells) and clear of the door; where no walk cell on the way is both, on the walk cell nearest the way's middle that is. Reading, found by play: walking before you have the rifle brings no strike nearer (r89): the followers' seed 22 met a strike on the way to its one far station on every reload for 216 minutes.)**
66. At the bunker door a radio roll call names every survivor, the station where each one waits and the risky act that sent them there, then the injured and the dead. **Amended by R51:** the roll call plays when you pick the map up.
67. You leave the bunker with 12 rounds and one flare, and you never carry more than one flare (R17). **Amended by R53:** you start with no weapon, no rounds and no flare, and the fire key does nothing; the first station you enter gives the rifle, 24 rounds and its flare, and saves (rule 83). A reload before it leaves you unarmed. The screen blurs the view beyond 18 m (`VISION.blurMetres`).

### 2.10 The breach: the park as a level

68. An animal is loose if its strength, plus one if hungry, beats its fence tier; on a tie the seed decides, except that a velociraptor always gets out.
69. A loose animal's pen has no fence and is open ground, a held animal's fence stands, and you enter a held pen only by a glass tunnel or a keeper hatch. (Amended 2026-12-19, gameplay round nineteen, stranger U's "inside a paddock with no gate": its gate is shut at night, as the night draws it; it was a 6 m gap behind a closed gate.)
70. A loose large animal holds every walkable cell within 5 cells of its pen, and a held animal stays home and attacks anyone who enters its pen outside the glass. **(R54: a loose large animal attacks in its ground only while hostile, rule 95, or when you come within 6 m of it; otherwise it lets you pass.)**
71. A loose gallimimus flock is harmless.
72. An animal stunned in operations is loose whatever its fence.
73. A keeper tunnel's hatch is in the pen cell nearest the lab outside any glass tunnel (found in play: a hatch on the glass took the use key from the relay there), the tunnel opens only while that pen's animal is loose, and nothing attacks underground.
74. Water and buildings block your way; at night the guest walk, the service roads, glass, gates, viewing points and the ground beside a station are firm, meadow and pen ground slow you to 70%, and forest to 50% (R21).
75. The strongpoint door opens when every relay is on.
76. Every moment on the guest walk holds a relay, up to ten, and no relay stands inside a pen: a glass tunnel's stands at its mouth, where the walk leaves the tunnel (R29); over ten, the generator drops the lowest-thrill moment of an exhibit that keeps another, and it reports the share of public cells that lie on the tour or beside it, which should be 70% or more (R20; section 4, step 10).
77. You turn a relay on by holding use at it for 45 seconds in all (R28; R19 said 30 and R27's tuning 90), since progress is kept when you let go, and the moment you start, every pack waiting at that relay wakes and any hunting pack within 6 cells of it comes (R19). **(R54: the waking is now the relay's noise, rule 95: every pack within 6 cells of it turns hostile for 45 seconds, the packs of relays near by as well as its own.) (R61, amends R19 and R54: its own packs go to warning the moment you start and turn hostile 4 seconds later; the noise carries 3 cells, as a shot's, so it wakes another relay's packs only that near; a hunting pack farther off sleeps.)** **(R87, amends R61: holding is quiet; progress you let go of runs down at `HOLDS.relayFadePerSecond`, 0.05 s a second; the relay is loud the moment it comes on, rule 111.)**
78. Fodder packs wait at relays: two compy packs from the lab hatchery at the relay nearest the lab, one compy pack per full $150M of IPO valuation at the relays in order of their moments' thrill, one pack per loose dilophosaurus pen and two per loose velociraptor pen at that exhibit's relay, and one hunting compy pack per full 20 risk at the relays nearest the bunker; no pack begins within 4 cells of the door, so a pack whose relay is that close waits at a relay beyond them, the one with the fewest packs (R30).
79. One more compy pack feeds at the viewing point of each operations incident.

### 2.11 The breach: you, the rifle and the detail

80. You walk at 3 m/s, sprint at 6 m/s for up to 6 seconds, and crouch silently at 1.5 m/s. **(R224: run right out, you walk until 2 seconds of it are back; it comes back while you do not run, the key held or not, and your breath and your hands say how much is left.)** **(R53: the walk is slower than every animal that hunts, the slowest being the T. rex at 5 m/s; the sprint is loud, rule 95.)**
81. A pack is three animals, each animal falls to as many rounds as its strength (plus one if hungry), and rifle fire does not stop a large animal or the headline.
82. A thrown flare draws a large animal to it and ends its attack; thrown during a strike it draws the headline to it for 20 seconds, and if by then you are inside a station, underground, or have been out of its sight for 5 seconds the strike ends, and otherwise it hunts you again (R17).
83. Entering a station refills you to 24 rounds, saves the game, and hands over every member waiting there, every time; each station also holds one flare, which you take the first time you come in without one, and never again; the strongpoint counts as a station (R17). **(R60: a dark station only saves: no rounds, no flare, nobody.)**
84. Every hit from a dinosaur is lethal: when one would land and a member is with you, the member appears, stops the threat and dies 65% of the time against fodder and 85% against a large animal or the headline, and a member who lives stays with you; a member takes at most one hit in a tick, so a second hit in the same tick goes to another member with you, or to you (R23). **(R44: from the companion clock's second break on, no member takes a hit from an animal it made hostile, rule 97.)**
85. A member who is with you never dies any other way.
86. A lethal hit with no member beside you kills you, and you reload at your last station with what you had when you saved there, every animal within 4 cells of that station back where the level first put it and the walking count to the next strike started again on the next distance in its list (found in play: rewinding the list replayed the strike that killed you on every retry), or before your first station with the breach's opening state and you outside the bunker door; a member who died stays dead, and no number of deaths ends the run (R22). No pack hunts you in the bunker, nor, at the opening and on every restart at the door, until you leave the door's cell or ten seconds pass (R30).
87. Every lethal hit is recorded with its cause: the headline, a fence tier, a stun, a feeding site or scatter.

### 2.12 The breach: the headline

88. The headline cannot be killed.
89. The headline strikes again whenever your walking since its last strike reaches a distance the seed draws from 10 to 18 cells, and only walking above ground outside stations counts; the seed draws twelve distances, and after the twelfth the list starts again from its first (R18, R25).
90. Its call is heard when 3 cells (150 m) of that distance remain.
91. During a strike it hunts you until you break its line of sight for 5 seconds, go underground, enter a station, or a member stops it, and then the seed's next distance starts; a flare buys 20 seconds (rule 82) (R17).

### 2.13 The ending

92. At the strongpoint a park past the contain line chooses to escape by helicopter or to contain; any other park escapes.
93. To contain you return to the headline's pen, where it strikes as you come within 3 cells, throw a flare into the pen to draw it home, and hold use at the gate for 10 seconds.
94. The ending card shows the IPO valuation and the share you keep, or nothing for a sold park, then each member's fate and the cause of each death. **(R97, amends the shares.)** Escape pays 45% for certain. Contain pays 100%, the whole value, only if it is finished. Each death costs 10 points, and each death after you chose contain costs twice that, 20. A contain that fails, chosen and then given up for the helicopter, pays 30%, under the escape that was refused, less its deaths. Escape and a finished contain never pay below 5%; a failed contain can pay nothing. The strongpoint's choice shows its stakes before you choose, as three sums of the share with the deaths so far: what escape pays now, what contain pays if finished, what it pays if it fails (`Prompt.stakes`). Over the scripted players a contain is finished by about three arrivals in five with two or more of the detail and almost never with one, so contain is the right choice with two or more and the wrong one with one or none. Until the rules record when contain was chosen, the share reads it from the save at the strongpoint (src/core/breach/ending.ts, `nightFacts`).

### 2.14 The breach: the truce (R43, R54)

95. Every fodder animal or pack and every large animal is ignoring, warning or hostile, and the breach starts with all of them ignoring. A loud act is heard within its radius and makes every animal that hears it hostile for a time, a pack all at once: a shot 3 cells for 30 seconds, a sprint's footfalls 1.5 cells for 20, a flare where it lands 3 cells for 30, a relay as you start it 6 cells for 45 (as far as R19 woke hunting packs, so the packs of the relays near by wake too) **(R61: 3 cells, its own packs through a 4-second warning, rule 77)**, and a station or tunnel door you go through 1.5 cells for 20 **(R63: overturned: a station's door is quiet; the doors that make noise are the opening's and a pen's gate)**; a new loud act heard restarts the time, and when it runs out the animal goes back to ignoring and a pack back to feeding (R54). An ignoring pack never notices you at any distance; a hostile one notices you as rule 3.7's table says and comes. An ignoring large animal lets you through its ground and hurts only what comes within 6 m of it. The headline is outside the truce and strikes by rules 89 to 91 (R43). A walk, a crouch, holding use and a shot's absence make no noise. **(R59: an ignoring hunter that sees you long enough warns and turns hostile by its own sight, rule 99.)**
96. At night you see a thing clearly only within 18 m; past that the screen blurs it (R53).

### 2.15 The breach: the companion rule (R44, R55, R62)

97. **(Overturned by R108, rule 139: you do not see the detail; nobody walks your trail and no companion clock runs.)** Members with you walk your trail by themselves, each 6 m behind the one ahead, the first 6 m behind you, at up to 6 m/s; inside a station or underground they are with you, and after a reload they stand where you do. While one stands within 3 m of you above ground and an animal within 3 cells has you in sight, a clock runs; otherwise it runs back as fast. At 6 seconds every animal that sees you is warning: fodder leaves its food to shadow you 10 m off and hisses, a large animal shadows you through its ground. At 12 seconds every animal within 6 cells is hostile for 45 seconds, a pack as one, and the clock starts again from nothing. The first time this happens a member takes the hit as rule 84 says; from the second time on in the breach, nobody takes a hit from an animal the clock made hostile, and it is yours (R44, R55). **(R62, amends this rule: members walk 3 m behind the one ahead while you walk and close to 2 m while you stand still; the clock runs while one stands within 2.5 m of you above ground and a hunter or a small one (a velociraptor, dilophosaurus, tyrannosaurus, compy or gallimimus, not a plant-eater) has you both in sight within a hunter's sight of you, rule 99 (18 m in the dark, 9 crouched, 36 lit or sprinting), and only those animals are warned. So walking on stops the clock, and standing still among them starts it. Use pressed at a station's door, outside it within 3 m of its walls, with a member within 3 m: everyone with you waits there; pressed again with nobody with you: everyone waiting there comes out to you; entering the station brings them out too.)**

### 2.16 The breach: the map (R42, R56)

98. The map is in your hand from the moment you pick it up at the door: a picture of the park as you built it, with no mark for you. Held up without a break for 3 seconds, a circle shows round where you stand and closes from 120 m to 24 m over 2 seconds; lowering it starts the count again. What differs from the park as built is written on it in blue ink the first time it is within sight, meaning its cell's centre within 2 cells of you with nothing that blocks sight between, or within 1 cell of you whatever stands between: a loose animal's pen (a fence down), each relay still off, each relay you turn on, a member's body where they died for you, the command center (noted as you pick the map up) and the lab when its hatchery's packs are out (broken into), and the viewing point of each operations incident (a wreck). The notes stay through a reload. It replaces the overlay map (R42).

### 2.17 The breach: sneaking by sight (R59)

99. **(R59, amends rule 95 and R54.)** Sneaking is by sight. A hunter (a velociraptor or dilophosaurus pack, a loose tyrannosaurus) that has you in line of sight within its range runs a clock, one for a whole pack: at 1.5 s it is warning (it looks up from its food at once, turns to face you, shadows you no farther than 2 m from where it fed, and hisses), and at 5 s it is hostile and comes as rule 95's hostile animals do, staying hostile for 30 s after it last saw you. Out of its sight or range the clock runs back as fast, and below 1.5 s it goes back to its food. Its range is 18 m in the dark (9 m while you crouch) and 36 m while you stand in a powered lamp's light (a walk or road cell whose relay is on, R57) or sprint. Inside a station, underground and in the door's grace (R30) nothing sees you. The small ones (compies, the gallimimus) and the plant-eaters never hunt by sight: a quiet player passes them, as rule 95 has it. Dark sight is clear sight (rule 96): what you see clearly sees you. The state's `attention[i].noticed` is the clock; `by` is `sight`.

100. **(R72, amends rules 95 and 99.)** The small ones never hunt you for noise. No shot, sprint, flare or relay makes a compy or a gallimimus hostile, and a compy you shoot does not come for you. Every small one within a loud act's reach that is not already hostile scatters: it runs straight away from where the act was for 4 seconds, then goes back to its food (`SMALL` in src/core/data/animals.ts), and the screen gets a `scatter` event for each one, with where it stood, where the act was and what it was. The small ones turn on you only through the companion rule (rule 97): a break makes every animal within its radius hostile, the small ones too.
101. **(R73, amends rules 77 and 95 and R61.)** One act wakes one thing, with its warning first. Of the hunters that hear a loud act (a velociraptor or dilophosaurus pack, a loose tyrannosaurus; no small one, rule 100; no plant-eater, which only hurts what blunders into it; no held exhibit), the nearest pack or loose tyrannosaurus goes to warning (it looks up, faces you and shadows you from its ground, as a hunter warned by sight does) and turns hostile 4 seconds later; the others that hear it sleep on. While one that hears it is already warning or hostile, the act wakes nobody new and keeps the hostile ones hostile, so a fight with one pack does not draw the next; when that pack is dead or out of hearing, the next act wakes the next. A pack you hit with a shot comes at once, and no other wakes for that shot. A relay's hold is such an act: its nearest pack is its own (`TRUCE.wakeWarnSeconds`). **(R87: no longer; the relay coming on calls its packs to it instead, rule 111.)** A sprint is one act for as long as it is heard by an awake pack. Reading: "a second act while the first pack is hostile may bring a second" is read as may, not must: a second pack wakes only when the first cannot hear the act.

102. **(R77, amends rules 97 and R55, R62.)** The first break is lived through. At the first break in a breach, before anyone has stepped in, the first hit by an animal the break turned is taken by the member who has been with you longest: they step in 1 m in front of you toward the animal (a `steppedIn` event: who, where, which animal) and die, with no roll. Every other leap or blow at you that tick is spent, and the animals the break turned within its 6 cells of the body, with every one crouched or leaping at you, fall on the member where they lie for 4 seconds (`COMPANION.stepInMetres`, `fallOnSeconds`; the state's `companion.fallOn`); then they come as any hostile animal does. Nobody steps in again in that breach, and from the second break on nobody takes a hit from an animal the companion turned (R44). One pounce never costs more than one life, whatever turned the pack: once one of a pack's leaps lands on you in a tick, the rest of that pack's leaps that tick are spent and the leapers land beside you, alive. A reload ends a fall-on. Measured on the linear park's first relay (look's scene, 2026-12-17): the pack's three leaps landed in one tick and took two members and the player; now one member dies and the next hit comes 5.4 s later.
103. **(The coordinator's ruling of 2026-12-17 13:15Z on the truce's art.)** A stegosaurus, triceratops or diplodocus that sees the companion warning turns, shadows you and warns as the hunters and the small ones do (`COMPANION.responders`); none of them starts the clock (rule 97, `COMPANION.watchers`). A warned gallimimus flock and the diplodocus shadow you before they run or wander, and the diplodocus still stamps on what comes under it, its stamp taking 1.2 seconds (`LARGE.stampSeconds`; the stegosaurus' swing stays 0.6). A warned pack's animals keep their shadow spots 15 degrees apart round you, the middle one on the line to you (`COMPANION.fanDegrees`; `shadowSpot` in src/core/breach/animals/step.ts, exported for the view), and packs that share a feeding cell share its ring, each turned by its place among them, so no two animals stand on one spot.
104. **(The look lane's ask of 2026-12-17 08:20Z.)** Every blow that lands later than it starts is announced from where the animal stands: a `windup` event (who, where, and `charge`, `swing` or `stamp`) when the triceratops lowers its head, the stegosaurus draws its tail back or the diplodocus lifts a foot, and a `charge` event with its position when a charge starts, a held animal's at you in its pen included. The death look reported (holding relay 0 of the linear park, seed 1, cause `stun`: the triceratops loose since its stun on day 3) could not be made again from that beat at 41fffc8 or since (the triceratops stayed 61 m off or more through 300 s of holding); at the time a relay's noise turned every animal that heard it hostile (R54), which R73 ended for plant-eaters.
105. **(R39, the builder lane's ask of 2026-12-17 10:22Z.)** Every command center the player built and did not sit in stands in the level closed (`level.closedCenters`: its corner and the cell inside its door): its cells block and hide as a building's do, its door is a doorway, and inside it is a dark refuge as a dark station is (rule 65, R60): entering saves, and nobody is in it and nothing in its locker; nothing attacks inside and a strike ends there. The one you sat in is the dome the claw comes through and where you start (R51).
106. **(R81, amends rules 95, 101 and R50, R54, R55, R73.)** Nothing kills you without having warned you. No animal turns hostile until it has shown its warning (the pose, the hiss, the eyes: attention `warning`) for 3 seconds (`TRUCE.warnBeforeAttackSeconds`) since it last ignored you, and no animal attacks you unless hostile. One that would turn sooner warns for the time left, then turns: a pack you shoot (R73's "comes at once" now comes after its warning), and an animal the companion's break turns that had not seen its warning. Those that warned long enough turn at once as before (a hunter's sight clock warns 3.5 s; a loud act 4 s; the companion's warning 6 s). A large animal no longer hurts what blunders into it without a warning: you within `TRUCE.blunderMetres` of it on its ground, or in a held one's pen, make it warn by `ground` (it stands and faces you); leave before the warning is done and it lets you go; still there, it is hostile for `TRUCE.groundHostileSeconds` (10 s) and swings, charges or stamps as before (the triceratops' head-down second, the swing's 0.6 s and the stamp's 1.2 s come after the warning). The diplodocus is hostile only so. The headline's strike is the one exception, heard coming by its call. Each attention records the seconds of warning shown (`warned`), so the view can start the warn clip on its first tick. With the map up, an animal within 36 m (`MAP.warningLowersMetres`) that begins to warn knocks the map down until you let go of the key. (The stranger's night, docs/play/first-night: death 23 was a stegosaurus or triceratops 8 m off on its ground, attacking a blunderer at once; death 21, a charge 0.3 s after the triceratops' first sound, the same; death 14 had no sound before it at all, as a held animal's charge or a blunder would.)
107. **(R80.)** You see what kills you, and you wake where it makes sense. Each `hit` event carries where the animal stood as it landed (`at`), with `by` naming it (an actor, or the headline), so the view can turn you to it. The restart is at the last station entered, lit or dark (entering one saves and says `saved`), and before any station at the command center's door, as rules 65 and R60 already had it. The `reloaded` event says whether you wake with a rifle (`armed`), and no rifle sound plays for a player who has none.
108. **(R79.)** The level says which stations are staffed and which are empty: `stations[i].dark` is empty (a refuge that saves, nobody in it), `waiting` who is on shift, and R74's `poweredBy` a staffed station still dark until its relay is on. `refugeDark(level, relaysOn, cell)` (src/core/breach/power.ts) says whether a station is lit now; only a lit station has a lamp, an open locker and a person.
109. **(R82, amends rule 63.)** The bite outside is always the dome-breaker's: the large one of the pair is the headline's species, and the small one the first of `BITE.prey` (gallimimus, then compy) shorter than it by `BITE.lengthMetres` (src/core/data/opening.ts): a tyrannosaurus, stegosaurus, triceratops or diplodocus takes a gallimimus, a velociraptor or dilophosaurus a compy. (It was the park's tyrannosaurus if it had one, else the headline, always with a gallimimus: the careful park showed a raptor over a gallimimus.)
110. **(Round five, step 4: the companion's moment in every park, about once a run for a careless first-timer; a reading of R55's "starts shadowing you and hissing a warning. Then you fucking die", amends R62.)** Once the companion clock warns, it runs back only while no animal it warned sees you (line of sight, within your sight range as R59 has it). The warned shadow you at `COMPANION.shadowMetres`, so walking off the members holds the clock where it is rather than running it back: get out of their sight (a station, a tunnel, a wall, or crouched in the dark, where they see 9 m and shadow at 10) or the next time you stand with your detail it climbs on to the break. (Before: walking off ran it back at once, so a first-timer who heeded the hiss never broke it: 0 breaks over 60 runs for every persona but the followers, R73 and R74 batches.) The scripted first-timer steps off the members only while one is close and carries on, until a death teaches it to crouch away.
111. **(R87, amends rules 77, 95, 101 and R61, R74.)** A relay is loud when it comes on, not while you hold it. Holding the breaker makes no noise; a hunter that sees you there notices you by its sight as anywhere (rule 99), so where you stand and whether you watch your back matter. Letting go keeps the progress, which runs down at `HOLDS.relayFadePerSecond` (0.05 seconds a second: a 20-second hold is gone in 400; 0.2 halved what a player walking off the companion clock at a watched relay kept of each hold). The tick the relay comes on it is a loud act at its box (`TRUCE.noise.relay`, 3 cells): the small ones scatter as from any (rule 100); of the hunter packs that hear it, every pack feeding at the relay and the nearest other group (none new while one that hears it is awake, rule 101) go to `warning` (`by: 'relay'`) and come to the relay, not to you: actor mode `search`, with `searchAt` the box and `timer` the seconds left (`RELAY_SEARCH.seconds` 20, plus 1.5 times the straight walk there). They walk to it and circle it `RELAY_SEARCH.circleMetres` (4 m) out, and when the time is up go back to their food and ignore you. One that sees you (its own sight clock, rule 99; the relay's lamps are lit now, so on its platform that is 36 m) faces you, warns by `sight` and turns hostile at the clock's second mark, 3.5 seconds later, and the pack comes. A pack already hostile stays hostile. So the first relay teaches the night's rule: do the loud thing, then do not be there. Armed, staying to fight is your choice. A loose tyrannosaurus is not called (a reading: R87 says "its packs"). ~~A relay is in reach only with its box within `PLAYER.useFacingDegrees` (60) of where you look~~ **(Overturned by R95(b), rule 135: from every side, whatever way you face.)** The scripted players hold use at a relay without clearing its packs first, and on the horn every profile leaves: into a refuge within `BOT.refugeCells` if there is one, where it waits out the search, or away from the relay, out of the searchers' sight.
112. **(R88, amends R79.)** The man's route on the map is drawn by the view from the level: the relay that powers the nearest staffed station is that station's `poweredBy`, and every refuge is one of three things now (`stationState`, src/core/breach/power.ts): `empty` (a station dark from the start, or a command center you did not sit in), `waitingForPower` (people in it, no power until its relay is on) or `staffed` (lit; it gives the rifle, rounds and its flare).
113. **(R90, amends r75.)** The strongpoint's door says what it needs. The level names the relays the way out needs, `doorRelays`: the tour's relays in its order, then any it does not list, at most `STRONGPOINT.doorRelaysMax` (six, src/core/data/level.ts). The door opens when those are on (`doorOpen`, src/core/breach/power.ts); the others light their ground and nothing more. The view draws a lamp on the door for each, lit as its relay is. Use pressed at the barred door, within use range of the strongpoint's cell, is the event `doorBarred` (a locked door's sound). Reaching the step, within the same range while the door is barred, saves there as a station does (`saved`, at the strongpoint), unless something is hostile to you: a save mid-hunt would reload you into the same leap. The scripted players walk the tour's needed relays and go in once the door is open; armed, they clear a pack feeding at their relay before holding it (skilled from the start, the first-timer after a death; `openFireAfterDeaths`, src/core/data/bot.ts), since economy's thrill park, seed 1, put two raptor packs at one box and an unarmed hold there died without end.
114. **(R91, amends r86 and R12, R22.)** No death twice the same way. A reload is not a rewind to the moment before the death. What killed you (its whole pack) is back where the level first put it and ignoring you, with its whole warning to give again (R81), wherever your save is. What you switched on or picked up since the save stays: a relay that came on is on, with its progress, and a rifle taken is yours with what is in it. Each death is kept with what did it and where you stood (`BreachState.deaths`, through every reload). A second death to the same animal, a pack as one, within `SECOND_DEATH.sameSpotMetres` (24) of where an earlier one left you, leaves it fed for `SECOND_DEATH.fedSeconds` (180) of the night (`BreachState.fed`; the event `fed`): it hears, sees and comes for nothing, and a fed T. rex brings no strike nearer while you walk. So a third try at the same place is a different night. The death still happens ("Then you fucking die"); the loop does not.
115. **(R89, amends R41 beat 5.)** The truce is shown before it is needed. After the bite the large one of the pair lifts its head and looks at you for `CHOMP.lookSeconds` (1.6), from `CHOMP.lookAfterSeconds` (0.9) after the bite, as the game gives your view back (src/core/data/opening.ts): its clip is `idle`, facing you, and the event `pairLooks` says so; then it eats (`eat`). The rest of R89 is measured, not yet placed: the scripted runs count, once a second outside stations in the breach proper, a living animal within `ROUTE_LIFE.seeMetres` (40) in line of sight, or one that warns, calls or strikes, and report the longest walk with none and the walks of a minute or more (`pnpm play:node batch`, 'alive on the route'). Round six builds the rest (rule 128).

126. **(R95 (a) and (c), amends rules 77, R20, R57, R74.)** The night's first ten minutes are led by the world. (a) The route's first relay is the **lead relay** (`kind: 'lead'`), a relay at no moment: its box stands on a pad within `RELAY_PAD.leadReachMetres` (40 m) of where the map is picked up, with a clear line of sight from there through the level's own collision, in a corner of a walk cell (or of open ground beside a walk, or of the door's own cell where nothing else is that near), never within `RELAY_PAD.pairClearMetres` (10 m) of where the opening's pair feeds; in front of the player as the map is picked up where it can be (within 70 degrees), else nearest (src/level/pads.ts). Its hold is `HOLDS.leadSeconds` (10 s); every other relay keeps `HOLDS.relaySeconds` (`holdSecondsOf`, src/core/breach/power.ts). It wakes the staffed station chosen as rule 65's R74 chooses a relay's: the shortest walk door, lead relay, station that is at least the first rifle's 90 s with its hold, or the longest there is; the tour goes door, lead relay, that station, then the rest in step 9's cheapest order. Any other staffed station nearer than the first rifle's walk takes its power from a moment's relay as R74 has it. No pack feeds at the lead relay (packs are placed at the moments' relays only). Every relay's box stands on such a pad: a corner of its cell 7.5 m from the middle along both axes (`RELAY_PAD.cornerMetres`), off the 8 m walk and off a viewing platform, with nothing that blocks within 2.5 m; the corner away from the moment's pen, then toward open ground (`LevelRelay.box`). Reach (rule 111's facing test), the horn and the search are measured to the box; the relay's cell is unchanged. (c) The walk cells on the walk from a relay to the station it powers (`poweredBy`), along the walk, belong to that relay (the first on the tour where two such walks share a cell), and each relay's `lamps` are listed in the order they light: that walk from the relay end, then the rest nearest first. Reading (R95 against R74): in a park whose only staffed station is near the door (the careful park) the lead relay still wakes it, so the first rifle is about 40 s of walking and a 10 s hold from the door, under R74's 90 s; R95 puts the first relay at the door and its hold short, and that park has nowhere farther to send you. (d) Nothing answers use with nothing (src/core/acts/breach.ts `answerUse`): a use press (not each tick held) that R62's door rule and a relay's hold leave unanswered is answered by the thing in reach: a relay already on, `relayAlreadyOn { relay }`; a refuge with no power (a station waiting for its relay, one dark from the start, a command center you did not sit in), at its door or inside, `stationDead { station, relay }` (the relay it waits for, or null); inside a lit station, whose rack you emptied coming in, `rackEmpty { station }`; the strongpoint's barred door is R90's `doorBarred`. A dark refuge still saves (rule 65's R60: it is a refuge), and entering one says so: `stationDead` comes with its `saved` (proof's finding of 2026-12-17 20:09Z: it saved without a word). (e) The strongpoint's door faces the public walk where the walk passes it, before a service road (`buildingDoor`, src/level/geometry.ts); the level names the cell outside it, `strongpointStep`, the route's last cell before the strongpoint and R90's step, the one side its walls leave open.

127. **(Walls where the building is drawn; look's asks of 2026-12-17 22:50Z, 22:52Z and 2026-12-18 00:20Z, amends rule 74's buildings and r69.)** The level collides what is drawn (src/level/geometry.ts, `LEVEL_WORLD`). A command center you did not sit in is walled by its dome, building.bunker's radius (8 m), in 24 straight pieces, open |X| < 1.7 m toward its door, and you are inside it within the square inside the dome; `closedCenters[i].step` is the cell outside its doorway. The strongpoint is walled by its drawn square (building.strongpoint, 20 m), its 6 m doorway toward `strongpointStep`, and you are inside it within that square; R90's step and R95(d)'s reach are measured to those walls. (Before: both were walled at their 24 m cells, a 4 m and a 2 m band of open night with invisible walls.) An open pen gate (the gate of a pen whose animal is out, where `gateInside` puts it) collides its two leaves and hanging arm: the 8.12 m span less the passage |X| < 0.85 m, from 3.1 m inside the fence to 3 m outside it. The guest rails are not collided at all, so the torn bay (`fence.light` variant 2) has its two metres clear by construction; laying it is the look's.

128. **(R89's second half, round six.)** (a) The one hunter pack R60 puts on the way to the first rifle (rule 65) is a **truce pack** (`LevelPack.truce`): when its sight clock first reaches the first mark (`HUNTER_SIGHT.warnSeconds`) it lifts its heads and looks at you for `TRUCE.lookSeconds` (1.6, as the opening's pair), the event `animalLooks { pack, at, toward, seconds }` (silent: the view draws it), and eats on; its sight clock stops at that mark, so what it sees never warns it or turns it. What it hears (R54, R72) and the companion clock (R44) still move it, and a shot at it breaks the truce as anywhere; while any of its animals is warned, hostile or searching (a relay's horn calls it, R87) its truce does not hold, so one who stays on the relay's platform is found and taken as at any relay (src/core/scripted/relayHorn.test.ts found this). (b) A park's crowd packs (R26's crowd sites) after the first spread along the tour: in turn, each goes to the middle walk cell of the longest stretch of the tour, door to strongpoint, of `PACK_SPAWNS.routeGapCells` (5) or more cells with no pack and no pen with its animal within `routeSeeCells` (1.5 cells, ROUTE_LIFE's 40 m), clear of the door (R30); none moves when no such stretch is left (src/level/generate.ts).
129. **(Round six, step 7; a reading of R55.)** While you hold use at a relay's box, the detail keeps watch: each member stands at least `COMPANION.followMetres` (3) from you, stepping back to it at a member's pace, so the hold the night asks for does not itself run the companion clock. Standing with them anywhere else still does (`stillMetres`). (Before: on thrill seed 20261217 a 45 s hold beside watching compies took the skilled player 4.7 minutes, the member closing to 2 m, the clock warning at 6 s and breaking at 12; a person holding the breaker met the same.)
130. **(Look's ask of 2026-12-18 01:06Z, amends rule 127.)** What stands at a viewing point is solid where it is drawn: a relay's case is a circle of `LEVEL_WORLD.relayCaseRadius` (0.7 m) at its box; a viewing platform's eight legs and a deck's six are circles at their drawn places (platform.viewing, platform.deck: the view's frame, local +Z toward the pen's middle), and a viewing platform's two return stairs are walls. None blocks sight. A relay's pad is chosen before its case stands, so its 2.5 m of clear ground is measured without it.

131. **(R99, 2026-12-18, amends rules 113, 126, R20 and R90: "they should experience as much of the park as possible; they took the time to build it after all".)** The night is a walk through the park the player built. The tour stops once at each exhibit, at its exhibit relay (the best moment of each pen), after the lead relay and the station it wakes; a pen's other moments keep their relays, which light their ground, but are not stops. The tour's legs follow the guests' walk as a person does (off the walk a step costs 10 in the tour's ordering). The way out needs the exhibits' relays in the tour's order, at most six (the door's six lamps); the lead relay is not one. A station R74 powers takes its power from an exhibit's relay. A held animal keeps at home in the cell of its pen nearest its exhibit's relay, where the walk sees it (`heldHome`, src/core/breach/animals/spawn.ts). The share of public cells the tour walks or passes (R20's 70%) is reported, not a floor, except where every moment is an exhibit's; what R99 measures is the built pens and buildings within `ROUTE_SIGHT.metres` (30) in line of sight of the walk (src/level/sights.ts; `pnpm play:node batch` reports it). The scripted players hold a relay when the way out needs it or it wakes a station with people waiting.
132. **(R97, the economy lane's ask of 2026-12-18 02:00Z.)** A contain is finished by the event `ended` with `ending: 'contain'` (the gate held 10 s with a flare burning in the pen, rule 93). It fails as one event, `containFailed { at }`, said once: the player's death on the contain walk, which comes only when nobody of the detail is left to take the blow, or choosing escape at the strongpoint after contain was chosen (walked back with the detail gone, r92). `BreachState.containFrom` is the tick contain was first chosen and `BreachState.containFailed` the tick it failed; both are kept through every reload. You wake at your save as after any death; at the strongpoint from then on only escape is offered. A death on the way to the strongpoint is not a failed contain. The price of each is economy's (`FOUNDER_SHARE`).
133. **(R100, 2026-12-18, the fifth stranger: "Holding E from the tunnel through the door picks up the map at once, so I never saw the bite outside or the animal looking at me".)** The map cannot be taken until the bite and the pair's look (R89) have played (`mapReadyAt`: `CHOMP.biteSeconds + lookAfterSeconds + lookSeconds` after the view turns to them), and a use held since the door does not count: it must be let go and pressed anew (`OpeningState.useLetGo`). The words "Press E to pick up the map" show only when a press would take it (`mapTakeable`, src/core/breach/opening.ts).
134. **(R101, 2026-12-18, the fifth stranger's careful park: the lead relay's horn woke a pack that killed him 15 s later.)** The first switch is safe: the lead relay comes on quietly. It makes no noise (`hornsWhenOn`, src/core/breach/power.ts), so it calls and wakes nothing; its lamps light as any relay's. The event `relayOn` carries `horn: false` for it. The horn's lesson (rule 111) belongs to the relays after it.
135. **(R95(b) restated, 2026-12-18, the fifth stranger: "A's box asked HOLD E only from beside its leg"; overturns rule 111's facing rule.)** A relay is in reach within `PLAYER.useRangeMetres` (3 m) of its box from every side, touching it included, whatever way the player or the box faces; with two in reach, the nearer. The rules' hold and the screen's prompt both ask `relayInReach`. (R95(a), the same night: "the box was 90 degrees to the right of the player's facing at the map".) The lead relay stands within `RELAY_PAD.leadFrontDegrees` (30) of the line from the door through the map's spot where a pad there is in reach and in sight; where none is, the pad nearest that line. **(Amended the same day, found by proof's r1: a station's cell is never the lead's, since a station is its whole cell and a relay there was held from inside a refuge, unseen; the walk away along its edge went in and out of the station 69 times. To keep the thrill parks' lead ahead, a pad stands at least `RELAY_PAD.pairClearMetres` 8.5 m from where the pair feeds, was 10: a reading for the owner. Leads within 30 degrees over round six's 150 parks: careful 30, followers 30 and 30, thrill 30, twist 25; none in a station.)**
136. **(Round seven, found in play; a reading of R91 with R74.)** Waking after a death in a station whose relay has come on since the save (R91 keeps it on), you are given what walking in gives: its people waiting join you, the locker refills you, and it saves again (twist-aware seed 5's first-timer woke beside a member who never came out). A spare command center's doorway is 2 m each side, wider than drawn (1.7), so the walking grid joins its inside to the outside (careful seed 13's scripted player went in for a save and never came out).
137. **(R89 over R30, round seven; a reading for the owner.)** The compies R89 spreads along the route (the crowd's after the first, and any compy pack fed at one relay with another) may feed inside the door's 4 cells, never within `DOOR.feedingClearCells` (2) of it; they do not hunt (R72), and R30's grace stands. Two relays inside the door's 4 cells held the thrill-seeker's player 150 s with nothing alive in sight.
138. **(The actors lane's ask of 2026-12-18 05:20Z.)** A member who dies taking a hit lies where he fell: `Hit.fell` is where the R77 step-in put him, else `COMPANION.stepInMetres` from you toward what struck, short of anything solid, and the way he faces (back to where you stood), written once and kept through saves and reloads. Every hit also keeps what struck, `Hit.by` (actors, 05:28Z).
139. **(R108, 2026-12-18, the owner: "The no grouping up thing is mostly mechanical. It's to explain that you don't see the security team unless they're taking a hit for you. And why you play as a first person going around the park to fix shit."; amends rules 97, R44, R55, R62 and R77.)** You do not see the detail. The members you have found are `withYou`: each is a life that takes a lethal hit for you as rule 84 says (the one with you longest first; one pounce one life), seen only in that moment (the `hit` event with `Hit.by` and, if he dies, `Hit.fell`, where he then lies). Nobody walks your trail (`party` and `trail` stay empty) and **no companion clock runs**: it was there to say why you walk alone, and with nobody beside you there is nothing to stand too close to, so no animal warns, shadows or turns on you for it (`companion` stays quiet; no attention `by: 'companion'`), nobody is refused a hit for its second break (R44), and nobody steps in at its first (R77; `steppedIn` is no longer sent). Use at a station's door no longer leaves the detail there (R62's `memberWaits` is no longer sent); with nobody with you it still calls out the members waiting in a lit station, as walking in does. A member waiting in a station is still `waiting` until found. Reading, measured (round seven, R108's commit): the first-timer's deaths from the clock are gone (thrill-seeker first-timer, 30 seeds: 22 player and 28 member deaths turned by the companion before), so the first-timer's night is easier until R110 sets the band.
140. **(R91 read again, round seven, found in play.)** The three minutes an animal stays fed after killing you twice the same way (`SECOND_DEATH.fedSeconds`) run from when you come back within `sameSpotMetres` of where it killed you, not from the reload (`FedAnimals.near`): thrill-seeker seed 50's first-timer took 190 s to walk back from its save, the 180 s ran out on the way, and the same raptors killed it there for the rest of a night that never ended. Now it ends at 21 minutes with 2 reloads.
141. **(Round eight: R110 as 04 section 7 words it, with R113's pressure as its middle; numbers in `BAND`, src/core/data/level.ts; starting values, guesses as 04's are.)** One band for every park. *Errands*: the relays the way out needs are every relay but the lead, at most the board's six lamps, numbered on the board in the tour's order (R114). The generator starts from the exhibits' relays and adds or drops one moment's relay at a time, the move that comes nearest, until the walk (the generator's tour from the door through the lead relay, the first rifle's station, the errands and the strongpoint, in metres along the cells it crosses) is as near as it gets to the park's own walk moved `pull` 0.8 of the way to the middle of 1,500 to 2,100 m; the order is kept, so a park that walked short still walks a little shorter. A moment the band leaves out holds no relay: every beacon is an errand (overturns R20's every moment and R99's exhibits-only tour; R112 withdrew the ordered tour). *Pressure*: (a) the truce pack on the way to the first rifle feeds the way's third step from the door (`sentrySteps`), so an animal is met in sight, ignoring you, inside two minutes of the map; (b) and (c) every errand after the silent lead is loud (R101, R115), and every errand with no hunter pack within `earshotCells` 2.5 of its relay gets a raptor pack woken from the lab's hold (R117: the lab's raptors are every night's, whatever the park bought), feeding under the truce (R89) off the walk 1.5 to 2.5 cells from the relay, the one nearest the leg that comes to it: passing it quietly is a choice, and its errand's horn calls it to the stand. Health, damage and weapons are never touched. *Refuge*: no point of the walk is more than 90 s at a walk from a station, a closed command center or an open tunnel end (measured, not yet enforced: the reference parks' farthest points are 38 to 78 s). *The band, as measured* (`BAND_MEASURE`, src/core/data/bot.ts, read by tools/night-trace.ts for the skilled, first-timer and screen-only players): (a) an animal within 30 m in sight, ignoring you, inside 120 s of the map; (b) never 90 s outside with nothing seen within 30 m or heard within 25 m; (c) every horn after the lead's wakes a pack that comes within 30 m inside 30 s, fodder raptors at most, a large one at one or two; (d) a first-timer's night spends 3 to 5 of the detail and kills them 1 to 3 times, a skilled night spends 1 or 2 of the detail, and no night ends with its ammunition unspent; the walk 1,500 to 2,100 m; no point of it more than 90 s at a walk from a refuge.
142. **(R115, 2026-12-18, a hold is a stand; amends R87 and rule 111.)** A relay's horn sounds the tick its hold begins (a hold on a relay with no progress yet; the lead's never, R101), not when it comes on, so what it calls arrives while the hold runs. Letting go keeps every second held (`HOLDS.relayFadePerSecond` 0, was 0.05), and coming back finishes it. A relay whose horn no hunter pack hears when the night starts (`LevelRelay.quiet`: none within TRUCE.noise.relay.cells) holds for `HOLDS.quietSeconds` 5. An armed scripted player stands at its relay when its horn calls a pack (it holds, lets go to shoot, holds again); unarmed it leaves as R87 had it.
143. **(Round eight, both strangers of 2026-12-18.)** In the opening, holding use at the door (within `OPENING.doorReachMetres`) is never caught: the door is shutting and what reaches it meets the door. The raptor still has you in the tunnel or in the dome: hesitating 3.5 s now makes the door, 4 s does not (was 3 and 3.5).
144. **(R116, 2026-12-18, the detail is with you from the door; amends r64, R52, R62, R74, rule 97.)** As the tunnel door shuts and the map is picked up, every member who lived through the attack joins `withYou` (the roll call says "with you" of each); each takes a lethal hit while any lives (r84), and the player dies only when none is left. No station holds anyone: the `waiting` lists are empty from the door on, `memberJoined` and use at a station's door ('Come with me', 'Wait here') are gone, and a station gives the rifle, the refills, the flare and the save. The generator still places the first rifle's station on the tour after the lead relay (R60), and an unarmed scripted player goes to it first.

### 2.18 The advisor's order (R36, R67)

110. In Series A and the bridge round, before the player's first viewing point (the demo platform's path is laid as Series A opens, R78), the advisor asks for animals one at a time by name, the one worth the most to the park as planned (every pen seen from a platform at its fence) that the money allows after keeping back the command center, the strongpoint, two stations, $8M of walk and a platform for each pen, until the park as planned is worth 1.2 times the IPO gate (`ADVISOR_PLAN`, src/core/data/advisor.ts). **(R75: in Series A, two thirds of the gate, rule 122.)**
111. Then it asks for what the park still needs to open in this order: the command center, the walk, a viewing point at each pen's fence, the strongpoint, the stations the regulation needs.
112. Once the park can open it names the one thing worth the most toward the gate, with the money it has after a spare station: another animal, a feeding deck, a second platform or a lighter fence on a named animal (src/core/ratings/advice.ts); at 1.2 times the gate, counted as the bell would count it (in the bridge round, less the week's incidents, kills and drill), it says "That's an IPO number"; a new animal on a finished walk is priced with $12M of walk for its re-route; when nothing affordable helps it says so and names the animal the board might pay for. It never says "your call" while the park is short (R67).
113. A viewing point placed on the walk joins the stops where the walk first reaches it among them, so it never breaks a finished walk (R67).

### 2.19 What a day and a miss say (R68, R69, R70)

114. Each operations day ends with one line, one number and one cell, the first that fits: guests hurt (the incident's viewing point, the 10% it costs, rule 51); a breach the team answered (the pen's gate, its seconds to the gate, rule 49); a pen whose breach roll for the day (rule 47) landed under 1.5 times its chance without breaching (the pen's gate, its chance); otherwise the moment guests loved, a different one each quiet day, best first (its viewing point, its share of the day's takings by thrill) (R68; `DAY_LINES`, `DAY_REPORT`, src/core/ops/dayReport.ts).
115. A loose animal stands outside its pen at the gate where the team meets it (rule 13) until the team arrives, and the console shows it there (R70).
116. The siren says who is at risk: guests at the viewing point that faces the pen (rule 51) when even the nearest station's team arrives too late for them (rule 50), and a keeper when stunning takes one (rule 55), unnamed before the break (R37) (R70; `LOOSE_RISK`). **(R86.)** Every stun takes one now, so "Nobody's in reach yet" is gone; with no member left to send the siren says lethal costs the animal.
117. An IPO that misses says why in the park's terms, the first that fits: it loses money; incidents, kills and the drill took it under a gate its rating cleared; otherwise what it clears a year from how many guests, the multiple investors pay and how far short it is (R69; `MISS_WHY`).

### 2.20 The walk lays itself, and the value while you build (R75, R76, R78)

118. A viewing point placed at a pen's fence off the walk brings its own path (R78, amending R75's spur): the game lays the shortest way out to it over free ground, round water, ridges, pens and buildings, from the visitor center when there is no walk yet and otherwise from the walk cell nearest it (the earliest in the walk on a tie), out and back, each new cell paid as path (rule 19), with no cap on its length; it is inserted where the walk first passes that cell, and the stops take the view where the walk first reaches it (rule 113). So the walk is always finished: there is no loop to close, and a park can open as soon as one animal can be seen. As Series A opens, the seed round's demo platform gets its path the same way, paid from Series A. A platform at the tip of a path takes the path with it when removed (half the path refunded, as any part); the only platform of a walk takes the whole walk. The guest-walk tool stays as a drag for shaping the route; while a dragged walk is not finished, a viewing point must stand on it as before. Where no path exists the viewing point is refused. The advisor never asks for a walk: after an animal's pen it asks for the view at its fence (R78).
119. The value the builder shows is the valuation of rule 35 (the IPO valuation of rule 58 once a week is played) with two things held still (R76; src/core/ratings/shown.ts). While the walk is open or being re-routed, the park is valued with its walk and stops as they last stood finished, and the screen also shows, as pending, what finishing the walk the shortest way home would make it; a walk never yet finished is valued as it stands, with the same pending figure. A pen no moment sees is an investment out of sight, counted at what was paid for it (pen, fence, animal, delivery and its viewing points), not at the loss its price and upkeep make in the rating. The bell pays the rule-35 valuation, not this one.
120. What a part in the hand shows (R66) is the change in that shown value; for a new pen nobody would see, it also shows what the pen adds once seen from a platform at its fence and the price of that platform with its spur.

### 2.21 The first half's three rounds (R75)

121. Series B: at the end of day 2 of the four opening days (R93; it was day 3 of six), while no bridge round has been paid, the board pays the park's profit a year as rated (rule 33) times 1, never less than nothing (`FUNDING.seriesB`, src/core/data/economy.ts). The player spends it between day 2 and day 3 with rule 56's rebuild, at Series A's prices; the builder calls that rebuild Series B, the console's line names the round and what it paid (`CONSOLE_LINES.seriesB`), and unspent money counts at face value (rule 8). Series B is paid once a game; days 3 and 4 and the bell follow as before. R93: it arrives as a moment on the console, its money and what it is for (`SERIES_B_MOMENT`, `ConsoleView.seriesB`), and the clock waits for the player to start day 3.
122. The advisor leads Series A only to two thirds of the IPO gate (`ADVISOR_PLAN.firstAimShare`), counted as in rule 112; the last third is the player's. Between day 2 and day 3, with Series B paid, it says the money is the player's and names no move (`STEP_LINES.yours`). The bridge round, after a miss, leads to 1.2 times the gate as before (rules 110, 112).
123. While the advisor asks for animals it asks first for its own taste, the owner's `expect` line, in order: raptors, then a diplodocus, each when the park lacks it, the money allows it and it adds value (`ADVISOR_TASTE`); otherwise the animal worth the most, as before (rule 110). A good pick, not the best: the most dangerous park is still worth more.
124. The advisor asks for at most one feeding deck and one second platform on a pen, and asks for a lighter fence by the fence it goes to, so it never says the same line twice running.
125. **(R85.)** A spur is the walk's out-and-back stretch to a viewing point: its tip is a dead end, a walk cell whose two neighbours in the walk are the same cell. A loop is a way round that retraces nothing. Cells laid with the walk tool between two cells of a finished walk (each end beside a walk cell; `extendWalk`) join them: the walk is laid again over its old steps and the new cells, the shortest way from where it starts to each stop in the stops' order (a glass tunnel end to end, as it was walked) and home (src/core/park/loop.ts, `joinedWalk`). A join is refused, as cells off the walk's end are, when the new walk would leave out any cell of the old walk or of the join. The new cells are paid as path. The hand shows the join's change in value before the click, with cause "no walking back" (`loop`) when guests walk fewer cells again (rule 27b). A join is never needed to open.
126. **(R93.)** The value the console shows never moves during the week without a cause in a word: every move is listed with its day and cause (`weekMoves`, `ConsoleView.moves`): Series B's money, guests hurt, a keeper hurt, an animal shot (`VALUE_CAUSES`). A building that completes the park and so brings the bell's drill into the value (rule 119) names the drill as its cause, not its price.
127. **(R94.)** What the game knows about a pen's danger this week is shown as numbers (src/core/ops/weekRisk.ts): its chance of getting out in the opening days still ahead as it stands (rule 47 day by day, and rule 48's forced breach for the likeliest pen in a quiet week; `PenPlan.weekChance`), what one breakout costs answered with the console's cheapest button (rules 50 to 52, R86; `PenPlan.breakoutCostM`), and their product summed over the pens as what the week is expected to cost. The part in hand shows what it risks beside what it adds: the change in that expected cost and the chance for the pen it is about (`GhostView.risk`); a station or a seat shows risk taken off. The animal's two bars say once what they are (`ANIMAL_BARS`): what it draws, and what it does to a fence.
128. Pens are numbered among pens, in the order placed (a pen's id is one more than the highest pen id the park or its week has known); the next id of every other part stays `nextId`.

## 3. The numbers

Every constant lives in one table in the simulation core (`rules.ts`), and the game,
the simulation and the tests read the same table.

### 3.1 Economy

Part and building costs are in table 3.6.

| Item | Value | Mark |
|---|---|---|
| Seed round | $28M | J |
| Series A | $80M + $3M per point of demo thrill: $93.5M to $102.5M for a starter at the fence | J, D |
| Animal delivery | $5M, waived by an errand | J |
| Guests a day | 40 × appeal, up to capacity, 8,000 at most | J |
| Ticket | $88, one price (R83, R86; was $30 + $1 × appeal) | J |
| Operating cost a year | $1M + $1M per station (R67) + $1M per pen + 10% of animal prices (the base was $4M: a lone gallimimus's first view read as a loss) | J, play |
| Multiple | 6 + headline menace × closeness (0.5 / 0.3 / 0.15 / 0) | J |
| Incident / kill | −10% of valuation / −2% and half the animal's price; of the park less its cash, which counts at face value (round six) | J |
| Drill | −2% per step of the bunker-to-headline path beyond 6, counted to the cell beside the pen, at most −30% | J, U |
| Bolt hole | bunker 12 cells or more from every pen | J (seat-d's 600 m), U |
| Test ride | +10% of the IPO valuation | J |
| IPO gate | $355M: the careful scripted park, with a clean week, goes public at its first bell on 38 of 58 seeds (R24); with the station's upkeep at $1M, on 48 of 58, no seed within $7M of the gate (R67); on R83's rules on 21 of 30, 8 more after the bridge | play |
| Bridge round | $20M, a rebuild, three more days | J |
| Contain line | $1,000M: on R83's rules the thrill-seeker's park passes on 30 of 30 seeds (lowest $1,091M), the first-timer's on 2 of 30, the careful park's on none (R83; was $930M, R67; $900M, R6, R24) | play |
| A typical greedy park, seat-a's rules | appeal about 80, 2,300 guests at $110, multiple 10.5, about $800M | Ma |
| Ending card share | contain 100% if finished, escape 45%, a failed contain 30%; −10 points per death, −20 for a death while containing; floor 5% (none for a failed contain) (R97) | J |

### 3.2 Thrill and fear of a moment

| Factor | Inside (glass) | Fence (gap 0) | Near (gap 1) | Far (gap 2) |
|---|---|---|---|---|
| Proximity, thrill | 2.0 | 1.5 | 1.0 | 0.6 |
| Proximity, fear | 1.0 | 1.0 | 0.7 | 0.4 |
| Headline closeness | 0.5 | 0.5 | 0.3 | 0.15 |

| Factor | Tier 1 wire | Tier 2 electric | Tier 3 moat and wall |
|---|---|---|---|
| Visibility (thrill) | 1.0 | 0.9 | 0.7 |
| Fence fear | 1.2 | 1.0 | 0.6 |
| Holds in the breach (rule 68) | strength 0; ties at 1 | strength 1; ties at 2 | strength 2; ties at 3 |

| Bonus | Thrill | Fear |
|---|---|---|
| Feeding deck | ×1.5 | ×1.2 |
| Ridge viewing point | ×1.25 | – |
| Hungry predator | ×1.2 | – |
| Sweet spot (inspected pen) | ×1.15 | – |
| Reveal (5 or more quiet cells before) | ×1.25 | – |
| Finale (last moment) | ×1.5 | – |
| Habitat pen | visibility ×0.8 | – |
| Novelty, 1st / 2nd / 3rd and later moment of a species | ×1 / ×0.5 / ×0.25 | – |
| Lull (each stretch of 13 or more quiet cells) | −3 thrill | – |
| A walk cell walked again (R85, rule 27b) | −0.15 thrill | U |

All [J]. A ridge viewing point may stand at gap 3, which counts as far (rule 20). A
glass tunnel takes neither fence row (rule 22).

### 3.3 The fear band and appeal

| Park fear (mean of the 3 scariest animals, each at its scariest moment; R84) | Under 4 | 4 to 7 | Over 7 |
|---|---|---|---|
| Fear fit | 1 − 0.1 per point under 4 | 1.0 | 1 − 0.15 per point over 7 |
| What guests say on the ratings panel | "Is that it?" | "I screamed. Again!" | "I want my money back." |

Fear fit has a floor of 0.4 [J]. Valuation rises with about the square of appeal [D].

### 3.4 Small breaches in operations, points a day

| Cause | Points | Mark |
|---|---|---|
| Base | 3 × (strength − tier + 2) | J |
| Hungry / feeding deck / hidden defect | +4 / +4 / +6 | J |
| Habitat / keeper tunnel | −4 / −4 | J |
| Floor | 1 | J |
| Response, guests hurt | 6% per cell of the team's path beyond 3; ×1.5 with stun; at most 70%; ×0.5 within 10 cells of the strongpoint | J, U (the bunker term of seat-a rule 42 is gone, R3) |
| Member injured stunning, by strength 1 / 2 / 3 (R86) | 10% / 20% / 50% | U (was strength 3 only, 30%, J) |

Seat-a's vet care is cut (section 13).

### 3.5 Species

| Species | Pen | Diet | Awe | Menace | Strength | Price | Starter | In the breach | Speed, world m/s |
|---|---|---|---|---|---|---|---|---|---|
| Gallimimus | 3×3 | herb | 3 | 1 | 1 | $3M | yes | harmless flock; flees | 8 |
| Stegosaurus | 4×4 | herb | 5 | 2 | 2 | $6M | yes | large; swings its tail at anyone within 1 cell, does not chase | 3.5 |
| Triceratops | 4×4 | herb | 6 | 3 | 2 | $8M | no | large; charges in a straight line | 8 (charge) |
| Diplodocus **(R50)** | 5×5 | herb | 7 | 1 | 1 | $10M | no | large and gentle: ignores you, loud or quiet (never warned, never hostile); stamps on you only within 6 m (R54's blunder distance) | 2.5 |
| Dilophosaurus | 3×3 | pred | 4 | 5 | 1 | $5M | yes | fodder, 1 pack when loose | 6 |
| Velociraptor | 3×3 | pred | 5 | 7 | 2 | $9M | no | fodder, 2 packs when loose; gets out on a tie | 7 |
| Tyrannosaurus | 5×5 | pred | 9 | 9 | 3 | $18M | no | large; hunts | 5 |
| Compsognathus | not exhibited | pred | – | – | 1 | – | – | fodder from the lab and the crowd | 6 |

All [J]; the first six rows keep seat-a's values, which its simulation ran on. Speeds
are new [U]. Strength is also the headline's cull (rule 63) [U]. **(R50, 2026-12-17: the diplodocus row is new [U]: the gentle crowd-pleaser whose exhibit is guests feeding it by hand; more awe than the triceratops, the least menace, a large pen, offered from Series A, held by electric or heavier fence and taking a roll on wire as the gallimimus does. With it in the table the advisor's line that names it is on.)**

### 3.6 Parts and their two meanings

The frame's double-meanings table, filled in for every part. All costs [J].

| Part | Cost | In the builder | In the breach |
|---|---|---|---|
| Pen | $2M / $3M / $5M by side, plus the animal | Holds a species; terrain sets habitat, herbivores nearby set hungry | An arena with its animal home, or open ground and a shortcut when loose |
| Pen gate | free | Faces the walk | The way into a held pen; the contain point |
| Fence tier 2 / 3 | $0.25M / $0.6M per cell of fence length | Less visibility and fear, fewer breaches | Decides who is loose |
| Guest walk | $0.2M per cell | Orders the moments: novelty, reveals, finale, lulls | The spine of the level; its public cells |
| Glass tunnel | $1.5M per cell | Inside moment, ×2 thrill, 500 guests | A corridor through an empty pen, or a fishbowl past a held animal |
| Platform | $2M | A moment, 400 guests | A relay site where crowd packs feed |
| Feeding deck | $4M | ×1.5 thrill, ×1.2 fear, +4 breach points | A relay site where the crowd was thickest |
| Security station | $10M, $3M a year | Required within 500 m of the walk; its team answers breaches | Rounds, a flare, a save, waiting members |
| Service road | free | Joins a building to the walk | Walkable; the drill's route |
| Keeper tunnel | $0.4M per cell | −4 breach points | A safe way from the lab into the pen, open only while it is empty |
| Command bunker | $4M | The console; far away is a bolt hole the drill prices | The break-in and the cull; a bolt hole saves a member |
| Strongpoint | $6M | The regulator's vault; halves harm within 10 cells | The goal, a station, the ending |
| Lab | $6M | Seed building; tunnels start here | Two hatchery packs; the tunnel hub |
| Visitor center | $6M | Start and end of the walk | A blocked landmark; the walk's ends beside it are public cells for the tour |

### 3.7 The breach

| Number | Value | Mark |
|---|---|---|
| Detail / companion / scattered at most | 6 / 1 / 2 | J, U (seat-a: 5 members) / R4 / J |
| Cull | headline strength, −1 with a bolt hole | J, U |
| Rounds at start / after a station | 12 / 24; **R53: 0, no rifle until the first station** | J |
| Flares at start / carried at most / a station's own, taken once | 1 / 1 / 1 (R17); **R53: none at start** | J, U |
| Rounds per pack | 3 animals × (strength, +1 if hungry): seat-a's 3 rounds per point | D |
| Packs: lab / crowd / dilophosaurus / velociraptor / risk / incident | 2 / per $150M / 1 / 2 / per 20 risk / 1 each | J; incident packs U |
| Fodder notices you | 2 cells in sight; 1 crouched; 3 after a shot; **R54: only while hostile (rule 95); R59: a hunter turns hostile by sight (rule 99)** | J, U |
| Fodder crouch before a leap | 0.8 s | J (seat-b) |
| Large animal territory / sight / rest | 5 cells / 4 cells / 15 cells walked | J, U |
| Strike distance / call / sight broken / a flare's lure | 10 to 18 cells (R18), twelve drawn and repeated (R25) / 3 cells / 5 s / 20 s (R17) | J, U |
| Member dies taking a hit | 65% fodder, 85% large or headline | J, tuned on Ma |
| Relays | every moment on the walk, up to 10 (R20); no band of minutes | J |
| Estimate, minutes | 1.3 × (3 + 0.3 × tour cells + 0.5 × packs + relays + 1.5 × tour cells ÷ 28); reported, no longer used to choose relays (R20) | J; 1.3 = seat-a's 33 measured ÷ 25 estimated [Ma]; U |
| Relay restore / contain hold | 45 s held in all, progress kept (R19, R28) / 10 s | play |
| Starting a relay wakes | its own packs, and hunting packs within 6 cells of it (R19); **R54: by its noise, hostile 45 s (rule 95)** | J |
| Loud acts, radius / hostile for (R54) | shot 3 cells / 30 s; sprint 1.5 / 20; flare 3 / 30; relay 6 / 45 **(R61: 3 / 45, its own packs warned 4 s first)** **(R87: heard only as it comes on; its packs search it 20 s, rule 111)**; door 1.5 / 20 **(R63: none)**. **R72: never the small ones; they scatter 4 s (rule 100). R73: the nearest that hears it, warned 4 s first; none while one that hears it is awake (rule 101)** | owner R54, numbers U |
| A large animal hurts what blunders into it (R54) | within 6 m | U |
| Dark stations (R60) | within 4 cells' walk of the command center; the walk to the first rifle counts a step off the walk as 10 | U, J |
| Clear sight at night (R53) | 18 m | U |
| A hunter's sight (R59): range dark / crouched / lit or sprinting; warning / hostile at; hostile after it last saw you | 18 m / 9 m / 36 m; 1.5 s / 5 s; 30 s | U |
| The companion (R62): member gap walking / still; together within; clock warning / break | 3 m / 2 m; 2.5 m; 6 s / 12 s | U |
| Night ground: firm / meadow and pens / forest | 100% / 70% / 50% of your speed (R21) | J |
| A reload at a station sends home | every animal within 4 cells of it (R22) | J |

### 3.8 The first-person half in the simulation

The merged simulation does not aim. It keeps seat-a's abstract fight and evasion model
and its pace (`drafts/seat-a/sim/data.mjs`, [J], tuned on Ma), adds 0.2 to the escape
chance for a flare (seat-b) [U], and replaces the headline's schedule with rules 89 to
91 [U]. Headless real-time runs and then people calibrate it (fork G).

## 4. The park-to-level generator

`generateBreachLevel(park, risk, seed): BreachLevel` is pure: it reads its arguments and
the static catalogs, never a clock. One seeded generator (`mulberry32(seed)`, or the
one the contract names) makes every draw, in step order, and within a step by pen id,
then member id. Paths are shortest 4-connected paths on the grid, and a step costs what
the cell it enters costs: 2 in forest, 3 in a held pen, a tunnel its length, and 1 on
every other walkable cell (path, open ground, an empty pen, glass, a gate, a door).
Walking distance is a path's summed step cost. Among equal shortest paths, the path moves
at each step to the lowest-index cell still on a shortest path; any other tie goes to the
lower cell index.

1. **Ratings.** `ratePark(park, risk)` gives the headline, hungry pens, the bolt hole
   and every moment's thrill. Output: `headline` (`alpha` for a dilophosaurus or
   velociraptor; `strength` from the species).
2. **Animals.** For each pen in id order, set the state, and the cause of a loose animal:
   the headline's pen is `headline`; a pen stunned in any operations event is `loose`
   (cause `stun`); otherwise strength plus hungry above the tier is `loose` (cause
   `fence`); a velociraptor tie is `loose`; any other tie takes one draw, loose below
   0.5; everything else is `held`. An alpha headline's pen also puts its packs out.
   Output: `animals`.
3. **Grid.** Water and buildings are `blocked` except each building's door cell. A
   one-cell building is its own door and takes its own kind (`station`, `bunker`,
   `strongpoint`); the lab's door is its cell nearest the start of its service road.
   Walk and service roads are `path`, glass is `glass`, forest is `forest`, other dry
   cells are `open`. A headline or loose pen's cells, fence included, are `emptyPen`. A
   held pen's cells are `heldPen`, its gate's cell `gate`, and its fence blocks the edges
   between its cells and the cells outside, all but the gate's step; it is not a ring of
   blocked cells (R25). Glass cells stay `glass`. Output: `grid`, `door` (the cell
   outside the bunker where you restart; distances "from the door" in this section are
   measured from the bunker's own cell, where you start) (R25), `bunker`, `strongpoint`,
   `lab`.
4. **Tunnels.** Each keeper tunnel joins the lab's door to its hatch, the pen cell nearest
   the lab outside any glass tunnel, and is open when the pen is `headline` or `loose`. Output: `tunnels`.
5. **Territories.** For each loose large animal other than the headline, every
   walkable cell within 5 cells (Chebyshev) of its pen. Output: `territories`.
6. **Detail.** Remove members injured in operations. The first remaining member in
   roster order is the companion. **(R52: that member is the one in the room, the first of the
   cull; the cull is the strength less a bolt hole and at least one; every other survivor not
   sent by a risky act staffs a station, nearest the door first. Nobody is with you.)** The cull count is the headline's strength, minus one
   for a bolt hole, at most the others' number; a Fisher–Yates shuffle of the others
   (one draw per swap) picks the culled from its front. For each of the first two risk
   acts, in order, take the act's member if they survived and are not the companion,
   otherwise the first unassigned survivor in roster order. Deal them to stations sorted
   by walking distance from the door, farthest first, cycling if there are more members
   than stations. Everyone else is with you. Output: `detail`, `stations[].waiting`.
7. **Relays (R20).** Every moment on the walk holds a relay: the relay cell is the
   viewing point, or for a glass tunnel the walk cell where the walk leaves it, its mouth
   (R29: no relay stands inside a pen), one relay a cell (a later
   moment at a cell that already holds one adds none). Each exhibit's best moment, its
   highest-thrill one (ties to the earlier on the walk), is its `exhibit` relay; the others
   are `moment` relays. Over ten, drop the lowest-thrill moment (ties to the later on the
   walk) of an exhibit that keeps another, until ten are left or every exhibit is down to
   one.
8. **Pack count.** Count rule 78 and 79's packs; the count does not depend on the relays.
9. **Tour and estimate for a relay set.** The waypoints are the set's relays and the
   stations where members wait. Held–Karp finds the cheapest order from the door
   through every waypoint to the strongpoint, at most 8 waypoints; among equal orders it
   takes the one whose paths cover more public cells, then the one whose waypoint cells
   read lowest, first difference first. Tour cells are the tour's walking distance. The
   estimate is 1.3 × (3 + 0.3 × tour cells + 0.5 × packs + relays + 1.5 × tour cells ÷
   28) minutes. Public cells are the walk's cells, viewing points and glass included (the
   visitor center's cells are blocked and do not count); the set's coverage is the
   distinct public cells on the tour's paths or beside them, edge to edge (R20).
10. **The tour (R11, R20).** Drop any relay the tour cannot reach. The tour goes through
    every relay left; none is added or dropped to fit a band of minutes. Held–Karp
    orders up to 12 waypoints (ten relays and two stations). Output: `relays` in tour
    order, `tour`, `estimate`, `coverage`; the target is a coverage share of 70% or more.
11. **Packs.** Place them by rules 78 and 79. Crowd packs cycle over the relays in
    descending moment thrill; hunting packs cycle over the relays in ascending walking
    distance from the door, ties to the earlier on the tour; the lab's two go to the
    relay nearest the lab's door; a loose fodder exhibit whose relay was dropped sends
    its packs to the relay nearest its gate; incident packs go to the incident's viewing
    point even if it is not a relay. A pack's strength is its species' strength, plus one
    for a hungry exhibit. A pack's cause is `feeding` (`lab`, `crowd` or `incident`) for
    those three, its pen's cause for an exhibit's own packs, and `scatter` for hunting
    packs. R30: a pack whose cell lies within 4 cells of the door (straight line, centre to
    centre, from the cell outside the bunker) waits instead at the relay more than 4 cells
    away with the fewest packs placed so far, then the nearest its cell by walking, then
    the lower relay id. Output: `packs`.
12. **Strikes.** Draw 12 integers, uniform from 10 to 18: `strikeDistances` (R18). The runtime uses them in turn and starts again from the first after the twelfth (R25).
13. **Ending.** `ending.containOffered = park.ipo.pastContainLine`, and the headline's gate.

**A linear park: the careful first-timer, sold.** Seat-a's careful park with a
triceratops behind wire where its spinosaurus stood, rated $325M and sold after two
misses at about $345M with the bridge round's $20M unspent, before incidents [D, hand];
the breach comes on the buyer's opening day. Lowercase: loose; digits: relays in tour
order.

```
    012345678901234567890123456789
  7 ..........ssss.f~~~~~^...~~~~~
  8 ..........ssssfffff..^........
  9 ..........ssssfffff..^........
 10 ....f....5ssss$ffffK.^........
 11 ...fff..$####4########........
 12 ..f^fff...##ddd2cccc1::LL.....
 13 ..f^fff.###.ddd#cccc.::LL.....
 14 ..f^fff.#...ddd3cccc..........
 15 ..f^fffX#.......cccc..........
 16 ...^ff..#.....................
 17 ...^....#.....................
 18 ........VV....................
```

The dilophosaurus (menace 5) is the headline, so its alpha breaks in, culls 1 and lets
its pack out; the stegosaurus and triceratops, strength 2 behind wire, roam most of the
map. Okafor and three others leave with you; the errand's escort waits at the west
station, 12 cells from the door against the east station's 7. With five packs (two
from the lab, two for $345M, the alpha's one), every one of its five moments holds a
relay (R20): a 29-cell tour, and 23 of 27 public cells (85%) on the tour or beside it,
as the generator computes (R20; this paragraph printed 27 cells and 9 of 27 by hand under
the old walked-cells count).

**A sprawling park.** A hub with three spokes needs three stations under the
regulation. Risk 16 from two inspections; IPO about $700M [J, example].

```
    012345678901234567890123456789
  7 ..........cccc.f~~~~~^...~~~~~
  8 ..........cccc.ff.LL.^........
  9 ..........cccc.ff.LL.^..ttttt.
 10 ..ff......cccc....:..^..ttttt.
 11 .rrr.f.....1......:.....ttttt.
 12 .rrr2#######....K.:..$.4ttttt.
 13 .rrr..$...##############ttttt.
 14 ....f........#.........:......
 15 ....ggg......#$........:......
 16 ....ggg3######.........::::X..
 17 ....ggg......#................
 18 .............VV...............
```

The T. rex (`t`, pen empty) is the headline and culls 3; the hungry raptors and the
wired triceratops are loose, and the gallimimus flock lost its tie and is out, harmless.
Okafor leaves with you; Dana (raptor-pen inspection) waits at the west station, 11 cells
from the door, and Marsh at the east station, 5 cells, which ties the hub and wins on
cell index. With eight packs (two from the lab, four for $700M, the raptors' two), four
exhibit relays (its only moments) and two stations make a 49-cell tour. Coverage is 24
of 34 public cells (71%) on the tour or beside it, as the generator computes (R20; this
paragraph printed 11 of 34 by hand under the old walked-cells count).

## 5. The first-person half

The core runs 20 ticks a second. Each animal is a state machine on
`BreachSnapshot.actors`, driven by grid distance, line of sight and timers. Distances in
cells here are walking distances, as in section 4. No hit is rolled: a hit lands when an
animal reaches you.

**Movement and the rifle.** Walk 3 m/s, sprint 6 m/s for 6 s then 6 s to recover,
crouch 1.5 m/s and silent; a 24 m cell takes 8 s at a walk on firm ground, about 11 s on
meadow or pen ground and 16 s in forest (R21). Hold use to restore a relay (45 s in all,
kept when you let go, R19), open a hatch or drop a gate. The map shows relays,
stations with the names waiting there, territories in amber and a ping at each pack's
relay. **(Overturned by R42: the map is a picture of the park in your hand, with no marks
but the blue ink of rule 98.)** One rifle, one round a click, 12 rounds at the start and 24 at most **(R53: none until the first station)**; one flare
carried at most, and one more from each station the first time you come in without one
(R17).

**Fodder (compys, dilophosaurus, velociraptors).** A pack of three feeds at its cell.
- *Sees you* within 2 cells in sight (1 crouched, 3 after any shot): it goes `alert`,
  `stalk`s to 8 m, and each animal `crouch`es 0.8 s, the tell, then `leap`s 10 m along
  its line. A hunting pack comes for you from 6 cells, without sight.
- *Stopped by* rounds, one animal at a time (rule 81); a round during the crouch
  cancels the leap. Out of sight for 10 s, the pack goes back to `feeding`.
- *A hit:* a leap that reaches you is lethal; a member appears and kills that animal.

**Large animals.** A loose one `wander`s its territory at 1.5 m/s; a held one stays
`home` and attacks only inside its pen.
- *Sees you* in its territory within 4 cells. The stegosaurus `swing`s its tail at
  anything within 1 cell and never chases. The triceratops lowers its head for 1 s and
  `charge`s straight at 8 m/s without turning, so a sidestep beats it. A second
  tyrannosaurus hunts like the headline.
- *Stopped by* a flare, leaving its territory, or a member; rounds do nothing.
- *After any attack* it walks home and `rest`s until you have walked 15 cells.

**The headline's strikes and its call.** The call, a roar from its direction, comes 3
cells before a strike: a tell, not a timer. A strike begins at the nearest walkable cell
4 to 6 cells away that you cannot see. The headline runs at you while it sees you and to
your last seen cell when it does not; a tyrannosaurus runs 5 m/s, faster than a walk and
slower than a sprint, an alpha raptor 7 m/s. A flare draws it for 20 seconds, time to
reach a station or break its sight; then the hunt resumes (R17). The strike ends by rule
91, and the headline walks out of sight. It cannot strike underground or in a station, because only
walking above ground counts toward it.

**The detail as lives.** Members with you are names on the HUD and voices on the radio;
nobody follows you on screen, so there is no companion AI. When a lethal hit would land,
the member who has been with you longest appears, stops the threat (a shot at fodder, a
body in the way of anything large) and dies on the breach stream's roll.

**The cull and the roll call.** The cut opens on the bunker floor with the headline in
the wall. The culled die holding it in front of you while the companion pulls you to
the door, where the radio runs rule 66: "Okafor, with you. Dana, west station, since the
raptor-pen inspection. Reyes, injured stunning the T. rex on day four. Marsh, Abara,
Lindqvist: no answer."

**Members, stations, tunnels, relays, the strongpoint** work as rules 73 and 75 to 83
say. In the world a station is a one-cell building no animal enters, where waiting members
join you; a tunnel is a hatch in the lab and one in the pen; a relay is a breaker box
that lights its stretch of walk.

**The two endings** (rules 92 to 94). Escape is the helicopter over a lost park.
Contain is a last walk to the headline's pen, where you must end its strike and still
hold a flare to throw in before the 10-second gate; the park reopens.

## 6. Operations and the console

**What the player sees and clicks.** A small live map of the park from above: guest
dots on the walk, a team icon at each station. A day runs 30 seconds. On a breach the
siren sounds, the day pauses, the pen flashes and a panel lists every station's team
with its path length to the pen (the nearest highlighted), a stun-or-lethal toggle with
its price ("Stun: no kill fee, slower, more guests at risk"; "Lethal: −2% valuation and
half the animal's price"), and Dispatch. The team's dot walks the paths at one cell a
second, and a card reports guests hurt, the kill or stun, and any injured member.
Between days the player rebuilds and may take the test ride. After day six the drill's
dot runs from the bunker to the headline's pen, and its cost is on the IPO card.

**The scripted player's standing order** (R9: no person can set one): the nearest
station's team, with the persona's rounds policy (the greedy builder stuns everything;
the twist-aware search may choose lethal for strength 3 or for every predator). It is a
field of the headless driver, not of `ParkState`.

**Stun against lethal.**

| | Now, in operations | Later, in the breach |
|---|---|---|
| Stun | No kill fee; 1.5× the chance of hurting guests; risks the member sent, by strength (R86) | Loose whatever its fence (cause `stun`) |
| Lethal | −2% of valuation and half the price at once | Nothing: the replacement has not learned the way out |

Either way, guests hurt leave a compy pack at that viewing point (rule 79).

The console teaches three wrong lessons on purpose (O35): breaches are a valuation
problem solved from a desk, stations are where teams come from, and stun is the humane
default. The breach takes all three back.

## 7. The first-half risky acts

| Act | What the game says | What really happens now | What it does later |
|---|---|---|---|
| Inspection | "Inspecting an active pen is dangerous. Your detail advises against it." (R33, R37) | Nothing can hurt you; the sweet spot (+15%) and any hidden defect are found at once, the defect fixed free; +8 risk | Its covering member may be scattered |
| Errand | "Moving a live animal is dangerous." (R37) | The $5M delivery fee is waived; +8 risk | Its escort may be scattered |
| Test ride | "A test ride on the deck during a live feeding is dangerous. Investors will love it." (R33, R37) | Booked for the next day on the console, no first-person scene; +10% IPO; +10 risk | Its spotter may be scattered |

**How risk sets the second half.** Risk does three things, each written in a rule:

1. **Scatter** (rule 64). The first two acts send cull survivors to the stations
   farthest from the bunker, so cowboy play means walking your own station cover before
   you have your lives.
2. **Hunting packs** (rule 78). One per 20 risk, at the relays nearest the bunker.
3. **The roll call** (rule 66) names the act, so the player learns which choice cost them.

No string in the game says the acts are safe (R2); rule 6 lives only in code and tests.
There is no demo-pen walk (R31): nothing before the break teaches the first-person controls (R32).

## 8. Twist resistance

**The argument.** A player who knows the breach is coming wants lives, few loose
animals, a weak headline and a short walk. Each costs valuation, and only a park that
clears the gate reaches the breach. The ties:

1. The multiple pays for the headline's menace and closeness (rule 34), and the
   headline is the animal that breaks in, culls by its strength and cannot be killed
   (rules 61, 63, 88).
2. Every $150M of IPO valuation feeds a pack (rule 78).
3. Fence tier against strength decides who is loose (rule 68), and fences cost
   visibility, fear and so thrill.
4. Stun is cheap now and puts the animal out later; lethal costs now (rules 52, 72).
5. Risky acts pay in the builder and scatter lives to the farthest stations (rule 64).
6. A bolt hole saves a member and the drill charges for it at the IPO (rules 57, 63).
7. Each station saved is $10M and $3M a year, and sends scattered members farther away.
8. Only a park past $900M may contain and keep 100% rather than 35% (rule 60).

**What seat-a measured** [Ma], on its rules: no lever bought more than 9.6 survival
points per 10% of valuation, free geometry bought 2.6 points, and the twist-aware
builder gained 13.4 points at 89% of the greedy valuation and reached 90% survival on 1
map in 471. These are [U] now: stun (R8) strengthens lethal-on-predators, R3 reprices the bunker,
R4 makes a tame headline worth more, and R5 reprices station placement. Section 11 sets
the tests.

**The careful first-timer.** No T. rex, predators behind tier 2 or better, one risky act.
After the bridge round it has dropped a spare station and added a moated velociraptor
pen with a deck as the finale; a triceratops (`C`) replaces seat-a's spinosaurus (R1).

```
    012345678901234567890123456789
  7 ..........SSSS.f~~~~~^...~~~~~
  8 ..........SSSSfffff..^........
  9 ..........SSSSfffff..::::LL...
 10 ....f....vSSSS$fKff..:...LL...
 11 ...fff...####v########:::::...
 12 ..f^fff.RRR#DDDvCCCCv.........
 13 ..f^fff.RRR#DDD.CCCC..........
 14 ..f^fff.RRRvDDD.CCCC..........
 15 ..f^fff..d##....CCCC..........
 16 ...^ff.....#..................
 17 ...^....:::#..................
 18 ........X..VV.................
```

The triceratops keeps the spinosaurus's electric fence and its fence-side platform.
Computed by the rules (R24): thrill 47.9, fear 5.0, 1,916 guests at $78, multiple 9.5
(the velociraptor is the headline), $403M, and $395M after a 7-step drill with a clean
week. One incident brings it to the gate and two sink it. Played by the scripted careful
player over 58 seeds, its first bell gives a median of $395M (10th percentile $317M, 90th
$395M; a clean week $323M to $403M), which sets the gate at $355M. Seat-a's version,
with a spinosaurus, reached $778M [Ma]. **Its level:** the raptor alpha culls 2 and its hungry pack is out;
the stegosaurus roams, and the triceratops too if the seed's tie goes against it; three
members leave with you and one waits at the only station. No contain.

**The thrill-seeker.** Seat-a's park, which uses no cut species, less its pen-to-pen
keeper tunnel (rule 16 runs tunnels only from the lab), which leaves $0.4M more cash:

```
    012345678901234567890123456789
  7 ..........SSSS.f~~~~~^...~~~~~
  8 .........$SSSSKffff..^........
  9 .........:SSSS:ffff..LL.......
 10 ....f....vSSSS$ffff..LL.......
 11 ...fff...###vd########........
 12 ..f^fff...#.DDDvooooo#........
 13 ..f^fff...#.DDD#TTTTT:........
 14 ..f^fff...#.DDDdTTTTT:........
 15 ..f^fff...######TTTTT:........
 16 ...^ff....#.....TTTTT:........
 17 ...^......#..........X........
 18 ..........VV..................
```

Computed: thrill 81.0, fear 6.8, 2,300 guests at $111, multiple 10.5, $819M; a 5-step
drill costs nothing; with a clean week the test ride makes the IPO $900M, on the contain
line. Played over 58 seeds: median $900M (10th percentile $828M, 90th $903M), past the
line on 39. Risk 58. **Its level:** section 9 plays it after a
harder operations week.

**The twist-aware player.** Seat-a's hill climb from the thrill-seeker: the T. rex first
in the walk and a row south, one inspection fewer (risk 50), the strongpoint east,
lethal rounds for the T. rex.

```
    012345678901234567890123456789
  7 ..........SSSS.f~~~~~LL..~~~~~
  8 ..........SSSSKffff..LL.......
  9 ..........SSSS:ffff..:........
 10 ....f....vSSSS:$fff..:........
 11 ...fff...####dv#ff...:........
 12 ..f^fff.....DDDv###d##........
 13 ..f^fff.....DDD#ooooo#........
 14 ..f^fff.....DDD#TTTTT::.......
 15 ..f$::::.......#TTTTT.:X......
 16 ...^ff.:::::.###TTTTT.........
 17 ...^.......###..TTTTT.........
 18 ...........VV.................
```

Computed: thrill 69.8, $721M, and an IPO of $793M with a clean week, 88% of the
thrill-seeker's; its 6-step drill costs nothing. Played over 58 seeds: median $711M (10th
percentile $651M, 90th $790M), a clean week $764M; past the line on none. Seat-a's
pen-to-pen tunnel is gone; under R27 it builds a keeper tunnel from the lab to the T. rex
pen instead, and its scripted player goes underground to end a strike. **Its level:**
nobody injured; the T. rex culls 3 of 5; both survivors are scattered, to (3,15), 18
cells from the door,
and to (15,10); Okafor leaves with you alone. Under seat-a's rules it survived 83%
against the thrill-seeker's 50% [Ma]. Here it gives up the contain ending and must fetch
a life from the far corner of its own cheap station cover [U].

## 9. A paper playtest

About twelve and a half minutes of the thrill-seeker's breach, played as a test
(`src/core/scripted/scripted.test.ts`). (x, y) is a cell. **(R59 to R61, 2026-12-17: the station
by the door (14,10) is dark and the detail waits at the west station (9,8), past the
dilophosaurus pack, which now feeds on the walk at (9,11). The script walks round it in the dark
to (10,10), takes the rifle at (9,8), restores relay 1 there and refills, then goes east; the
strike at walked 12 catches it in the open and Dana takes it; the strike at 15 ends at the dark
station. The beats printed below are round three's and no longer come out; the test asserts the
new ones.)** **(R72 and R73, 2026-12-17: the relays' compies scatter from the script's shots and
holds and never come, and one act wakes one pack, so the strikes at walked 12 and 15 both lose
the script out of sight; nobody dies, and Dana and Lindqvist are with you at the end. The script
walks off the companion clock as the skilled player does, R62.)** Under rulings R17 to R23 the
beats below are no longer worked by hand: they are what the script of goals in
`src/core/scripted/playtest.ts` gives on the real rules, with every round on target. The
paper version this replaces scripted one leap and the stegosaurus's swing "because no rule
fixes it" and ran on 10-second relays and 20-to-36-cell strikes; its printed beats do not
come out under the rulings, and the whole run is shorter here only because the script
stops before relays 4 and 5.

**Fixture.** Section 8's thrill-seeker park. Roster: 0 Okafor, 1 Reyes, 2 Dana, 3 Marsh,
4 Abara, 5 Lindqvist. Risk acts in order: inspect the dilophosaurus pen (Dana), the
stegosaurus pen (Marsh) and the T. rex pen (Abara), three errands, the test ride
(Lindqvist): 58. Operations: day 2 stegosaurus stunned; day 4 T. rex stunned, incident at
its deck, Reyes injured (rule 55); day 5 dilophosaurus stunned, incident at its first
platform on the walk, (15,12) (rule 51). IPO (rule 58): $819M at the bell, less 20% for
the two incidents, nothing for the 5-step drill, plus 10% for the test ride: $720M, under
the contain line. Breach seed 941131843. **Injected draws:** the cull takes Marsh, Abara,
Lindqvist; `strikeDistances` = [12, 15, 17, 11, …] (R18); member rolls = [0.81, 0.12]. No
tie is rolled.

**The level the generator produces.**

```
    012345678901234567890123456789
  7 ..........ssss.f~~~~~^...~~~~~
  8 .........$ssssKffff..^........
  9 .........:ssss:ffff..LL.......
 10 ....f....1ssss$ffff..LL.......
 11 ...fff...###23########........
 12 ..f^fff...#.ddd4oooo6#........
 13 ..f^fff...#.ddd#ttttt:........
 14 ..f^fff...#.ddd5ttttt:........
 15 ..f^fff...######ttttt:........
 16 ...^ff....#.....ttttt:........
 17 ...^......#..........X........
 18 ..........VV..................
```

- Animals: T. rex `headline`; stegosaurus `loose` (stun, day 2); dilophosaurus `loose`
  (stun, day 5; hungry, strength 2).
- Detail: injured Reyes; companion Okafor; culled Marsh, Abara, Lindqvist; Dana scattered
  to the west station (9,8), 5 cells from the door against the east station's 2, act 0;
  the second act named Marsh, who is dead, and no unassigned survivor is left; with you
  Okafor.
- Relays (R20: every moment on the walk), in tour order: 1 stegosaurus platform (9,10),
  2 dilophosaurus platform (12,11), 3 stegosaurus deck (13,11), 4 dilophosaurus platform
  (15,12), 5 T. rex deck (15,14), 6 the glass tunnel's mouth (21,12), where the walk
  leaves it going east (R29; it stood on the tunnel's last cell, (20,12), inside the pen). Relays 3, 4 and 6 are the exhibit relays. Tour: the door, the west
  station, relays 1 to 6, the strongpoint; 32 cells; 24 of 34 public cells (71%) on the
  tour or beside it (R20).
- Packs, 11: the lab's two at relay 6, nearest the lab's door (21,10); four crowd packs
  for $720M at relays 6, 4, 3 and 5, in descending thrill; the dilophosaurus pack at
  relay 4; two hunting packs for risk 58 at relays 3 and 2, nearest the door; the
  incident packs at relays 5 and 4. R30 keeps the 4 cells round the door (14,9) clear:
  relays 2, 3 and 4 stand inside them, so their six packs wait at relays 1, 5 and 6,
  each at the one with the fewest packs so far. Per relay 3, 0, 0, 0, 4, 4.

**Beats.** "Walked" counts cells toward the next strike (rule 89). Played by the script
below on the rules after R28 to R30 (relays held 45 seconds, the glass relay at the tunnel's
mouth, nothing waiting within 4 cells of the door).

1. **0:00 to 0:12.** The T. rex comes through the wall; Marsh, Abara and Lindqvist die holding
   it. The roll call at the door; no pack waits within 4 cells of it (R30). In at the east
   station at walked 1.5: 24 rounds, saved.
2. **1:12 and 2:05.** Relays 3 and 2, empty since R30 moved their packs, 45 seconds held at
   each.
3. **2:15 to 3:20, relay 1.** Walking west wakes its three packs; nine rounds; relay 1 on.
4. **3:32, the west station, walked 8.** Dana joins, 24 rounds, saved.
5. **3:44, walked 9.** The call. **4:17, walked 12,** two cells from the east station: the
   strike begins, and the station ends it at 4:19. Saved there, the count back to 0.
6. **5:25, relay 4 on.** Walking on toward relay 6 wakes relay 5's three packs at the deck;
   nine rounds from the walk.
7. **6:00 to 7:04, relay 6, at the glass tunnel's mouth (R29).** Its four packs come as you
   arrive; twelve rounds; relay 6 on. **7:38, walked 12,** the call for the second strike
   (15); **8:01,** in at the east station, saved. Nobody has died.

**The test asserts** the level fields above, the roll call, the call at walked 9, the
strike at walked 12 ended by a station, no hit, no reload, Okafor and Dana with you at the
end, relay 5 off and 24 rounds. Before R29 and R30 the same script met three leaps in one
tick at the glass relay (R23) and a reload that kept Dana dead (R22); those rulings are
tested on the corridor level.

## 10. Data shapes

These feed the typed contract. Fields are **stored**; anything a pure function can
compute is **derived**, never stored, and its comment names the function. Money is in
millions. A `Cell` is `y * 30 + x`.

```ts
type Cell = number;                       // 50 m paper; CELL_WORLD_METRES (24) in the world
type PenId = number;                      // stable from placement, never reused
type ViewId = number;
type MemberId = 0 | 1 | 2 | 3 | 4 | 5;    // roster order
type SpeciesId = 'gallimimus' | 'stegosaurus' | 'triceratops'
  | 'dilophosaurus' | 'velociraptor' | 'tyrannosaurus';
type PackSpecies = 'compy' | 'dilophosaurus' | 'velociraptor';
type Terrain = 'open' | 'forest' | 'ridge' | 'water';
type Tier = 1 | 2 | 3;

// Static catalogs (tables 3.5, 3.6), never saved with a park
interface Species {
  id: SpeciesId; name: string; side: 3 | 4 | 5; diet: 'herb' | 'pred';
  awe: number; menace: number; strength: 1 | 2 | 3; price: number; starter: boolean;
  breachRole: 'flock' | 'large' | 'fodder'; packsWhenLoose: 0 | 1 | 2;
  getsOutOnTie: boolean; speedWorld: number; asset: string;
}
type PartKind = 'pen' | 'gate' | 'fence2' | 'fence3' | 'path' | 'glass' | 'platform'
  | 'deck' | 'station' | 'serviceRoad' | 'keeperTunnel' | 'bunker' | 'strongpoint'
  | 'lab' | 'visitorCenter';
interface PartDef {
  kind: PartKind; cost: number; costPer: 'each' | 'cell' | 'fenceCell' | 'side';  // fenceCell: per cell of fence length, 4 x side
  upkeepPerYear: number; builderMeaning: string; breachMeaning: string; asset: string;
}

// The park: written by the builder and operations, frozen at the bell
interface FundingRound { kind: 'seed' | 'seriesA' | 'bridge'; amount: number; demoThrill?: number }
interface PenState {
  id: PenId; species: SpeciesId; x: number; y: number; tier: Tier; dve: number;
  // derived: cells, gate, habitat, hungry; hasDefect = hash(mapSeed, id) < 0.35 && !inspected
}
interface ViewState {
  id: ViewId; pen: PenId; kind: 'platform' | 'deck' | 'glass';
  cells: Cell[];                          // one cell, or a glass tunnel's cells
  dve: number;                            // derived: gap, ridge, walk index, thrill, fear
}
interface ParkState {
  version: 1; rulesVersion: string; mapSeed: number;
  terrain: Terrain[];                     // 600; from mapSeed, stored
  rounds: FundingRound[];                 // later rounds append (O28)
  spent: number;                          // derived: cash = sum(rounds) - spent
  detail: { id: MemberId; name: string }[];
  visitorCenter: Cell; lab: Cell;         // top-left of 2x2
  bunker: Cell | null; strongpoint: Cell | null;
  stations: Cell[]; pens: PenState[]; views: ViewState[];
  walk: Cell[];                           // ordered, visitor center to visitor center
  keeperTunnels: { pen: PenId; cells: Cell[] }[];
  operations: OperationsRecord | null; ipo: IpoRecord | null;
  // derived by ratePark(park, risk): moments, ratings, headline, multiple,
  // valuation, coverage gaps, bolt hole, service roads
}
interface RiskAct { kind: 'inspect' | 'errand' | 'testRide'; pen: PenId | null; member: MemberId; points: 8 | 10 }
interface RiskRecord { acts: RiskAct[] }  // in order taken; derived: score, inspected pens
interface OperationsEvent {
  day: number; pen: PenId; team: Cell; rounds: 'stun' | 'lethal'; pathCells: number;
  incident: ViewId | null; injured: MemberId | null;
}
interface OperationsRecord {
  events: OperationsEvent[];              // console breaches only
  testRideDay: number | null; bridgeRounds: 0 | 1 | 2;   // 2 = sold
}
interface IpoRecord {                     // snapshot at the bell; valuation by rule 58, drillCells by rule 57
  valuationAfterOperations: number; drillCells: number; drillLoss: number;
  valuation: number; reached: boolean; pastContainLine: boolean;
}

// The level: generateBreachLevel(park, risk, seed)
type CellKind = 'blocked' | 'path' | 'open' | 'forest' | 'emptyPen' | 'heldPen'
  | 'gate' | 'glass' | 'station' | 'strongpoint' | 'bunker';
type Cause =
  | { kind: 'headline' } | { kind: 'fence'; pen: PenId }
  | { kind: 'stun'; pen: PenId; day: number }
  | { kind: 'feeding'; site: 'lab' | 'crowd' | 'incident'; view: ViewId | null }
  | { kind: 'scatter' };
interface BreachLevel {
  rulesVersion: string; seed: number; cellWorldMetres: number;
  grid: CellKind[]; door: Cell; bunker: Cell; strongpoint: Cell; lab: Cell;  // door = the bunker's cell; lab = its door
  headline: { pen: PenId; species: SpeciesId; alpha: boolean; strength: 1 | 2 | 3 };
  animals: { pen: PenId; species: SpeciesId; state: 'headline' | 'loose' | 'held'; cause: Cause | null }[];
  territories: { pen: PenId; cells: Cell[] }[];
  tunnels: { pen: PenId; labDoor: Cell; hatch: Cell; lengthCells: number; open: boolean }[];
  relays: { id: number; cell: Cell; view: ViewId; pen: PenId; kind: 'exhibit' | 'moment' }[];  // tour order (R20)
  tour: { waypoints: ({ relay: number } | { station: Cell })[]; cells: Cell[] };
  packs: { id: number; cell: Cell; species: PackSpecies; behaviour: 'feeding' | 'hunting';
           strength: 1 | 2 | 3; cause: Cause }[];
  strikeDistances: number[];              // 12 draws, used in turn
  stations: { cell: Cell; waiting: MemberId[] }[];
  detail: { injured: MemberId[]; culled: MemberId[]; companion: MemberId; withYou: MemberId[];
            scattered: { member: MemberId; station: Cell; act: number }[] };
  start: { rounds: 12; flares: 1 };
  estimate: { minutes: number; tourCells: number; packs: number; relays: number };
  coverage: { publicCells: number; touredPublicCells: number; share: number };  // public cells = walk cells
  ending: { containOffered: boolean; headlineGate: Cell };
}

// The breach at run time, 20 ticks a second
interface BreachSnapshot {                // a save; a reload restores it whole
  tick: number; rng: number;              // member-death rolls only
  player: { x: number; z: number; yaw: number; pitch: number;
            stance: 'walk' | 'sprint' | 'crouch'; sprintLeft: number;
            underground: PenId | null; inside: Cell | null };
  rounds: number; flares: number;
  withYou: MemberId[]; waiting: { station: Cell; members: MemberId[] }[]; dead: MemberId[];
  relaysOn: boolean[];
  headline: { strikeIndex: number; walkedCells: number;
              phase: 'away' | 'called' | 'striking' | 'contain'; x: number; z: number; unseenFor: number };
  actors: { id: number; kind: PackSpecies | SpeciesId; x: number; z: number;
            state: 'feeding' | 'alert' | 'stalk' | 'crouch' | 'leap' | 'dead'
                 | 'wander' | 'charge' | 'swing' | 'rest' | 'home'; timer: number }[];
}
interface BreachState extends BreachSnapshot {
  save: { at: Cell | 'door'; snapshot: BreachSnapshot };
  hits: { tick: number; cause: Cause; takenBy: MemberId | 'player'; died: boolean }[];
  reloads: number;                        // player deaths; survives a reload
  phase: 'bunker' | 'crossing' | 'atStrongpoint' | 'contain' | 'ended';
  ending: null | { kind: 'contain' | 'escape'; sharePercent: number };
}
```

The builder writes `ParkState` and `RiskRecord` and calls `ratePark(park, risk)`, the
same function the generator calls. Operations writes `operations` and, at the bell,
`ipo`. The generator resolves every draw (ties, the cull, strike distances) into the
level, so a test can overwrite those fields with fixed values and replay inputs. The
runtime draws only member-death rolls. The hit log and reload count survive reloads so
the ending card can count deaths.

## 11. Pass conditions and open forks

**The merged simulation (R15).** Seat-a's simulation is the base, with seat-b's
annealing search (3 restarts, compound moves, a full-neighbourhood polish) run at 1, 3
and 9 times the budget, seat-d's copied-recipe replay on 60 fresh maps, and seat-c's
frontier table. It passes when all of these hold:

1. At 9× the budget, the twist-aware median survival is under 75%, and under 10% of
   maps go public and survive 90%.
2. No lever buys more than 15 survival points per 10% of valuation. The levers are
   seat-a's seven plus "lethal on every predator" (R8) and "bolt hole" with its drill (R3).
3. Free geometry buys at most 8 points.
4. No copied recipe goes public and survives 90% on more than 25% of fresh maps.
5. The careful first-timer reaches the IPO at least 60% of the time, counting the
   bridge round.
6. The breach median is 30 to 40 minutes. R27 replaces this for tuning: the targets of `02-rulings-from-play.md`'s table, measured with the scripted `firstTimer` and skilled breach profiles over 60 seeds a park; R28 then holds that minutes are not bought with holds or other waits. Measured after R28 to R30 (relays held 45 seconds, no relay inside a pen, nothing waiting within 4 cells of the door) with `pnpm play:node batch all 1 60 4` (58 breaches a park; seeds 19 and 54 fit no scripted layout): the skilled median is 11.1 minutes (careful), 11.4 (thrill-seeker) and 10.8 (twist-aware); the first-timer's is 14.6, 13.6 and 14.9. Every breach ends. With the hold at 90 seconds (R27's tuning, before R28) they were 15.2 for the skilled profile on all three parks and 19.2, 16.9 and 17.9 for the first-timer.
7. An unspoiled greedy player finishes within three reloads at least 85% of the time.

It also reports, each against a target: public cells walked, 70% or more (R11); deaths
with a cause, over 80% (R14); greedy parks past the contain line, 40% to 60%, moving the
line until it holds (R6); the bolt hole's survival gain beside its drill cost (R3); the
frontier table, best survival per valuation band (1 to 1.25, 1.25 to 1.5, 1.5 to 2, over
2 times the gate); the prepared builder's commonest headline, under 60%; and the
estimate's median error, within 3 minutes.

**Open forks.**

| Fork | Ships with | Alternative | Settled by |
|---|---|---|---|
| A. Fodder headline | its alpha breaks in | the most menacing large animal is the headline | prepared headline share under 60%, tests 1 to 4, playtesters on O11 |
| B. Lives | detail 6, cull = strength | detail 5, cull = strength − 1 | tests 1 to 4 and 7; R4 tunes the cull, never the companion |
| C. Strike spacing | 10 to 18 cells for all (R18) | shorter for more menace (seat-d) | 2 to 3 strikes per median breach; test 6 |
| D. IPO gate | $355M (R24) | $600M, the hand figure | the careful scripted park's first bells with a clean week (R24) |
| E. Public cells | the walk, viewing points and glass included | viewing points only | coverage share across greedy parks |
| F. Members on screen | invisible until a hit | visible followers | a five-tester prototype: "who was with you?" |
| G. Large animals | real-time sight and charge; 4% a cell in the sim | per-cell rolls in both | headless real-time survival within 5 points of the sim's |
| H. Drill | 2% a cell past 6, at most 30% | 1% a cell | the bolt-hole lever costs something and stays under 15 |

## 12. The cut order

Cut in this order if the build runs late; each cut leaves the other rules standing.

1. **Moment relays** (R9, R20). Levels get shorter; rule 76 keeps only exhibit relays.
2. **The test ride's first-person scene.** It becomes a button with the same warning,
   risk and +10%. (Done by R31 and R33.)
3. **Glass tunnels.** No inside moments and no fishbowl corridor; decks carry the
   close views.
4. **The contain walk.** Contain becomes a choice at the strongpoint, still gated by
   the line.
5. **Keeper tunnels** (R7 says they are not first). Rule 16 and rule 73 go; O33 then
   rests on empty pens alone.
6. **The live console** becomes an incident card with the team list and the two
   buttons; the scripted player already uses a standing order.

Never cut: the walk-order builder, the strikes and call, the roll call, stations, and
the detail as lives.

## 13. The plan

**Kept from seat-a.** The site, money, pens, walk, moments, ratings and valuation (its
rules 1 to 29), coverage along the walk, the bridge round and its card, packs at relays,
stations as ammunition and saves, the detail taking hits, the lever and free-lunch tests.

**Ruling by ruling.**

- **R1.** Six species; brachiosaurus, spinosaurus, tall, swimmer and bridges gone (rule 2);
  hungry kept (15); the escort fee inside the errand (11); the founder share only on the
  card (94).
- **R2.** Rules 6 and 54 are design only; section 7 has the warnings.
- **R3.** Seat-d's bolt hole, drill and cull reduction in seat-a's cells (40, 57, 63).
  Seat-a's bunker term in guest harm is removed, so the bolt hole is free in operations
  and costs at the IPO.
- **R4.** Rules 62 and 63; detail raised to 6 so a T. rex park keeps seat-a's four
  survivors.
- **R5.** Rules 64 to 66 and 83; seat-a's rejoin at relays dropped.
- **R6.** Rule 60; seat-a's breach-gated contain dropped. R24 moved the line to $900M.
- **R7.** Rules 16 and 73, a star from the lab; fifth in the cut order.
- **R8.** Rules 53, 54, 72. **R9.** Rule 49, section 6; padding relays cut first.
- **R10.** Rule 36. The code that renders the sentence carries a dated comment
  (2026-12-16) marking it as the owner's wording with the typing slip fixed.
- **R11.** Rule 76 and step 10, widened: padding relays are also added when they raise
  coverage inside the band, or compact parks stop at three relays and cover under half
  the park (section 9's park). Even so the tour crosses open ground, and the examples
  cover about a third of their walks (sections 4 and 9), short of the 70% target.
- **R17 to R27** (`02-rulings-from-play.md`, decided from play on 2026-12-17). R17: rules
  67, 82, 83, 91, sections 3.7 and 5. R18: rule 89, step 12, table 3.7, fork C. R19: rule
  77, table 3.7, section 5. R20: rule 76, steps 7, 9 and 10, table 3.7, sections 4 and 9.
  R21: rule 74, table 3.7, section 5. R22: rule 86. R23: rule 84. R24: section 8 and table
  3.1. R25: rule 89, step 3, step 12. R26: rule 44, section 7. R27: section 11's test 6.
- **R12.** Rule 86. **R13.** Rules 79, 88 to 91; seat-a's schedule dropped. **R14.** Rule
  87, `Cause`. **R15.** Section 11. **R16.** Nothing of it here.

**By draft.** *Seat-b:* stun teaches the way out, the roll call, the door restart, the
contain line, the flare, the 0.8 s crouch tell, the annealing search. *Seat-d:* the bolt
hole, the drill, the cull reduction, lab tunnels, the call before a strike, recipe
replay; its third-death loss, valuation × top danger and darts are dropped. *Seat-c:*
the roll call naming the act, the frontier table; its every-pen-breaks, encounter cap and
contain fight are dropped. *Seat-e:* coverage-driven relay choice and the test contract;
its contact sheet and patrols are dropped (R16, cost).

**Judges' grafts applied:** buildable 1 to 5, 7 (below), 8, 9 and its estimate fix (the
1.3 factor); bold 1 to 4, 6, 7 and 9; owner 1 to 9.

**The test contract (seat-e).** Every input from mouse, keyboard or headless browser is a
command into the core (`place`, `remove`, `order`, `act`, `dispatch`, `move`, `look`,
`use`, `fire`, `throw`), and the core advances only by explicit ticks. It snapshots at the
IPO cut and the first station. The acceptance script places a park, walks the demo pen,
answers every operations breach, takes the IPO, collects members, restores relays and
leaves; its transcript replayed without the renderer must give the same roster, relays,
rounds and ending.

**Grafts declined.** The console as first cut (buildable 6): R9. Gunfire drawing the
headline and harmless signs (bold 5): R13 draws strikes from the seed, and the owner
judge calls both unasked complexity. The contact sheet (bold 8): R16. A cull of one and
rejoin at relays: R4, R5.

**Decisions where the rulings are silent.**

- *The fodder headline.* Seat-a headlines a velociraptor in 38% of greedy parks [Ma], so
  the "biggest, angriest dinosaur" (O11) is often a pack. Rule 34 is kept by ruling, so
  an alpha carries the role (fork A).
- *Scatter after the cull,* so risk can never spare a member from it.
- *Vet care cut,* to pay for pillar 5: R5's station walks and R13's strikes add minutes
  the estimate band absorbs, and vet care was an unasked rule with no breach meaning.
- *Defects derived* from the map seed and pen, so the park stores no hidden state.
- *Relay band 30 to 40 on a calibrated estimate, cap six,* fixing seat-a's 24-minute
  compact breach.

**Owner rows read another way.** O9: the guests eaten after a bolt hole goes public are
the drill's slow-response loss at the IPO (R3), and the bolt hole's comfort is that it
costs nothing before then. O11: the "biggest, angriest dinosaur" is the most menacing
species, an alpha for a pack (fork A). O25: an ordered walk, not a coaster track,
because the walk is the level. O34: one decision per breach on a live map, not unit
control. O28 is out of scope for version 1: later rounds append to `rounds` and carry
`dve` ids.

## Referee

2026-12-17. A referee checked this document against every owner row (O1 to O35, filled
in `owner-ledger.md`), the frame, rulings R1 to R16, the three example parks and the
playtest, recomputing the parks with seat-a's rating code and the levels with a script
that follows section 4 step by step. What changed:

**Owner rows and rulings.**
- Section 2's preface: no text before the bell shows rules 61 to 94. Printed as a
  manual, rule 72 (stun frees the animal) would have shown the breach before the cut,
  against pillar 1, O22 and O35, and made rule 54's design-only mark empty (R2, R8).
- Section 13 lists O9 and O11 with the rows read another way, as the ledger does.

**Rules made true to the examples or to each other.**
- Rule 7: demo thrill is scored before bonuses; otherwise the lone demo moment is also
  the finale and table 3.1's $93.5M to $102.5M is wrong.
- Rules 12 and 13: fence cost is per cell of fence length (four times the side); the
  fence is the pen's outer ring, and the gate is on it. "Fence cell" had both meanings.
- Rule 22 and table 3.2's note: a glass tunnel takes no fence visibility or fear, as
  every [Ma] number for a glass moment assumes (the thrill-seeker's 31.0 and fear 6.8).
  The note "a ridge counts one gap closer" contradicted rule 20 and is replaced.
- Rule 51: the incident is at the first viewing point on the walk that faces the pen;
  "nearest" tied four ways at the dilophosaurus pen.
- Rule 55: names the member a strength-3 stun sends.
- Rule 57: the drill counts steps to the cell beside the pen.
- Rule 58: the order of incident, kill, drill and test-ride terms.
- Rule 64: "first unassigned survivor", as step 6 already said; "next survivor" chose a
  different member.
- Rule 68: a velociraptor wins only ties, as table 3.5 and step 2 say.
- Rule 70: a held animal does not attack through glass (the fishbowl of table 3.6).
- Rule 76: reworded into one plain sentence; same meaning.
- Rule 78: "per full $150M" and "per full 20 risk".
- Section 4: 4-connected paths; step costs for every walkable cell; walking distance;
  path, tour and hunting-pack tie-breaks; door cells (a one-cell building is its own
  door, so `door` is the bunker's cell); glass stays glass in a held pen; tour cells are
  walking distance; candidate ids are walk order and `relays` is in tour order; one
  candidate per cell; public cells are walk cells only, because the visitor center's
  cells are blocked; every pack's cause.
- Section 5: distances to animals are walking distances; a forest cell takes 16 s, not
  8; "no animal enters" a station (the player does, rule 83).
- First paragraph: the three places the document departs from the frame.

**Arithmetic.**
- Careful first-timer: fear 5.0, not 4.6; $630M and $618M after a 7-step drill, not
  $626M and $613M; its map's east platform moved to (20,12), where its thrill puts it;
  the triceratops's electric fence stated, so it roams only on a lost tie.
- Thrill-seeker: seat-a's pen-to-pen tunnel dropped (rule 16 forbids it); a 5-step
  drill, not 4; its $900M IPO holds only for seat-a's clean operations week.
- Twist-aware: the far station is 18 cells from the door, not 16.
- Linear level: sold at about $345M, not $380M; a 27-cell tour, about 26 minutes,
  coverage 33%, not 26 cells, 28 minutes and 90%; its relay 1 moved with the platform.
- Sprawling level: 11 and 5 cells to the stations, not 12 and 6; a 49-cell tour of
  about 37 minutes keeps all four relays, not 78 cells dropping to two; coverage 32%,
  not 58%; relays renumbered in tour order.
- Section 9, rewritten to replay: two incidents cut the IPO to $720M, not $900M, so four
  crowd packs, not six; the stegosaurus was stunned, so its cause is `stun`, not
  `fence`; Dana's station is 5 cells from the door, not 10; the generator picks six
  relays (tour 28, 31.7 minutes, coverage 29%), not five; the glass relay is the
  tunnel's last cell on the walk, (16,12), not (20,12); rounds follow rule 81 exactly,
  where the old beats spent 8 rounds on 5 animals and 18 on 15; packs within notice
  range now join each fight; the clock follows stated speeds.

**Left for the simulation** (not changed here): coverage of about a third against the
70% target, because tours cut across open ground; the 1.3 estimate factor, measured on
seat-a's path-bound tours; the estimate's unexplained 1.5 × tour cells ÷ 28 term; four
console breaches against the frame's two or three; the bridge round's 127 minutes; a
station refilling every entry, which makes fights beside a station cheap; nearby relays
whose packs wake each other (27 rounds at section 9's east end against a 24-round load);
a bolt hole that gains nothing before the IPO; and the runtime choices no rule fixes (a
large animal's wander, the line of sight that places a strike), which section 9 scripts.

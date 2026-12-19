# Seat C: the island, the herd first

Design round 5, seat C, 2026-12-19, amended the same day to the owner's corrections to 06.
Simulation: `sim.mjs` beside this file (`node sim.mjs`, 0.6 s). Labels: **[research: file]**;
**[measured: sim]**, printed by `sim.mjs`; **[guess]** everything else.

**What the corrections changed here.** My draft's night was the control room's ring of six squares.
Now it is the whole island: from the beach's control room out to repairs in the squares the player
spent most time on and back to the wrecked airstrip, or a run for the town. The lease's sections
(rules that refused a drop) are gone; each square has a security rating from 0 to 10, built from
its herd and what stands on it, and 3 to 7 pays best. The player chooses when to move. The stable,
guest shelters and escapes are new. Of 06 section 7a I better items 2, 3, 4 (rule 26) and 8.
**What they did not change:** the herd's arithmetic, the sign, the keep, land and prices, the four
settings, the quests, the Ice Age's part N, and the idea.

## The idea in one sentence

Each square of the island is one herd with a sign of heads, and the game is reading that sign each
month and keeping as many raptors as half the plant-eaters, because a field feeds four plant-eaters
and they feed two raptors; the herds you kept are the packs you meet at night.

## The first hour (first-timer)

Before it: the move's lines (06 section 4). After the lease line a "Move" button stands by the clock;
the zoo's crowds halve each month the player waits (rule 20). They land. Each line is the
assistant's, said once, when the player first does the thing that makes it matter.

1. **On screen.** The island from above in the day's bright look: 8 by 6 squares of wild land, the
   town's roofs at the far west edge, the beach square to the east with the airstrip, a plane, the
   zoo's control room and its crates. His line, word for word (39 words): "now that you have a
   remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply
   isn't going to draw in the same crowd. So you're going to need to go upscale. And that means...
   resorts."
2. **First hand action: place a resort** on the beach (lit in the build bar). The top bar adds "The
   bank: 0 / 60 guests by month 5". Line (12): "Fifty beds. The bank wants 60 guests a month by
   month 5." The crates go into pens (the zoo's own tool). Line (16): "Wild land is cheap out here,
   far from town. Click a square to make it ours."
3. A meadow square ($2M); its sign is empty. Line (14): "Nothing here is food for a dinosaur. Plant
   fields: each one feeds four plant-eaters." Fields ($1M each), plant-eaters ($1M each). Line (14):
   "Every pair has one young a month. Give them room and they fill it." Heads go 4, 6, 9, 13, 19,
   20; months 2 and 3 are the island's slowest (the simulation's sags).
4. The herd passes its room. Line (16): "More than the fields can feed. The kitchen takes the spare:
   dinosaur is on the menu!" The bank is met in month 1 or 2. Line (13): "The bank's happy. The
   airline wants 320 guests a month by month 11."
5. Month 4 or 5, the herd is full. Line (15): "A full herd can feed raptors. Rich people pay a lot
   for a raptor safari." The player sets vehicle tours (a track, $3M) and drags the zoo's six
   raptors in. The square's shield, 5 since it was bought, reads 3; a month later, with nine, 1.
   Line (19): "People want their dinosaurs safe. That's the square's security, 0 to 10. They're most
   comfortable between 3 and 7." The build bar shows a station "+2", a fence, a shelter, an escape
   "+1". A station makes it 3.
6. Month 6: the first red head. Line (15): "Red heads are raptors the herd can't feed next month.
   Set how many we keep." Then (14): "Raptors past the keep are spare. They sell for peanuts;
   hunters would pay more." On a lodge (15): "Hunters only shoot what the herd can spare. They keep
   the count down for us."
7. A second herd. Line (13): "Guests on foot love the big ones. No raptors where people walk,
   though." When it is full (18): "Guests want to ride them. A stable tames four from the herd, and
   the herd grows them back."
8. Month 8: the film crew (12): "A film crew wants six raptors that eat well, two months running."
   With no safari, the hunter, his words (21): "man, I sure would pay a lot of money to mount one of
   these big ol' T-Rex heads on my lodge."
9. The airline met, months 9 to 12 (14): "The underwriters want 480 a month by month 18 before they
   insure the island." Then (12): "The Ice Age! Mammoths land in two months. Mark out their
   ground." The player marks a square and stakes parts. One click on a part is the cut.

The asks are **[guess, tuned in the sim]**. Seventeen lines to the cut: mine 12 to 19 words, his 39
and 21.

## Numbered rules

The herd, per square (one plant-eater species, gallimimus, and one hunter, the raptor):

1. Each pair of plant-eaters has one young a month: `born = P / 2`, rounded down. **[guess; his
   "grow up in a few months"]**
2. A field feeds four plant-eaters. Those past `4 x fields` are spare and go to the kitchen. **[guess]**
3. Each field hides two plant-eaters in its ferns; raptors cannot catch those. **[guess, from the sim]**
4. Each raptor eats one plant-eater a month or starves. Each pair of fed raptors has one young.
   **[guess; his "predators will overwhelm all available prey and then starve"]**
5. Raptors past the square's keep are spare: the lodge first, then sale. Hunt squares keep what the
   herd feeds unless set; tours squares keep all unless set. **[guess]**
6. A large animal takes the room and the ferns of one field. **[guess]**

Land, money and guests:

7. 8 by 6 squares of 10 by 10 cells: 500 m on the day's paper, 240 m at night (24 m a cell,
   **[research: night/island.mjs CODE.cellM]**). The town is column 0, rows 2 and 3; the lease is the
   beach square at column 6, row 2, with the airstrip and the zoo's control room. **[guess]**
8. A wild square costs $2M plus the buyout by column from town: 48, 24, 12, 6, 3, 0, 0, 0 ($M). A
   town square costs $200M and earns the cheevo. **[guess; his "super cheap", "prohibitively"]**
9. Fields $1M. A square takes meadow 5, forest 3, scrub 2, hill 1, beach 0. **[guess]**
10. A plant-eater $1M, a raptor $3M, both up 3% a month (rivals, as text); large animals at the zoo's
    prices **[research: numbers.json]**. Resort $10M, track $3M, station $4M, fence $2M, moat $3M
    more, lodge $6M, control room $4M, armoury $6M, shelter $3M, escape $4M, stable $6M. **[guess]**
11. A guest needs a bed. A resort has 50 and serves its square and the eight around it. **[guess]**
12. Guests a month: tours 4 a fed raptor, 1 a plant-eater, 3 a large animal; roam 3 a plant-eater, 10
    a large animal, none while a raptor is loose there; locked, each pen the zoo's crowd / 24 (x1.25
    on a hill) **[research: numbers.json crowds]**. A fed raptor is one the herd feeds: `min(H, P/2)`.
13. A guest pays tours $0.25M, roam $0.15M, locked $0.1M, a rider $0.2M. A lodge sleeps 8 hunters a
    month; a shot pays raptor $2M, plant-eater $0.75M, large $8M, tyrannosaur $25M. The kitchen
    takes 12 spare plant-eaters a resort at $0.25M. A spare raptor sells for $0.5M. **[guess]**
14. Upkeep a month ($M): resort 1, track 0.5, station 0.4, lodge 0.5, control room 0.3, locked square
    0.5, armoury 0.4, stable 0.4, shelter 0.1, escape 0.2. **[guess]**
15. The island's number is guests a month: guests in beds plus hunters who shot. A missed date costs
    $10M and two more months; missed again, the next ask comes. **[guess]**
16. A stable in a roam square takes four grown plant-eaters as mounts; each draws 5 riders a month.
    The herd grows them back by rule 1. **[guess; his "a dinosaur stable!"]**
17. Month 8: the film crew if a tours square holds raptors, otherwise the hunter. **[guess]**

Security, the move, the cut (rules 22 to 28, the night's, are in the three night sections):

18. **A square's security rating** = 5, less 1 for each pair of loose raptors and 1 for each red head,
    less 3 for a loose tyrannosaur and 1 for each other loose large animal; plus station 2, fence 1
    or moat 2, track 1, lodge 1, a control room within one square 1, armoury 1, shelter 1, escape 1;
    held to 0 to 10. **[guess]**
19. **Guests by rating.** Under 3, a share of them come: 0.4 at 0, 0.2 more a point. From 3 to 7
    all come and pay in full. Over 7 each pays 12% less a point. **[guess, tuned in the sim]**
20. **The move.** After the lease line the player may move at any time; the clock forces it five
    months later. The zoo's net halves each month after the order **[guess]**: what it earns is the
    island's starting money **[research: parks end3, a day's net taken as a month's]**.
21. The Ice Age comes with the third ask once the island holds 20 raptors in six squares in use, or
    at month 15: one wild square, seven parts at $0.5M. The cut is the click on part N, N = 3 plus
    the squares' mean rating over 2.5, rounded; nothing shows N. Four months past the third date the
    night comes anyway. **[research: numbers.json iceAge, wait 3, 7 parts; the rest guessed]**

## Land

People are what cost. Far squares cost $2M, so a player with the zoo's $32M to $82M **[measured:
sim]** owns a herd in month 0; every player buys the first three in columns 4 to 7, median 6
**[measured: sim]**. The town is for the rich at the end ($249M at month 17, seed 1's first-timer).
Terrain: meadow (5 fields), forest (3), scrub (2), hill (1, a view: pens draw 25% more), beach (pens,
the airstrip), town; odds 35/25/25/15 **[guess]**. At night the island is 1,920 by 1,440 m, eight
times 05's site **[research: night/island.md, 720 by 480 m]**.

## A square

A square is wild until bought, then has a setting. A herd needs fields; guests need a resort within
one square (a lodge brings 8 beds). Its security shows on a small shield from the day it is bought.

| Setting [his words] | Who comes, what they pay | What it does to the herd and the rating | Best on [measured: sim] |
|---|---|---|---|
| Completely locked down | The zoo's crowd, $0.1M | No herd: pens. Pens add no danger: 5, 6 by the beach's control room | hill, beach |
| Vehicle tours only | Safari guests, $0.25M | Breeds; raptors allowed; a track (+1). 10 raptors: 5 - 5 + 1 = 1 | meadow, forest ($13.3M a month) |
| Free to roam | Guests on foot, $0.15M; riders $0.2M | Breeds; no raptors; large animals draw 10 each | scrub with beds ($8.2M) |
| Free to hunt | 8 hunters, $0.75M to $25M a shot | Breeds; hunters shoot the spare; a lodge (+1) | scrub with no beds |

**The toggle.** In a hunt square each large animal has a switch: hunters may shoot it, or not [his
"can toggle individual dinos on/off"]. A named animal starts at off. Herds are decided by the keep.

**The small themed zoo and resort.** A locked square beside a resort is the zoo again: pens, and the
themed tower when three animals share a mark (04, as built). **The stable** (rule 16) is the roam
herd's other use: four become mounts, riders pay more than walkers, and the herd regrows them.

## The herd

Three numbers a square, each a row of heads on its sign: **fields**, **plant-eaters P**, **raptors
H**. A fourth, the **keep**, is set by the player. The month, by hand, for a meadow square of 5
fields (room 20, 10 hidden):

1. Born: half the plant-eaters, rounded down. P = 20 + 10 = 30.
2. Eaten: one each for the raptors, never the 10 hidden. Eaten = min(H, P - 10) = min(10, 20) = 10.
   P = 20. Raptors that ate none starve.
3. Young: half the fed raptors. H = 10 + 5 = 15.
4. Plant-eaters over 20 go to the kitchen: none.
5. Raptors over the keep of 10 are spare: 5, to the lodge or for sale.

Steady: 20 and 10 every month. The rule a player holds: **keep two raptors a field.**

**The sign** shows a head for each animal, empty outlines for room, and next month's raptors; a
raptor head is red if the herd cannot feed it next month. Red heads draw no guests and take a point
each off the square's rating. Reading the sign is one look: any red, lower the keep.

**Herd counts by month** (plant-eaters/raptors) **[measured: sim]**:

| Month | 0 | 2 | 4 | 6 | 8 | 9 | 10 | 11 | 12 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|
| Prey first, 2 raptors at 4, sign read | 4/0 | 9/0 | 19/2 | 20/4 | 20/9 | 20/10 | 20/10 | 20/10 | 20/10 | 20/10 |
| The same pack left alone | 4/0 | 9/0 | 19/2 | 20/4 | 20/9 | 20/13 | 17/19 | 10/22 | 10/7 | 10/7 |
| Raptors first, 6 on 4 | 4/6 | 9/0 | 19/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 | 20/0 |

Prey first works: the pack fills to 10 by month 9 and holds 9 to 10. Raptors first starve in one
month. Left alone the pack peaks at 22, eats the herd to the ferns and falls to 7. Hunts take spare
raptors, then spare plant-eaters, never more than the herd spares; the kitchen and sale take the rest.

## Money and the objective

Pay is rules 12, 13 and 17 less rule 14. The one number is **guests a month**, asked by three named
parties by dates (rule 15). A player behind can claim far land at $2M and fill it, plant a roam
square near beds, add a resort where guests are turned away, bring a square under 3 up with a
station, or miss, pay $10M and get two months. Nothing ends the game.

## The hunter's quest, and the film crew

The hunter comes at month 8 if no tours square holds raptors; his line opens it. Step 1: a raptor
shot in a lodge square ($8M). Step 2: "something with horns", a triceratops, switch on ($20M). Step
3: "a T-Rex head", a tyrannosaur, switch on ($60M); loose, it takes 3 off its square's rating. The
no-safari player finishes 3 steps **[measured: sim]**. A safari player meets the film crew: 6 fed
two months ($6M), 8 fed three ($12M), two fed packs at once ($15M), each step 10% more tour guests.

## Where the first half's later parts land

**The Dinosaur Parks Act** stays at the zoo; on the island "you aren't required to follow security
regulations!", and the rating replaces it. **The Ice Age** is the last project (rule 21): the cut is
part N, 4 to 6, months 12 to 19 **[measured: sim]**, and no player can tell which click it is. **The
morning after** is as built, on the beach (or at the town, rule 27), with the guests lost on its
count. Then the island goes on with no ask: land toward the town, the cheevo, the mammoths.

## Security on the island

The rating is rule 18: one number a square, on its shield, from what the herd is and what is built.
Plant-eaters alone rate 5; a tours square of 10 raptors rates 1 and needs a station (3) to keep its
guests. Red heads take a point each, so **an unread pack drags its square under 3**: the neglecter
has 4 squares under 3 at the cut and loses $97M of guests to them **[measured: sim]**.

**By day** (rule 19): under 3, 40% to 80% of guests come; 3 to 7, all, at full pay; over 7, each
pays 12% less a point. The sweep (a steady square built up the cheapest way, builds paid over two
years, net $M a month) **[measured: sim]**:

| Square | Rating: net $M a month | Best |
|---|---|---|
| Tours, meadow, 20/10 | 1: 9.0, 3: 11.9, 4: 11.8, 5: 11.6, 6: 11.5, 7: 11.1, 8: 9.2, 9: 7.0 | 3 |
| Roam, meadow, a triceratops | 4: 7.5, 6: 6.9, 7: 6.8, 8: 5.7, 9: 4.7, 10: 3.4 | 4 |
| Locked, four pens | 5: 3.0, 7: 2.4, 8: 2.0, 9: 1.4, 10: 0.9 | 5 |

3 to 7 is truly best by day, as he says; higher within it costs a little, and the night pays for it.
**At night** the rating sets four things: at 6 or more a square's raptors stay in it (rule 24); over
7 its unimportant exhibits hold (rule 25); its guests' lives (rule 28); the mean sets N (rule 21).
Scripted players at the cut: 6 to 14 squares in 3 to 7, 0 to 4 under, 0 to 2 over **[measured: sim]**.

## The night on the island

22. **Attention.** The day counts, for each square, the seconds its sign is open or it fills the view
    and 25 s for each thing done in it; for each exhibit animal, the seconds its card is open, its
    placing, moving, naming, a tower on it, and paint once paint exists. Kept in the save; no screen
    shows it. **[research: night/island.md section 3 lists what is counted today and what is not]**
23. **The repairs.** The player wakes in the beach's control room (05 rule 1: the rifle and 6 rounds
    at the door). The airstrip on the same beach is overrun, its plane drawn with M missing pieces
    (05's sockets), each a job (05 rule 6) in one of the M most attended squares, the beach left out;
    K = M - 2 (05 rule 7). The lead's first job is in the most attended square. K is the most of 3
    to 5 whose first-timer estimate is 22 minutes or under; 2 only if 3 passes 25. **[guess; tourOf]**

**The tour** **[measured: sim, island.mjs]**: K is 3 of 5, the median for every player. Of the three
repairs 1.4 to 2.5 fall in tours squares, the rest in hunt and roam (no safari: 2 hunt, 1 roam): the
night walks them through the herds they read. Squares on the route held 1.4 to 2.3 times the
attention of those off it; the most attended is a repair in 20 of 20. Legs 1.3 to 1.5 km; the night
18.3 to 20.9 minutes median, 13.5 to 24.8 in all. No vehicle at night (driving would be a new
verb); island.mjs's twelve zones of 336 by 480 m ran 30 to 32 minutes on foot **[research:
night/README.md]**. **The count's top animal** is 05's big one (rule 8), whatever its size; a
plant-eater at the top walks with a posse.

27. **The town.** The player may run west for the town instead: 1.7 km from the beach, no job, no
    rack. The way crosses the built squares first (their pairs come), and every free roaming pair
    goes for the town: it is people together (06 7a item 7). The night ends at the town's edge. The
    morning after, the airstrip is rebuilt for $30M and guests are halved for two months. **[guess]**
28. **Guests.** They sleep in resorts and at dawn live at their square's rating x 10%, 80% with a
    shelter, 90% with an escape (boats): under 3 7%, 3 to 7 50% to 60%, over 7 80% to 98% alive
    **[measured: sim]**. The rest feed the roaming pairs: 8 eaten keep a pair busy till dawn, at most
    half the pairs, and a feeding pair can be passed. The ending card shows guests alive as heads.

The town **[measured: sim, island.mjs]**: 14 minutes against the tour's 19 to 21; 2.5 to 7 pairs met
with 6 rounds; first-timer men 2.8 to 6.1, 28 to 50 nights lost of 100 where raptors roam, against
1.1 to 1.9 and 6 to 16 on the tour. For careful and no-safari, whose raptors are held or few, it is
cheaper in the dark (0.1 to 0.8 men) and costs the morning. The lead never points west.

## The animals at night

**Wild** are the herds' raptors, interchangeable, in pairs. Every player owns a night's worth for
reasons of the day: the zoo's six need a herd, tours pay most, the hunter and the film crew want
raptors, ferns keep a crashed meadow at 10/7, the Ice Age waits for 20 raptors or month 15. At the
cut **[measured: sim]**: follower 30, optimiser 35, careful 27, neglecter 36, no safari 24 [8 to
26], first-timer 35; few makes a quieter night. **Exhibit animals** are the individuals, the pens'
animals and single large ones, 6 to 16; they patrol out of their exhibits and back.

24. **Where they are.** A herd square rated 6 or more keeps its pairs in it; under 6, half roam the
    land between squares; red heads roam whatever the rating. Up to five pairs of a repair square
    come at the player. Raptors feeding on guests are busy (rule 28).
25. **Exhibits.** The three most attended animals break out from inside and patrol. The rest go by
    rating: over 7 they hold; 3 to 7 a plant-eater's pen within two squares of loose raptors is a den,
    its killers inside feeding or resting, and a hunter's pen holds; under 3 hunters break out too.
    Scripted: 0 to 1 held, 2 to 3 from inside, 2 to 5 dens **[measured: sim]**. At the first den the
    character says (4): "Something got in there."
26. **The hit** (bettering 06 7a item 4). A hit before the leap wounds; one in the leap kills (05 rule
    2). Either way the pack runs, and its square has learned: every pair of it keeps its distance for
    the night, in view, and follows, coming in only when the player is easy prey (the rifle empty, or
    hurt). Kill the runner too and the square's next pair comes, not knowing. Racks hold 0.8 rounds a
    raptor met (05 rule 12: 1.6). The first time a pack runs, his words: "maybe I should leave one
    alive". **[guess, set by the sim]**

**Against 05's one hit, one raptor, and 06's turn, on the scripted islands** (first-timer: rounds
left / kills / men / nights lost of 100) **[measured: sim, island.mjs fightOf]**:

| Rule | follower | optimiser | careful | neglecter | no safari | first-timer |
|---|---|---|---|---|---|---|
| Kill, 05's racks | 4 / 5.8 / 2.2 / 13 | 7.5 / 7.1 / 1.0 / 3 | 3 / 3.2 / 3.4 / 28 | 6.2 / 8.4 / 0.2 / 0 | 6.8 / 6.8 / 1.7 / 8 | 9 / 9.3 / 3.8 / 33 |
| Turn (7a 4), 05's racks | 7.6 / 0 / 0.1 / 0 | 11.8 / 0 / 0.1 / 0 | 3 / 0 / 0.3 / 0 | 10.8 / 0 / 0.1 / 0 | 11.6 / 0 / 0.1 / 0 | 12 / 0 / 0.4 / 1 |
| Rule 26, 0.8 a raptor | 1.5 / 2.2 / 1.9 / 16 | 1.6 / 2.6 / 1.7 / 14 | 1.8 / 1.3 / 1.5 / 11 | 2.5 / 2.4 / 1.1 / 6 | 1.6 / 2.4 / 1.4 / 9 | 1.4 / 3.2 / 1.8 / 14 |

One hit, one raptor puts the first-timer anywhere from 0.2 to 3.8 men: men follow the pairs met (5
to 15 here). 7a item 4 alone makes every night toothless: 0.1 to 0.4 men, the rifle full. Rule 26
puts all six in 1.1 to 1.9 men with 1.4 to 2.5 rounds left, and wounding clears a square.

**Seen before it costs.** Each clever thing has its tell:

| They do | The player sees first |
|---|---|
| A learned square follows | Eyes keeping pace at the edge of the light; the limping one among them |
| They close when the rifle is empty | The followers rise and come forward at the click of the empty rifle |
| Roaming pairs on the legs | Shapes crossing the next ridge, 05's eyes at 48 m |
| A den in a broken pen | The gate torn outward-in, feeding sounds, the character's line |
| The big one's patrol | Its call, as 05 rule 8; its posse walking ahead of it |
| The plant-eaters call | The herd standing across the path, every head turned to the player |
| The town draws them | Eyes turning west on every ridge once the player is past the last square |

**06's nine rules of thumb (7a).** I better four, each for a reason the sim or the island gave.

1. Two kinds of enemy: **stands**. Wild are the herds' pairs; exhibit animals are the individuals.
2. Attention is importance: **bettered**. The day counts squares as well as animals (rule 22): on
   the island the time goes on squares; the first repair is the top square's, which the sim missed
   in up to 5 of 20 games without it **[measured: sim]**.
3. Three states: **bettered** to the rating's bands (rule 25): "less often where security is high"
   left no den in any game, and a band can be read off the shield by day.
4. No wish to fight: **bettered** by rule 26: turning alone left the rifle full.
5. Seen before it costs: **stands**, as the table of tells. 6. Guests are food: **stands**, with at
   most half the roaming pairs feeding (with no cap all fed and the town met none).
7. People together: **stands**, at the town (rule 27); sight brings one animal's warning.
8. Plant-eaters in on it: **bettered** to one act. A herd stands in a body across the way; walk
   through and it calls, waking the nearest pack as a shot does (05 rule 5); going round is longer
   and quiet. One choice the player can see, where "wreck, block, hold ground" is three.
9. Nothing explained: **stands**. The character's two lines are all, one of them his.

**05's twelve rules on the island.** Stand: 1 (the door is the beach's control room), 3, 5, 6 (jobs
are repairs), 7 (sockets on the plane), 9, 10, 11 (the siren sends the big one to the airstrip).
Change: 2 (rule 26), 4 (item 7 above), 8 (the count's top animal), 12 (rules 23, 24, 26). R99's
1,500 to 2,100 m walk goes, replaced by 15 to 25 minutes.

## What each built thing is at night

| Built by day | In the dark |
|---|---|
| Tours square | The track is the lit way through its pack; its pairs stay in it if rated 6 or more |
| Roam square | Lit paths; the herd standing across them; large animals hold their ground (05 rule 9) |
| Hunt square and lodge | Pairs that have been shot at, deep in the square; the lodge is a rack |
| Locked square | Pens: held, broken from inside or a den (rule 25) |
| Fields | Tall ferns: by day they hide plant-eaters, at night raptors |
| Resort, shelter, escape | Lit ground, its sleeping guests, roaming pairs feeding; guests alive (rule 28) |
| Stable | A job for a piece of the plane; its mounts in the herd's body |
| Control room, station, armoury | Lit, a rack (05 rule 10); the beach's control room is the door |
| Fence, moat | Keep a square's pairs in it (they count in its rating) |
| Airstrip and plane; the town | The way out, its missing pieces drawn on the plane; the other way out |

The night adds no animal; wild squares hold none of their own; the threat meter reads as it did.

## How it is taught

The order is the first hour's. Each word the island coins comes with the line that first says it:
resort; beds; square; field; plant-eater and heads; kitchen and spare; raptor safari and vehicle
tours (his); security, 0 to 10 (his); red heads and keep; lodge and hunters; free to roam (his);
stable (his); film crew, hunter, Ice Age. Shelter and escape (his) are plain on the build bar with
"+1". The settings are pictures (padlock, jeep, footprints, lodge), his words on hover. "Zone",
"ferns hide", "N", "attention", "posse" and every word of the lore are never shown.

## Kept, reworked, deleted

- **Kept:** rounds 1 to 3 (the zoo) with the Act; pens, towers, size marks, names, the threat meter;
  the Ice Age's parts and N; the night (05 as amended), its rules as listed above.
- **Reworked:** the Ice Age is the island's last project, its part N moved by the ratings; the
  morning after is on the beach; the open park is the island going on; the tyrannosaur is the
  hunter's; the night's band becomes rules 22 to 26.
- **Deleted:** rounds 4 to 6 as rounds (the licence's checklist, the headline and its scenes, the
  float and its card); the open park's empty days; my draft's lease sections and refused drops.
- **New art:** terrain tiles; square posts; the shield; field patch; four heads; setting pictures;
  resort, lodge, stable, shelter, escape (a boat landing); fence and moat edges; track and jeep;
  crate; airstrip and plane, by day and with missing pieces; town roofs; film crew; the hunter.

## 06's decisions marked mine (section 9)

**Stand:** 1 (the zoo is 04's first three rounds, the Act there), 2 (the threat meter, which never
warns), 3 (two towers sharing an animal lose nothing), 4 (staying earns the starting money; its net
halves monthly), 7 (repairs as 05's jobs by attention, the first in the most attended square), 8
(the night adds nothing; the Ice Age's gate makes thin islands rare), 10 (the truce drawn by people
together, at the town), 11 (radio and operation not built), 12 (rivals are text, prices up 3%).
**Reworked:** 5, beds filled to guests a month, so a lodge's hunters count; 6, the attack at the
Ice Age's click to the click on part N, which the ratings move and no player can predict.
**Overturned:** 9, a hit that does not kill turns the pack, by rule 26: alone it took the first-timer
to 0.1 to 0.4 men with a full rifle on every island.

Its guesses: 8 by 6 zones and one airstrip **stand**. **Overturned:** a zone the size of the zoo's
first site (at 240 m the island's night fits 15 to 25 minutes); a month a minute (the player ends
the turn, 4 to 6 minutes for a first-timer); three counts with arrows (rows of heads, red for next
month, can be counted); section 7's town as the longest walk (shorter, costing packs and a morning).

## Decisions that are mine, for the owner

1. One herd species a square; large animals are singles. 2. Fields are bought; ferns hide two. 3. The
keep is the herd's one control. 4. The rating is 5 less the herd's dangers plus what is built. 5. The
Ice Age waits for 20 raptors or month 15. 6. The night starts at the beach's control room and ends
at its airstrip. 7. The first repair is the top square's. 8. Rule 26, racks at 0.8. 9. Plant-eaters
call. 10. The town draws the roaming packs; the morning costs the airstrip. 11. No riding at night.
12. Hunters who shot count as guests. 13. Asks of 60, 320, 480. 14. "DinoTopia" only in his lines.

## Build order

Today's six rounds stay the game until step 7; each step ends in a check that can fail.

1. **Herd core.** Rules 1 to 6 as pure functions. Check: a test replays the sim's three herd rows.
2. **The island behind a test door** (his standing request): grid, prices, fields, plant-eaters, the
   sign, months. Check: scripted players buy in columns 4 to 7.
3. **Settings, beds, guests, asks, quests, the stable.** Check: the sim's economy rows within 10%.
4. **The rating, shelters, escapes.** Check: the sweep's best lies in 3 to 7 in the core.
5. **Attention and the night's island.** The counts into the save; the level built from the island
   (the site out of `SITE`, no search scanning every cell: 2.8 million nav cells **[research:
   night/island.md section 2]**). Check: it builds in 3 s or less; no screen shows a count.
6. **Rules 22 to 28 at night**, and prebuilt islands at the cut (his test entries). Check: on them the
   oracle's first-timer loses 1 or 2 men, the night runs 15 to 25 minutes, the town costs more.
7. **The switch.** After the move's last line the player lands on the island; rounds 4 to 6 go.
   Check: the words check passes; a stranger buys, stocks and sets a square with no help.
8. **Going on.** Check: a scripted player buys a town square and the cheevo shows.

## The simulation

Six players, seeds 1 to 20: follower, optimiser, careful, neglecter, no-safari, and a first-timer
who runs raptors first or forgets fields (30% each), reads red and the rating a month late, turns
one pen for its view, and spends 10 s a month, 5 s a sign, 25 s an action **[guess]**. The tour,
fights and town are `island.mjs`'s `tourOf`, `fightOf`, `townOf`; 05's targets, `proxy.mjs`'s
`nightOf`. Results **[measured: sim]** (median [range], 20 seeds):

| Thing | Target | Result |
|---|---|---|
| Prey first works; raptors first; left alone; a reader holds | yes; gone; crash; within 2 | yes; month 1; 22 then 7; 9 to 10 |
| Crashes a game | readers 0 | 0 (first-timer up to 1); neglecter 2 [1 to 3] |
| First three squares' columns; cash back | 4 or more; month 12 | 6 [4 to 7]; months 6 to 9 |
| Settings best somewhere; tours' share | 4 of 4; most, under 80% | 4 of 4; 41 to 54% (next 20 to 37%) |
| Rating that nets most; squares in 3 to 7 | 3 to 7; most | 3, 4, 5; 6 to 14, under 3 only for the neglecter |
| Asks by the first date, follower | 12 to 16 of 20 | 20 / 16 / 1 (the third is live at the cut) |
| Repairs; most attended square repaired | K = M - 2; always | 3 of 5; 20 of 20 |
| Night, first-timer; skilled | 15 to 25 min | 19.1 to 20.9 [13.8 to 24.8]; 18.3 to 19.9 [13.5 to 24.1] |
| Raptors at the cut; individuals | 20 or more | 24 to 36 (no safari 8 to 26); 6 to 16 |
| First-timer men; nights lost (rule 26) | 1 or 2; 20 or fewer | 1.1 to 1.9; 6 to 16 |
| Town against the tour, first-timer men | dearer | 2.8 to 6.1 where raptors roam; 0.1 to 0.8 otherwise |
| First-timer's day, and with the night | N 66, I 144 | 119.5 [99 to 125]; 138 [120 to 145] |
| Months with nothing to do | 2 or fewer | 1 [0 to 2], months 2 and 3 |

**What the simulation made me change.** The stable at $0.3M a rider, six a mount, made roam beat
tours everywhere: now $0.2M and five. All roaming pairs fed on guests and the town met none: at most
half feed. The town over wild land was cheaper than the tour: it crosses the built squares. No den
formed (the beach sits at 6): states follow the rating's bands. The top square was repaired in 15 to
20 of 20: the lead goes there first. 06's turn left first-timers at 0.1 to 0.4 men: rule 26, racks
0.8 (0.6 gave 3.3 men, 34 lost; 1.0, 0.1 men). The follower met the airline in 19 of 20: asks from
180 and 320 to 320 and 480. K falling freely to 2 cut the careful night to 12 minutes.

**What it cannot show.** The skilled player keeps 5.1 to 6.6 rounds where 05 asks 4; racks at 0.6
reach 4.7 and break the first-timer. Kills (skilled 6, first-timer 3) fall by design under rule 26:
skilled hits 1.5 to 2, kills under 1. The proxy gives first-timer men 0.1 to 0.6 where `fightOf` gives
1.1 to 1.9 (its line was fit on parks with 05's singles). The 90 s quiet stretch. The lead: bots
spend flat time on individuals (top count 2 **[research: night/island.md section 3]**), so the
beach's diplodocus leads by its crowd. A person's night is longer than the bots'. The storyboard.

## The square, frame by frame

A stranger, no instructions. Words on screen counted per frame; the chat line counted apart.

1. **The map.** Wild squares in terrain colours; the beach with resort, pens, crates, the plane. Top
   bar: "$49M", "Month 0", the meter, "The bank: 50 / 60 guests by month 5" (10). Chat: the land line
   (16). *Could go wrong:* clicks the town. It shows "$200M" and greys the button.
2. **Hover a meadow square.** It lifts; tag "$2M" (1). Click: posts ring it, a shield reading 5.
   *Could go wrong:* buys a far west square at $50M. The tag said so.
3. **The empty sign.** A sprout "+$1M" and a plant-eater head "+$1M" (2). Chat: the field line (14).
   Each sprout lays a green patch and four empty outlines. *Could go wrong:* plant-eaters first; at
   the month's end they go to the kitchen and $1M each is gone.
4. **Stock.** Four clicks on the head fill four. Chat: the herd line (14). The month button runs.
5. **The setting.** Four pictures on the square's edge, footprints lit; hover shows his words (11).
   *Could go wrong:* the padlock. The heads go into pens and stop breeding; the outlines grey out.
6. **Full.** Twenty heads. Chat: the safari line (15). Click the jeep: a track draws, "$3M" (1). The
   crate on the beach shows "6" (1).
7. **Raptors in.** The crate dragged on: six raptor heads; the shield reads 3, next month 1. Chat:
   the rating line (19). The build bar lights a station "+2", a fence, a shelter, an escape "+1" (4).
   *Could go wrong:* ignores it. Guests fall to 60% that month, and the guests count shows it.
8. **Red.** Month 6: three red heads, the shield at 0. Chat: the red line (15). Arrows and "keep all"
   (2). One click down sets "keep 10"; next month the red clears and the shield is back.

Thirty words on screen at most, all but "keep" plain. The worst wrong turn costs one month.

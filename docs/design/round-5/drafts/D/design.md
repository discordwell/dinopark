# Round 5, seat D: the rent gradient

Seat D, written 2026-12-19 from the brief's seat line (start from land and money) and amended the same day to the
owner's corrections. The owner's words this answers: "So you get the land away from town super cheap (it's less
desirable) to kinda help you bootstrap your way up." Numbers carry a label: (sim) is measured by `sim.mjs` beside this
file on seeds 1 to 20 for five scripted players; (research) is read from `../../research/`; (guess) is mine to tune.

## What the corrections changed, and what they did not

1. The night runs over the whole island, from the control room's door to a wrecked airstrip, through three repairs in
   the zones the player spent most time on; or west to the town (rules 24 to 28). The two-zone night and helipad are gone.
2. The lease's conditions are gone. Each zone has a security rating from 0 to 10, and 3 to 7 pays best (rule 21).
3. Guests get shelters and escape boats, and the staff shelter is gone. Roam gets a stable (rule 22).
4. The player picks the month to move, and the council's dates run from the lease (rule 23).
5. Unchanged: the idea, the grid and its prices, the herd, the four settings, the quest, the Ice Age's Nth click, the
   hatchery as the floor, and the first hour's order up to the control room.

## The idea in one sentence

The island is a price map between two poles, the town that sells day trippers and dear land and the airstrip you build
that brings rich guests to cheap land, and each zone's best setting follows from how far it sits from each.

## The first hour on the island, for a first-timer, in the order met

Times are month ends for the sim's first-timer on seed 1 (sim; each act's seconds are guesses). The assistant speaks
once per new thing; each line is written out with its words counted.

0. **The move.** "You are allowed to choose when to move, after the new site has been located. You are forced to move
   once the regulatory clock runs out." (owner) A month at the zoo nets $4M (guess) and is a month less on the island
   before the council's first date. Seed 1's first-timer stays two months.
1. **Landing, 0:00.** The map: eight zones by four, the town far west, each wild zone priced. A1, 28 words: "This is
   the landing. Land is cheap out here and dear near the town. Rich guests fly in, so the strip goes first. Put it on
   the beach."
2. **The pens, 0:30.** A2, 15 words: "Our pens came on the boat. Buy the zone next door and lock it down."
3. **Beds, 1:30.** A3, 13 words: "Guests sleep in a resort. Build it beside what they come to see." Month 0 ends at
   5:50 with 27 guests staying (sim).
4. **The safari, 6:00.** A4, 17 words: "A safari is what they fly for. Buy the grass next door and set it to tours." A5,
   12 words: "Seed the prey first. Press + on the zone's sign for gallimimus." The sign: plants 40, prey 20, "feeds 8".
5. **The control room, 8:00.** A6, 18 words: "A control room keeps an eye on the safari, and its hatchery breeds us a
   raptor a month."
6. **Raptors out, 10:00.** A7, 15 words: "The grass is full. Truck the raptors over from their pens and switch them
   on." The first ask of 40 is met at 11:17. Seed 1's first-timer did one thing out of order: raptors before prey.
7. **Storms, 12:00 (month 2).** A8, 22 words: "Tuvalu gets storms. Guests feel safer with a shelter in their zone, and
   safer still with an escape boat on the coast." A shelter goes up in the safari.
8. **The rating, 16:00 (month 5).** A safari with 15 raptors loose falls to 2; a numbered badge appears on every
   guest zone. A9, 27 words: "Nobody makes us follow the safety rules out here. Guests still like to feel safe: each
   zone's number is its rating. Three to seven suits them best." A minute lost (guess); a station goes up.
9. **Roam, 19:00 (month 6).** A10, 20 words: "The town's day trippers like herds they can walk among. Roam pays near
   the town, once the people have sold."
10. **The red arrow, 22:00 (month 7).** A11, 21 words: "Red arrow: the raptors eat more than the prey can breed. Set
    a keep mark at the number on the sign." Two minutes lost (guess).
11. **The VIP party, 23:00 (month 8).** A12, 16 words: "A VIP party has landed. They will pay well to see ten raptors
    on one safari."
12. **A hunt and a missed ask, 30:00 (month 10).** A13, 20 words: "Raptors over the mark go to market at half price.
    Hunters pay four times that. Forest makes a good hunt." The second ask is missed at 96 of 150 (sim). A14, 18
    words: "We missed the council's number. That is three million a month until we meet it. More beds help."
13. **The stable, when it comes.** A15, 21 words: "A stable tames the big plant-eaters on a roam zone. Guests pay to
    ride them, and the town's day trippers too." Said when a roam zone first holds two large plant-eaters: never on
    seed 1, in 5 of 100 games by the cut (sim).
14. **The Ice Age letter, 35:00 (month 14).** A16, 25 words: "A letter from the Ice Age people. They will buy three
    hills zones side by side for their mammoths. You pick the hills. They pay."
15. **The cut, 38:00 (month 15).** The third hills click (N = 3). Nothing warns of it; the threat meter reads low.

## Numbered rules

1. **The grid.** 8 zones by 4 (guess). The town is column 0, row 1; the landing column 6, row 3 (owner: "3/4 of the
   way across"). A zone is 14 by 15 cells (guess; 15 by 20 until the night had to cross the island).
2. **People.** Households by steps from the town (a corner is one step): 400, then 30, 16, 8, 4, 2, 0, 0 (guess).
3. **Buying.** The landing's zone is yours on arrival. A zone costs its clearing plus $1M a household (guess). You may
   buy a zone that shares an edge with one you own. The town's grid costs $400M; buying it is the cheevo.
4. **Terrain** (guess), three hills or more in columns 3 and 4. Clearing, plants, cover, sight: beach $1M, 10, 1, 1;
   grass $2M, 40, 2, 1; forest $3M, 30, 6, 0.5; wetland $4M, 60, 4, 0.5; hills $2M, 20, 4, 0.75.
5. **Settings.** Each owned zone is locked down, tours, roam or hunt; changing one costs $1M (guess). Each animal kind
   on a zone's sign has a switch: off, in pens; on, loose in the zone. A truck moves a pen's animals for $0.5M (guess).
6. **Neighbours.** Roam and hunt are barred on a zone that touches an unbought zone with people.
7. **Ranges.** Zones of one setting that share an edge are one range: one herd, one sign, one keep mark.
8. **The herd step**, monthly per range. Plants K, cover S, prey P, large L, raptors R: share = 1 − (P + 3L)/K; prey
   born = round(P × share × 0.5); large born = round(L × share / 6); eaten = the lesser of ceil(R/2) and P − S; fed =
   the lesser of R and 2 × eaten; R becomes fed + floor(fed/2), removals last. The sign: "feeds N", N = floor((K − 3L)/5).
9. **Plants.** $3M adds 20 to a zone's plants (guess).
10. **Draw**, resort guests a month, times the rating's comfort (guess): tours, sight × (3 a raptor + 1 a large + 0.5
    a prey), 20 a tyrannosaur; roam, 0.5 a prey, 2 a large, 3 riders a tame one; locked, 3 a pen; a kitchen, 5.
11. **The airstrip** is a zone, $10M and $2M a month (guess). A resort's 40 beds fill by its steps from the strip: all
    at 0 or 1, then 75%, 50%, 30%, 15%, 10% (guess). Guests sleep within one zone of what drew them.
12. **Pay** a guest a month: $0.15M for the bed, plus $0.25M on tours, $0.1M on roam or a ride, $0.05M at pens
    (guess); over a rating of 7, less (rule 21).
13. **Day trippers** come from the town to pens (40 a pen), roam herds (12 a plant-eater) and stables (12 a tame one),
    halved each step out, $0.03M each, with no beds (guess).
14. **Hunts.** 12 hunters a month come to the island, 6 a lodge. Each takes a raptor over a keep mark for $2M, or a
    prey over half the plants for $0.5M (guess).
15. **The market.** "+" takes from the hatchery, then your roam herd ($0.1M a truck), then buys an egg, dearer 3% an
    egg and 2% a month (guess). Raptors over a keep mark that no hunter takes sell at half, 5% less a sale that month.
16. **Breakouts.** Each raptor on open ground has a 2% chance a month of a $2M bill, halved in the control room's zone
    and the eight around it (guess).
17. **Buildings** (guess). Resort $12M. Lodge $6M, 6 beds, hunt only. Armoury $4M beside a lodge or station. Station
    $3M, and $0.2M a month plus $0.1M a step from the town: the guards live in town. Kitchen $3M. Control room $4M,
    one only, with the hatchery: a raptor a month into two pens, up to 12. Moat $4M. Guest shelter $2M. Escape boat
    $3M, coast zones only. Stable $8M and $0.5M a month, roam only.
18. **The council's ask** (Tuvalu's lease). Guests staying a month count, hunters included: 40, 150 and 300 by the
    lease's months 6, 12 and 20. Each month past a date costs $3M until met (guess). Nothing is required of a zone.
19. **The Ice Age.** A letter at month 14, or once the second ask is met (month 10 at the earliest). Its senders buy
    hills zones for you, each touching the last; it needs the control room. The cut is the click on the Nth, N = 1 +
    one if every guest zone is rated 3 or more + one if every pack is held at its sign; with no click, six months on.
20. **The quest.** At month 8 the VIP party comes if you run a safari, the hunter if not: $5M, $12M, $40M (guess).
21. **The security rating**, a zone, 0 to 10: the setting's base (locked 4, tours 4, roam 3, hunt 2), +2 a station
    (two count; a lodge is one), +2 a moat, +1 a guest shelter, +1 an escape boat, +1 watched (the control room in or
    beside the zone, or an armoury in it), −1 for each 5 raptors loose in it, −2 for a loose tyrannosaur with no moat.
    Under 3 a zone draws 25%, 50% or 75% of its guests (at 0, 1, 2) and a breakout bills twice. Over 7 guests pay 85%,
    70% or 55% (at 8, 9, 10). From 3 to 7, in full (guess, the whole rule).
22. **The stable**, on roam, tames one large plant-eater of the zone a month, up to 6. A tame one is an exhibit animal
    and gives rides: 3 resort guests and 12 day trippers a month (guess).
23. **The move.** The lease letter comes in the zoo's round 3. The player moves when they choose, and must at the
    clock's end (owner). The zoo nets $4M a month while they wait (guess). The council's dates run from the lease.
24. **The night.** The cut puts the player at the control room's door, in first person, on the whole island: every
    bought zone at its day setting, the wild between. The airstrip is wrecked; its plane shows three empty sockets.
    Five built zones hold a part each: the zone of most attention of each setting used, then the rest by attention.
    Any three parts fill the sockets (05's K of M), and the plane flies.
25. **Attention.** Every act's seconds are booked to the zones it touched and to its animal, if any: buying, setting,
    stocking, building, naming, turning or moving a pen, reading a sign, a quest step (guess, per act). Time lost
    learning a thing is booked where it was lost.
26. **Exhibit animals** are those placed one at a time: the zoo's pens (named wherever they go), large animals, the
    tyrannosaur, tame ones; the herds' young and stock are wild. At night the three of most attention lead, out in
    their own zone; a plant-eater that leads has a posse, a wild pair. Of the rest, a plant-eater's pen rated 6 or
    more holds, one beside loose raptors is a den, and any other is empty. Wire never holds a hunter.
27. **On foot, with few rounds.** Nothing drives at night: the herds stand on the tracks. The first hit on a pack kills
    its raptor, and the rest of that pack goes and keeps its distance in view. Racks stand only in stations, lodges
    and the control room: 0.6 rounds a raptor on the night, 8 at least, 12 a rack at most (guess). Wild pairs: up to
    three in each part zone, one at the strip, the rest along the ways, three a km at most; more sleep (05's band).
28. **The town.** The player may walk west to the town instead, with no part needed. Six in ten of the night's pairs
    follow (guess); racks stand only at our own stations on the way. The strip stays shut two months after (guess).

## Land

The grid is 8 by 4 zones with the town at column 0, row 1. People thin out eastward: a zone two steps from town holds
16 households and costs $18M on grass; one beside the landing holds 0 or 2 and costs $1M to $6M. Buying out is the
price of land near people, and it opens roam and hunt next door (rule 6). Grass feeds and shows raptors best; forest
hides prey, so a hunt lasts; wetland feeds most and shows little; hills are the Ice Age's; beach takes escape boats.

The map is the game because the two poles pull opposite ways. The airstrip makes beds pay near the landing, where land
is cheap. The town makes pens, roam herds and stables pay near people, where land is dear. Guards live in the town, so
the cheap land is the dear land to keep safe. Every setting is the best use of some zone on all 20 maps (sim): tours
wins 122 zones at a median 6 steps from town, hunt 40 at 6, roam with its stable 273 at 3, locked 165 at 2 (sim). At
night the same map is the way home: east to the strip through what you built, or west through what you did not.

## A zone

- **Locked down** holds up to 10 pens, one kind each, $1M a pen: the owner's "small zoo that's themed to go with the
  area". The zoo's pens come off the boat into it. Pens draw resort guests and, near town, day trippers.
- **Tours** is the safari: a track the guests never leave. Raptors draw three times a large animal.
- **Roam** lets guests walk among plant-eaters; its spare prey fill other zones' "+" by truck. Its stable tames the
  large ones for rides (owner: "Tame and ride does have a building, a dinosaur stable!").
- **Hunt** needs a lodge. Hunters take the raptors over the keep mark and the prey over half the plants.
- **The switch per animal kind** (the owner's "toggle individual dinos on/off") moves a kind between pens and the open
  zone. The resort fills by its distance from the strip. The rating badge sits on every guest zone from A9 on.

## The herd

Five numbers: plants, cover, prey, large, raptors. By hand, on one grass zone (plants 40, cover 2) with prey 21 and
raptors 8: share = 1 − 21/40 = 0.475; prey born = round(21 × 0.475 × 0.5) = 5; eaten = the lesser of 4 and 19 = 4;
fed = 8; raptors = 8 + 4 = 12. A keep mark at 8 sends 4 to the hunters or the market. Prey = 22.

**The sign** sits over each range: plants, prey and raptors with arrows, and "feeds 8". The prey arrow is red when
raptors eat as many as are born. **Seeding prey first** works: the zoo's six out in month 3 hold at 8 for good (sim).
**The crash:** raptors first peak at 19, then fall to 6 by month 6; a pack left alone peaks at 36, then falls to 6
(sim). **The hold:** a keep mark at the sign's number holds a pack; a crashed pack read from month 8 is back to 8 by
month 24 (sim). Large animals eat three prey's share of plants, and the sign's number drops when you add them.

## Money, the quest, and where the first half's later parts land

**One party, one number, three dates** (rule 18). Every guest counts; nothing is required of a zone (owner: "you
aren't required to follow security regulations!"). A player behind pays $3M a month and can add beds near a safari
(the fastest), join a zone to the safari, plant it, or set a hunt. The island starts with the zoo's cash, the round-4
grant (research: median $54.7M) and $4M a month waited (guess). Waiting costs time: the first ask was met on time in
every game that moved at once and in 80% to 95% of games that waited (sim).

**The quest.** A player with no tours zone at month 8 meets the hunter: "man, I sure would pay a lot of money to mount
one of these big ol' T-Rex heads on my lodge." (owner) He asks for a raptor, a large animal, then a tyrannosaur. A
safari player meets the VIP party: ten raptors on one safari, six large, then a tyrannosaur on tours beside an
armoury. Either way the tyrannosaur is on the island, and each step books a minute of attention to it (guess).

**The Act** lives at the zoo (06), and the island has none; the rating is its heir. **The Ice Age** comes as a
letter, and its senders pay, so a poor park still gets there (rule 19). A park rated 3 or more everywhere with every
pack held gets three clicks; a careless one gets one. Nothing says so. **The morning after:** the island less the
guests the night ate and the men it took; the council's third ask stands and the mammoths land. **Going on:** land
toward the town costs more each step, and the town's grid is the cheevo.

## Security on the island

His words: "Once you're on the island, you aren't required to follow security regulations! You are, however,
encouraged to do so; your advisor will tell you that people want their dinosaur experiences to be safe and provide a
0-10 Security Rating for each zone; he'll say that people will be most comfortable between 3 and 7 (this is accurate
and has gameplay consequences)."

**The number** is rule 21's sum, and its card shows each term. Every 5 raptors loose take a point, so a growing safari
slides under 3 unless the player builds; A9 is said at that slide. Shelters and escape boats come in earlier, on the
storm line (A8): a squat lit building with a storm door, and a jetty with a launch on a coast zone.

**Why 3 to 7 is truly best.** Under 3 guests stay away and a breakout bills twice. Over 7 the walls and guns are in
every view and guests pay less. Between, guests come and pay in full. The sim tried every guest zone at the cut with
every set of its security buildings: the best monthly net fell at 3 to 7 in all 499 zones, beating the best under 3 by
$4.1M a month (65 zones) and the best over 7 by $2.7M. The players spent 91% of guest zone-months at 3 to 7 (sim). A
station's upkeep rises $0.1M a step from the town, so far safaris cost the most to keep in band.

**The night in it.** A zone's guests eaten at night are its staying × (1 − rating/10), halved by a guest shelter and
again by an escape boat; a plant-eater's pen rated 6 or more holds. Guests alive after the night: 20% in zones under 3,
57% at 3 to 7, 97% over 7; 45% to 77% by player (sim). That is the owner's "If you have high security you can let your
guests survive mostly": over 7 pays less by day and saves guests by night. Only the day reason is ever given. The
rating also sets N (rule 19), so a park kept in band gets one more click of day.

## The night on the island

His words: "Night plays out all over the island. You are allowed to run for the town; generally you will want to head
to the airstrip. It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces
you to go to your secondary zones and complete objectives there)."

**The door and the strip.** The Nth click cuts to the control room's door: 05's rifle with 6 rounds by the map, the
island as built, the five part zones inked in blue. The plane on the dark strip has three empty sockets drawn on its
side (05's sockets). Three parts open its door; the last sounds the siren (05 rule 11), and the plane flies.

**The parts** follow the zone: fuel at a safari's garage or a lodge, power at a locked zone's generator or a resort, a
part at a stable's workshop, lamp batteries on a roam zone's paths. Each is 05's job: hold E for 3 s, and its horn
calls the packs in earshot. Five zones for three parts let the player skip the two they least want.

**Why those zones** (rule 24). A player who used every setting is sent to the best-tended zone of each kind; one who
tended a single safari goes back to it. 63% to 78% of each player's repairs fall in their three zones of most
attention, and the top zone is the one they tended most: a safari for four players, the pens for the neglectful
player, who left the herds alone (sim).

**On foot.** The tour trucks stand where the herds stopped them, plant-eaters across the tracks (7a item 8). At a
night cell of 24 m a zone is 336 by 360 m (research). A first-timer's night runs 18.7 to 21.4 minutes by player
(median), 96% of games in 15 to 25; the skilled 18.2 to 20.3; the ways 1.7 km [1.2 to 2.5] (sim, research's pace).

**The town.** West, across land nobody built on, where the wild are, with no part needed. It is 2.7 km in the median
game: 23.1 minutes for a first-timer against the tour's 20.9 (sim). Under rule 27 it costs a first-timer 1.6 men and 7
nights of 100 against the tour's 1.1 and 4; under 05's one hit, one raptor, 5.3 men and 54 against 2.6 and 18 (sim).
After a run the strip stays shut two months: $43M to $126M of beds lost by player (sim). A park that bought toward the
town has its own stations on the way; the run is the map read backwards. **The ending card** gives guests alive, men
lost and the animals met by the names the day gave them; after a run, what followed the player in. It explains nothing.

## The animals at night

None of the lore is on any screen; these rules are what it motivates. **Wild:** every raptor loose on open ground,
and every raptor in a pen, since wire never holds a hunter, in pairs. The zoo's own raptors stay exhibit animals;
their young are wild. Out at night: 27 to 62 by player (median), 16 at fewest in 100 games; 11 to 14 pairs met (sim).

**Who leads.** The three animals of most attention. The tyrannosaur leads in 16 follower and 14 optimiser games of 20,
the zoo's raptors in every careful game, and in 16 first-timer games the pen plant-eater the first-timer turned for
the view in month 1 (sim): "if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot."
A plant-eater alone is no threat, so it gets a posse (owner). A leader patrols its own zone, near its part if it has
one. Seed 1's first-timer meets Juniper the stegosaurus and her posse, the tyrannosaur, and Fennel, a zoo raptor (sim).

**Three states for a pen** follow the day's map (rule 26). On seed 1 the locked zone's five plant-eater pens sit
beside the safari, so all five are dens (sim). The player's character speaks once, the first time they see a den:
"Something got in there." (4 words.) Nothing else is said.

**What a clever thing shows before it costs** (7a item 5). A leader stands at its own pen, in view, before it moves on
the player; a posse is seen with its leader before it charges. A den shows a gate broken from outside, bones and a
raptor resting. An empty pen shows a wall dug through from inside; so does the stable, its tame ones out (owner: "just
because they are herbivores does not mean that they are not in on it"). A pack that lost one to a hit watches from
farther off. Plant-eaters across a track are seen from far down it. A pack feeding on guests is loud and can be passed.

## What each built thing is at night

| built by day | at night |
|---|---|
| control room | the door: 6 rounds and the map; a station with a rack |
| hatchery pens | empty; their raptors out, wild |
| locked zone | pens and lit paths; each pen held, a den or empty; power at the generator |
| tours zone | open ground and its pairs; trucks stopped on the track; fuel at the garage |
| roam zone, stable | lit walkers' paths; plant-eaters holding ground (05 rule 9); empty stalls; a part at the workshop |
| hunt zone, lodge | animals that have been shot at; the lodge is a station with a rack and fuel |
| station, armoury | lit, nothing attacks inside, a rack; the armoury's heavy gun and a shell (05 rule 10) |
| moat | 2 points of rating, so its pens hold more often; slow to cross |
| guest shelter | lit, guests inside; near it, every pack in earshot comes |
| escape boat | gone, with half the zone's guests who would have died |
| resort, kitchen | guests; power at a resort |
| airstrip | the end: the plane with three empty sockets |
| Ice Age zone, unbought land | fences and no mammoths; the wild, unlit |
| the town; the threat meter | the other way home; reads as it always did |

## 05's twelve rules and 06 section 7a's rules of thumb on the island

05: 1 The rifle at the door: stands. 2 One hit, one raptor: changed by rule 27. 3 A man for a raptor: stands, with the
owner's scene. 4 The truce: changed by 7a item 7 below. 5 Noise: stands. 6 Jobs: stands; each part is one. 7 K of M:
stands, 3 of 5. 8 The big one: the leader of most attention. 9 Large animals hold ground: stands, and hold the tracks.
10 Stations: stand, racks at 0.6 rounds a raptor. 11 The siren: at the plane. 12 The band: by zone (rule 27). 7a,
where I better it:

1. **Two kinds of enemy:** bettered: the zoo's animals keep their names wherever they go; their young are wild.
   Reason: the animals the player knew longest stay individuals, and the wild stay interchangeable.
2. **Attention is importance:** bettered: one count of seconds, booked to zones and to animals, picks the part zones
   and the leaders, the top zone of each setting first. Reason: one count serves both his goals, "go into the areas
   that you built" and the painted dinosaur, and a tour of one setting repeats one zone.
3. **Three states:** bettered: the state follows the day's map (rule 26). Reason: the night can be read from the day.
4. **They do not want a fight:** bettered: the first hit kills, and the rest of the pack goes. Reason: with few rounds
   a turn alone killed nothing, and 05's kill lost 84 first nights of 100; this lost 4 (sim). The one left alive is
   the rest of the pack: "maybe I should leave one alive".
5. **Seen, or it did not happen:** stands, with the tells above. 6. **Staff are the target:** stands, with guests
   eaten set by the rating, shelters and boats.
7. **People together draw all of them:** bettered: sight rouses the pack that sees, and every pack in earshot comes
   when the player stands with a man or near a full shelter. Reason: those are the only people together at night.
8. **Plant-eaters are in on it:** bettered: they hold the tracks, so nothing drives, and a plant-eater leader has a
   posse. Reason: it answers 06's distance question (section 7 item 6) without a vehicle.
9. **Nothing is explained:** stands. The den line is the night's only new words.

## The floor, and how it is taught

Every park that clicks an Ice Age zone has a control room, and every hatchery has run most of a year: 10 to 12 raptors
in its pens at the cut, all out at night. The fewest raptors out in 100 games is 16. A thin park gets the same island
with fewer pairs; the night adds none. Only the bell could cut a park with no control room: 0 of 100 (sim).

The assistant says one line per new thing, the month it first matters. No word of the game's own is on screen before
his line explains it. Coined words and their lines: **zone** (A1, shown as the grid), **locked down** (A2), **resort**
(A3), **tours** (A4), **the sign** and **feeds** (A5), **control room** and **hatchery** (A6), **switch** (A7),
**shelter** and **escape boat** (A8), **rating** (A9), **roam** (A10), **keep mark** and **red arrow** (A11), **VIP
party** (A12), **hunt** and **lodge** (A13), **the council's number** (A14), **stable** (A15), **Ice Age** (A16). At
night the screen shows the map, keycaps and the plane's sockets; the only words are the den line and the ending card.

## Storyboard: allocate, stock, change and secure a zone

| frame | what the stranger sees and does | tokens |
|---|---|---|
| 1 | The grid. Wild zones are grey with a price tag. Pointer over a grass zone. Tag: "$2M" | 1 |
| 2 | Click. A card: "Grass", "$2M", "Buy". Click Buy. | 3 |
| 3 | Four icons ring the zone: "Locked", "Tours", "Roam", "Hunt". Click Tours. | 4 |
| 4 | Sand-coloured with a track. The sign: a leaf "40", a gallimimus "0 +", a raptor "0 +", "feeds 8". | 7 |
| 5 | Click "+" by the gallimimus. Each click shows "$0.3M" and the count rises. Twenty clicks. | 1 |
| 6 | A month passes; the prey arrow turns green. The pens' raptor card shows "off" and a truck. Drag the truck to the safari; its card there shows "on". | 2 |
| 7 | Click the tours icon. The ring returns with "$1M" over each of the other three. Click Hunt. | 3 |
| 8 | The card says "Lodge $6M". Click it. The zone turns forest-green. | 2 |
| 9 | After A9 the safari's badge reads "2". Click: "Station +2 $3M", "Shelter +1 $2M", "Moat +2 $4M", "Raptors 15 −3". Click Station; the badge reads "4". | 14 |

Tokens on screen in total: 37. The sim cannot test a stranger; build step 2 can.

## Kept, reworked, deleted

- Kept: the zoo, rounds 1 to 3; the threat meter, never warning; 05's night rules and targets, changed as above.
- Reworked: the Act leaves the island, and the rating takes its place as advice. The night goes from one park to the
  whole island, ending at the plane. The tyrannosaur moves to the quest's last step.
- Deleted: 04's rounds 4 to 6 (licence, headline, IPO), their askers, the bridge, the IPO's parcel. From my first
  draft: the lease's conditions, the staff shelter, the helipad and the two-zone night.
- New art: the zone grid with prices; the sign; four setting icons; the rating badge and card; the hatchery; the
  airstrip; resort; lodge; stable with stalls and a workshop; guest shelter; escape boat and jetty; moat; the Ice Age
  zone. At night: each setting in the dark, stopped trucks, the plane and its sockets, a den, an empty pen, a held pen.

## 06's decisions marked mine, one by one

1. The zoo is 04's first three rounds: stands. 2. The threat meter stays all game: stands. 3. Two towers sharing one
animal lose nothing: stands. 4. Staying at the zoo earns the island's starting money: stands, at a cost, since the
council's dates run from the lease. 5. The number is resort beds filled a month: stands, as guests staying a month,
hunters included. 6. The attack is at the Ice Age click: stands, as the Nth click. 7. The repairs are 05's jobs in built
zones, picked by time: stands, the top zone of each setting first. 8. The night adds nothing: stands. 9. A hit that
does not kill turns the animal and its pack: **overturned in part**: the first hit kills and the rest of the pack
turns, because with few rounds a turn alone killed nothing (sim). 10. The truce is drawn by people standing together:
stands, as a man or a full shelter. 11. The radio and the operation are not built now: stands. 12. Rivals are text:
stands. 06's guesses I changed: the island is 8 by 4, because a first-timer owns 5 to 10 zones at the cut (sim) and
32 leave room to go on; a zone is 14 by 15 cells, so the night crosses the island in 15 to 25 minutes on foot.

## My own decisions, for the owner

1. Two poles: the town for day trippers, the airstrip for beds. 2. The airstrip is a zone the player places, and the
night's end. 3. Roam and hunt are barred beside unbought people. 4. One plant-eater feeds two raptors a month. 5. The
control room comes with a hatchery, the floor. 6. The rating is a plain sum shown on its card. 7. Guards live in the
town. 8. The stable sits on roam and tames the large plant-eaters. 9. The council's dates run from the lease. 10. The
Ice Age's senders buy the hills. 11. Nothing drives at night. 12. Wire never holds a hunter. 13. Racks only in
stations, 0.6 rounds a raptor. 14. Six in ten pairs follow a run for the town, and the strip shuts two months. 15. The
council fines $3M a month and never ends the game; 12 hunters a month island-wide.

## Build order

Each step ends in a check that can fail and a game playable from the first screen to the last.

1. **The herd as a pure function** (rule 8). Check: the sim's herd cases; a pack left alone falls under a third.
2. **The island map behind a flag**: grid, prices, settings, signs, "+", the switch, the rating badge. Check: a
   stranger allocates, stocks, changes and secures a zone with no instructions, or the step fails.
3. **Money**: the move's month, strip, resorts, guests, asks, comfort, upkeep. Check: the bootstrap and 3 to 7 rows.
4. **The count of attention** per zone and exhibit animal, from the run's steps (the day keeps every click today and
   no zone yet, research). Check: 60% of part zones among each scripted player's three of most attention.
5. **The night across zones**: the site's size out of the constants, a search that does not scan every cell, zones
   joined at their edges (research), the plane and parts, 05's rules as they stand. **Here the island replaces rounds
   4 to 6**, cut at the bell. Check: the 8 by 4 island's night builds, and a scripted first-timer's lasts 15 to 25 min.
6. **The animals at night**: states, leaders, posses, dens, rule 27. Check: 05's targets on the scripted islands.
7. **The Ice Age letter and the click cut.** Check: cut by click in 95 of 100 scripted games.
8. **Hunts, roam, the stable, the market, kitchens, day trippers, the quest.** Check: each setting best on 20 maps.
9. **The town run, the morning after, going on.** Check: all 100 scripted games run to month 40 with no error.

## The sim

`node sim.mjs` in this folder, 0.4 s (measured). Follower, optimiser, careful (waits two months, secures from spare
income), neglectful (never tends a herd) and first-timer (follows late, loses time on each new thing). The night runs
`../../research/night/island.mjs` on each game's map and `proxy.mjs` on the first-timer's tour as one walk. The fight
rows set 05's kill, 06's turn and rule 27 ("mine") at 05's racks (1.6 rounds a raptor) and at few (0.6). As printed:

```
Five players, 20 seeds each. Where one value has five parts: follower / optimiser / careful / neglectful / first-timer (medians).
thing     what                                                                    target                           value
herd      prey first, sign read: raptors, months 6-24                             never under 6; ends at 8         8-8, ends 8                                                                    met
herd      raptors first: raptors at month 6                                       under half the peak              peak 19, then 6                                                                met
herd      pack left alone: peak, then month 12                                    over twice 8; then a third       36, then 6                                                                     met
herd      crashed, then the sign read from month 8: raptors at 24                 back to 8                        8                                                                              met
economy   first three zones bought 5 or more from town                            90% or more                      100%                                                                           met
economy   far land bootstraps: in pocket by month 3, never broke to 8             90% or more                      86%                                                                            MISSED
economy   maps where each setting is the best use of some zone                    20 of 20                         20 of 20                                                                       met
economy   zones each wins (tours/hunt/roam/locked), median steps                  each over 0                      122 at 6 / 40 at 6 / 273 at 3 / 165 at 2                                       met
economy   games using each setting at the cut (tours/hunt/roam/locked)            each in half or more             100% / 29% / 34% / 100%                                                        MISSED
economy   safaris' share of takings to the cut, beds included                     median under 60%                 71 [36-91]%                                                                    MISSED
economy   games where safaris are the largest source                              75% or more                      94%                                                                            met
economy   takings by source, median share (%)                                                                      tours 71, locked 10, stable 0, quest 10, hunt 0, sale 3, day 0, roam 0
economy   games that bought people out by the cut; households                     half or more                     100%; 18                                                                       met
security  guest zone-months with guests, rated under 3 / 3-7 / over 7             most in 3-7                      6% / 91% / 3%                                                                  met
security  guest zones at the cut whose best rating is 3-7 (all sets of security)  90% or more                      100% of 499; under 3: 0, over 7: 0                                             met
security  a zone's best 3-7 against its best under 3 / over 7, $M a month         both above 0                     +4.1 (65 zones) / +2.7 (499)                                                   met
security  guests alive after the night, zones under 3 / 3-7 / over 7              over 7: 80% or more              20% / 57% / 97%                                                                met
security  guests alive after the night, by player                                                                  52 / 45 / 77 / 55 / 72
move      months stayed at the zoo; cash at landing, $M                                                            0 / 1 / 2 / 0 / 2; 49 / 61 / 63 / 49 / 57
move      first ask (40 by lease month 6) met on time, % of 20                    waiting costs                    100% / 80% / 80% / 100% / 95%
cut       raptors: wild on open ground / in pens / out at night                   20 or more out                   24 / 50 / 18 / 15 / 16 | 12 / 11 / 12 / 12 / 12 | 36 / 62 / 30 / 27 / 28       met
cut       raptors out at night, fewest in 20 games                                12 or more                       16 / 34 / 26 / 21 / 18                                                         met
cut       follower: who leads (of 20); a plant-eater with a posse                                                  tyrannosaur 16, zoo raptors 4; 0
cut       optimiser: who leads (of 20); a plant-eater with a posse                                                 tyrannosaur 14, zoo raptors 6; 0
cut       careful: who leads (of 20); a plant-eater with a posse                                                   zoo raptors 20; 0
cut       neglectful: who leads (of 20); a plant-eater with a posse                                                zoo raptors 12, tyrannosaur 8; 0
cut       firstTimer: who leads (of 20); a plant-eater with a posse                                                pen plant-eater 16, zoo raptors 2, pen hunter 2; 16
cut       exhibits at night: held | empty | den | out on open ground                                               0 / 0 / 3 / 0 / 0 | 2 / 1 / 1 / 2 / 1 | 4 / 3 / 0 / 3 / 3 | 6 / 6 / 6 / 6 / 0
cut       month of the cut, all games; cut by the bell                            12-22; 5 of 100 or fewer         15 [11-15]; 0 of 100                                                           met
tour      follower: repairs by setting (K of M); top zone; in top 3                                                tours 37, locked 16, hunt 7 (3 of 5); tours 17, locked 3; 78%
tour      optimiser: repairs by setting (K of M); top zone; in top 3                                               tours 53, locked 7 (3 of 5); tours 20; 63%
tour      careful: repairs by setting (K of M); top zone; in top 3                                                 tours 37, locked 15, hunt 7, roam 1 (3 of 5); tours 20; 75%
tour      neglectful: repairs by setting (K of M); top zone; in top 3                                              tours 45, locked 12, roam 3 (3 of 4); locked 20; 68%
tour      firstTimer: repairs by setting (K of M); top zone; in top 3                                              tours 37, locked 16, hunt 6, roam 1 (3 of 5); tours 13, locked 7; 78%
tour      night minutes on foot, skilled                                          15-25                            20.3 / 19.9 / 18.2 / 20.0 / 19.9                                               met
tour      night minutes on foot, first-timer [spread of the median game]          15-25                            21.4 / 20.7 / 18.7 / 21.4 / 21.3                                               met
tour      first-timer nights in 15-25 minutes, all games; legs km                 80% or more                      96%; 1.7 [1.2-2.5]                                                             met
tour      pairs met on the tour (first-timer)                                     6-17                             14 / 14 / 12 / 12 / 11                                                         met
fight     kill, 1.6 a raptor: sk left, kills | ft left, kills, men, lost [p90]    sk <=4, 6 | ft -, 3+, 1-2, <=20  6.4, 11.2 | 2.1, 12.3, 2.6, 18 [87]                                            3 of 5
fight     turn, 1.6: sk left, kills | ft left, kills, men, lost [p90]             sk <=4, 6 | ft -, 3+, 1-2, <=20  9.2, 0 | 7.0, 0, 0.2, 0 [10]                                                   1 of 5
fight     mine, 1.6: sk left, kills | ft left, kills, men, lost [p90]             sk <=4, 6 | ft -, 3+, 1-2, <=20  9.2, 5.6 | 7.0, 7.8, 0.2, 0 [10]                                               3 of 5
fight     kill, 0.6: sk left, kills | ft left, kills, men, lost [p90]             sk <=4, 6 | ft -, 3+, 1-2, <=20  2.7, 11.2 | 0, 7.4, 8.4, 84 [92]                                               3 of 5
fight     turn, 0.6: sk left, kills | ft left, kills, men, lost [p90]             sk <=4, 6 | ft -, 3+, 1-2, <=20  7.4, 0 | 0, 0, 1.1, 4 [10]                                                     2 of 5
fight     mine, 0.6: sk left, kills | ft left, kills, men, lost [p90]             sk <=4, 6 | ft -, 3+, 1-2, <=20  7.4, 5.6 | 0, 7.4, 1.1, 4 [10]                                                 4 of 5
night     proxy.mjs on the first-timer's tour: targets met of 9                                                    5 / 5 / 5 / 5 / 5
night     proxy.mjs: first-timer men (mean) / nights lost of 100                  1-2 / 20 or fewer                0.5 / 0.5 / 0.4 / 0.4 / 0.4 | 1 / 1 / 1 / 1 / 1
town      run: km, first-timer minutes against the tour's                         longer                           2.7 km, 23.1 min against 20.9
town      run, kill: ft men, lost [p90], rounds left | the tour's men, lost       costs more than the tour         5.3, 54 [75], 0 | 2.6, 18                                                      met
town      run, mine: ft men, lost [p90], rounds left | the tour's men, lost       costs more than the tour         1.6, 7 [39], 0 | 1.1, 4                                                        met
town      the morning after: the strip shut 2 months, $M of beds lost                                              90 / 126 / 90 / 57 / 43
time      first-timer: island minutes, landing to the cut                         30-50                            33 [29-38]                                                                     met
time      first-timer: whole day game (zoo 24 + move 7 + island)                  90 or fewer                      64 [60-69]                                                                     met
time      first-timer: longest run of months with nothing to do                   3 or fewer                       1 [0-5]                                                                        met
time      first-timer: share of island minutes lost                               a third or less                  28 [22-36]%                                                                    met

26 met, 3 missed.
```

## What cannot be shown

- **Far land bootstraps in 86%, under the 90% target.** The 14 misses are on seeds 2, 4, 7 and 10, where the land by
  the landing is poor or peopled and a scripted player spends to its last dollar and dips under zero for a month. The
  strip at $7M gives 88%, and no waiting at the zoo gives 90% (sim). I left the prices and say so.
- **Hunt and roam are used in under half the games** (29%, 34%), and safaris take 71% of takings. Near the landing
  every zone touches people, and rule 6 bars both until someone sells. Roam is the best use of 273 zones at a median 3
  steps from town, land the cut comes before. The stable stands in 5 of 100 games by the cut for the same reason.
- **The skilled player keeps 7.4 rounds under rule 27**: rounds bind the first-timer (0 left) and not the skilled.
- **05's first-timer cost of 1 to 2 men** shows in the island fight (1.1) and not in the proxy (0.4 to 0.5), which
  reads one walk with its stations and knows nothing of the island.
- **No island night has been played.** The tour's minutes and fights are the research's fits to 05's measured nights.

## What the sim made me change

1. From the first draft: pay and prices up; one prey feeds two raptors; births round; the keep mark read down while
   red; 12 hunters a month; the hatchery; the senders buy the hills; no letter before month 10; the sign counts large.
2. Roam with a stable won every zone when a tame one gave 4 rides at $0.3M; it gives 3 at $0.1M, and tours win 122.
3. Safaris started under 3 and players went broke securing them; a safari's base is 4, and the red arrow comes first.
4. The careful player went broke securing every zone; it secures from spare income and keeps $4M back from eggs.
5. The night ran 8 to 12 minutes by truck and 28 on foot across zones of 360 by 480 m; nothing drives now, and a zone
   is 14 by 15 cells: 96% of first-timer nights land in 15 to 25 minutes.
6. The tour met 4 to 9 pairs; every raptor out now stands along it, and it meets 11 to 14.
7. A pen rated 6 held the hatchery's raptors; wire now holds only plant-eaters.
8. Kill with few rounds lost 84 nights of 100 and turn killed nothing; rule 27 loses 4.
9. Half the pairs following made the town cheaper than the tour; six in ten follow now.

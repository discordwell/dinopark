# The island, seat B: the tail

Round 5, seat B, 2026-12-19. Worked backwards from the night (`research/night/need.md`). The simulation is
`sim.mjs` beside this file (`node sim.mjs`, under a second). Numbers carry a label: [measured: by what],
[research: file], or [guess]. "Mine" marks a choice the owner may overturn.

## 1. The idea in one sentence

Raptors may run loose only within reach of the control room, which stands at the airstrip on a tail of six zones
drawn by hand to the exact size of today's night site, and since raptors earn the island's best money there by
safari, hunt and the hunter's quest, every player fills the night's ground with packs for the day's reasons.

## 2. The island's first hour, for a first-timer

The sim's first-timer (seed 1, the follower's zoo) reaches the cut at minute 53 of the island, month 17
[measured: sim.mjs trace; the seconds an act are guesses in `RULES.sec`]. Its first hour is the whole island.
Every line is the assistant's in the chat, one at a time, and the player can ignore it. Lines marked his are
the owner's words as written, his spelling kept.

**On screen at arrival (minute 0).** The island from above in bright day, the sea round it. At the right end a
landing strip with a plane, a small white control room, and the zoo's animals in their pens beside it. To the
left, wild land in squares of four colours (grass, forest, marsh, rock), and far left a town of roofs. The top bar
is the zoo's: money ($49M for the follower's zoo [measured: sim.mjs, cash at landing]), the month, and the
threat meter. The chat says, his, as "he introduces the main mechanic":

> A0 (41 words, his) See... now that you have a remote space, you can expand to the dinosaur megazoo of your
> dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And
> that means... resorts.

1. **The first thing with the hands: a square of land (minute 0).** The pointer over any square lights it and
   shows its ground and price ("Grass $6M"). The first time:
   > A1 (17) Land out here is super cheap. Every square is a zone. Click one to set it up.
2. **A zone's four settings (minute 1).** The click opens a card with four pictures: Locked down, Vehicle tours,
   Free to roam, Free to hunt (his words), each with its price. The first-timer picks Vehicle tours beside the
   strip. A track and a lodge draw onto the square. The card becomes the zone's sign, with a row of animals to add.
   > A2 (15) Rich guests pay a lot to watch raptors hunt. Put the gallimimus in first, though.
3. **Prey, then raptors (minutes 6 to 11, month 1).** Thirty gallimimus walk on. The month runs (the zoo's run
   control). Raptors go in: the zoo's own come free from their pens, then eggs. The sign shows two counts with
   their pictures and "feeds 10".
   > A3 (13) Raptors breed fast. This zone feeds 10. Past that, they eat it bare.
4. **The ask (month 2).** The investors (04's third party) ask for one number by a date.
   > A4 (15) The investors want 240 beds filled a month by month 10. Every lodge has beds.
   The top bar gains "Beds 95 / 240 by month 10".
5. **A second zone, to hunt (minute 12, month 2).** Free to hunt, on the forest square at the tail's west end.
   > A6 (15) Hunters pay $3M a raptor over Keep, from this zone and the ones touching it.
   An animal clicked on a hunting zone shows its name field and a Spare button.
   > A7 (11) Click Spare on any animal and the hunters leave it alone.
6. **Free to roam (minute 16, month 3)**, with triceratops from the zoo and eggs. If the first-timer opens the
   animal row on a square off the tail:
   > A9 (13) The lease keeps raptors near the control room. Out here it's plant-eaters only.
7. **The keep (minute 21, month 4).** The tour zone's raptors pass what it feeds; the count turns red and the sign
   gains "Keep 10" with a minus and a plus.
   > A5 (17) Too many raptors for these plants. Set Keep to 10 and the extras go to the restaurant.
   > A8 (9) Plant ferns once and the zone feeds more raptors. (when Keep is first set)
8. **A second zone of the same kind (month 5).**
   > A10 (11) Guests have seen that already, so a second one draws half.
9. **The hunter (minute 31, month 6)** comes as a safari guest; with no safari he comes at month 3. He speaks, his:
   > H (21, his) man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge.
   > A11 (13) He'll start with raptors. Two from a hunting zone and he pays $10M.
   Later: A12 (8) "Now he wants a big plant-eater. That's $20M." and A13 (17) "Now the T-Rex. Buy one for $20M,
   put it in a hunting zone, and he pays $60M."
10. **The small zoo (minute 33, month 7).** A button on the lodge.
    > A14 (15) A small zoo by a lodge, themed like its herd, fills a quarter more beds.
11. **The investors' date (minute 40, month 10).** Met: A15 (6) "240 beds! The investors are thrilled." Missed (the
    first-timer on seed 1): A16 (10) "We missed 240. The investors gave us four more months."
12. **The Ice Age (minute 50, month 15).** The month after the ask is met, or when the four months run out:
    > A17 (15) Great news: mammoths! They need four zones of cold high ground away from the airstrip.
13. **The cut (minute 53, month 17).** The player clicks a square for the mammoths. The screen goes to the control
    room's door at night (05). No line comes before it.

Lines in the hour: 18 (A15 or A16, not both), 276 words, his two 62 of them. None names the night, the dark, a rifle or an attack.

## 3. Rules

1. **The island** [guess]. 8 by 6 zones of 10 by 10 cells. The town fills zone (0,2) at the west edge. The airstrip
   and the control room stand at (6,2), three quarters of the way across (his). The **tail** is the six zones in
   columns 5 to 7, rows 2 and 3: 30 by 20 cells, the night's `SITE` [research: need.md, day.md section 5]. The tail
   is drawn by hand and is the same on every island: (5,2) forest, (6,2) grass with the strip, (7,2) grass, (5,3)
   grass, (6,3) marsh, (7,3) rock. Columns 0 to 4 are rolled by seed.
2. **Price** [guess]. Opening a wild zone costs $6M plus $6M a house. Houses by distance from the town: 100 in the
   town, then 8, 4, 2, 1, and none from five zones out. A tail zone costs $6M; one beside the town $54M; the town
   $606M, more than most parks hold at the cut [measured: a trace of sim.mjs's players, median cash at the cut $88M
   to $565M]. Buying it is the cheevo.
3. **Ground** [guess]. Each terrain gives K, the gallimimus its plants feed; S, the prey its cover hides from
   raptors; and sight, the share of the herd a tour sees. Grass K 100, S 4, sight 1, track $4M. Forest K 80, S 15,
   sight 0.5, track $8M. Marsh K 150, S 4, sight 0.8, track $8M. Rock K 40, S 8, sight 0.8, track $6M. Ferns,
   $4M once a zone, add 40 to K.
4. **A setting** [guess]. Setting or changing one costs $1M. Tours, roam and hunt need a lodge ($10M, $1M a month);
   tours also a track ($0.5M a month). Locked down is the zoo's pens and fences, and no herd breeds there.
5. **The herd's month** [guess; shape from known.md "a playable step"]. A zone holds P prey, R raptors and L large
   plant-eaters. Each month, in whole animals:
   - Keff = K - 4L. born = round(0.5 x P x (1 - P / Keff)).
   - eaten = the smaller of R and (P - S); a raptor that eats lives. P = P + born - eaten.
   - young = half the fed raptors, rounded down, while R stays at 20 or fewer. R = fed + young.
   - Large plant-eaters, from 2, add floor((L + 2) / 6) a month while 4(L + 1) is at most K / 2.
   - Raptors over Keep leave: first to the hunters of a hunting zone that is this one or shares an edge with it
     (6 a month a hunting zone), the rest to the restaurant. A spared animal never leaves.
   The sign shows the prey count, the raptor count and "feeds N", N = Keff / 10 rounded down. Raptors held at N
   eat four fifths of what the prey can bear (0.5 x K / 4 = 12.5 a month on grass), so a pack at N is steady.
6. **Guests and money** [guess]. Beds filled a month, a guest to a bed:
   - Tours: sight x (5 a raptor, to 16; 0.5 a prey, to 40; 3 a large animal), $0.3M a guest.
   - Roam: sight x (0.5 a prey, to 40; 6 a large animal), $0.2M a guest.
   - Locked down: its pens' crowd [research: numbers.json] x 0.25 within two zones of the town, x 0.02 beyond,
     $0.15M a guest.
   - A hunter is a guest and pays $3M a raptor; off the tail, $8M a large plant-eater over 4. The restaurant pays
     $0.4M a raptor, $0.15M a prey.
   - A second zone of the same setting and animal draws half, a third a quarter [research: numbers.json
     stars.novelty, the zoo's own]. A small zoo beside a lodge ($16M) adds a quarter.
   - Eggs: prey $0.4M, raptor $2.5M, large $6M a head, up 3% a month (rivals, as text). The zoo's animals are free.
7. **The ask** [guess, tuned by the sim]. The investors ask for 240 beds filled a month by month 10. Missed, they
   give four more months, then the Ice Age letter comes anyway.
8. **The lease** [mine]. Meat-eaters (raptors, dilophosaurs, the tyrannosaur) live loose only within reach of
   the control room: the tail. Off it, their eggs are not sold. The zoo's raptors stay penned at the strip until the player stocks a tail zone.
9. **The hunter** [guess]. With no safari running he comes at month 3; with one, at month 6 as its guest. He asks,
   two months apart: two raptors from a hunting zone ($10M), one large plant-eater from a herd of 4 or more
   ($20M), a tyrannosaur the player buys for $20M and puts in a hunting zone ($60M).
10. **The Ice Age and the cut** [mine]. The letter comes the month after the ask is met (or the four months end).
    It asks for four zones off the tail. The animals wait for N zones: N = 1, plus 1 if every tail raptor zone has
    Keep at or under its feeds, plus 1 for an armoury in a tail lodge ($8M), plus 1 if the strip's raptor pens
    have moats ($4M). Opening the Nth Ice Age zone is the cut. Five months after the letter, the cut comes with
    the month's end. N is never shown.
11. **The night's ground** [mine; R149, the coordinator's, reversible]. The night is played on the tail, from the
    control room's door round the five other zones and back to the strip. The park's own raptors stand in pairs
    along the way (R149). A zone's large animals stand by the walk, one for three head, two at most. Each tail
    lodge is a station; an armoury lodge holds racks. Rounds are 05's rule 12.

The move before it [guess, 06 section 4 his]: the clock is 7 months, or 4 with lobbyists at $10M; the zoo keeps
earning, and its cash, raptors and large animals cross with the player.

## 4. Land

Rules 1 to 3. The town sits at the west edge and the player lands three quarters of the way east, as he said.
Land near the strip costs $6M, so the first zones cost $17M to $21M with their lodge and pay back in 2 to 4 months
[measured: sim.mjs, first zone repaid, medians by player]. Zones with houses come later (medians month 3 to 11), with
the island's money. Terrain decides the setting by its numbers alone: grass shows tours the most; forest hides
prey (S 15), so a raptor pack there feeds hunters; marsh feeds the largest herd of plant-eaters; rock is cheap and
poor, and it is where the mammoths' cold high ground goes. The sim's best setting per place [measured: sim.mjs,
each setting on each place, ranked by net a month in months 6 to 11 over its outlay]: tail grass, tours ($21.5M a month); tail forest, hunt ($11.0M);
marsh away from the strip, roam ($18.0M); beside the town, locked down ($16.5M, the zoo's crowd).

## 5. A zone

A zone must have a setting, and for tours, roam and hunt a lodge, which holds its beds and is its hospitality
(his). The four settings by day:

| Setting | Who comes | What they pay | What it does to the herd |
|---|---|---|---|
| Locked down | the zoo's crowd, near the town | $0.15M | pens, no breeding |
| Vehicle tours | safari guests on the track | $0.3M; raptors draw most | nothing; the keep sends extras to the restaurant |
| Free to roam | walkers among plant-eaters | $0.2M | no raptors allowed; large animals grow the herd |
| Free to hunt | hunters, 6 a month | $3M a raptor shot | takes raptors over Keep here and next door |

The toggle for single animals is Spare, on any animal's card in a hunting zone. A named animal is spared at once.
The small zoo is the zoo's themed tower beside a lodge, built from three pens sharing a mark with the zone's
herd (his tower rule, kept), and it fills a quarter more beds.

## 6. The herd

Rule 5's arithmetic, done by hand for one grass zone (K 100, S 4, feeds 10) [measured: sim.mjs, herd counts]:

| Month | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Prey first, Keep 10 from month 3 | 30/0 | 41/0 | 47/9 | 50/13 | 50/10 | 53/10 | 55/10 | 59/10 | 63/10 | 66/10 | 71/10 |
| Raptors first (6 on 6 prey) | 6/6 | 7/3 | 7/4 | 7/4 | 7/4 | 7/4 | 7/4 | 7/4 | 7/4 | 7/4 | 7/4 |
| Left alone | 30/0 | 41/0 | 47/9 | 50/13 | 50/19 | 44/20 | 36/20 | 18/20 | 9/10 | 8/6 | 8/6 |

Month 2 by hand, prey first: P 41, R 6 added. born = round(0.5 x 41 x 59/100) = 12. eaten = min(6, 41 - 4) = 6.
P = 41 + 12 - 6 = 47. Six fed, three young: R = 9. Prey seeded first breed into a store the raptors can live on.
Raptors put in first find six prey with four hidden, and half starve the first month. Left alone, the pack fills
its 20 and eats the prey under what they can replace; by month 10 half the pack has starved and the prey sit at
their cover. A player who reads the sign sets Keep to the feeds number when the raptor count turns red, and the
pack holds there while the prey grow. Ferns raise feeds; large plant-eaters lower it by 4 of K each.

## 7. Money and the objective

Income comes from tour guests, roamers, the locked-down crowd, hunters' trophies, the restaurant and the hunter's
quest. Costs are land, the setting, lodges and tracks, their upkeep and eggs. The one number is beds filled a
month, asked by the investors: 240 by month 10. A player behind can open cheap zones by the strip, raise feeds
with ferns, add a small zoo, take the hunter's money, or let the four extra months run. Safaris are 37 to 58% of
income for players who run them, and a park with none earns from hunts, roaming and the hunter instead [measured:
sim.mjs, income shares].

## 8. The hunter's quest

Rule 9. A player with no safari meets him at month 3, early, while his money matters. A player with a safari meets
the same man at month 6 as a safari guest, with the same line: the safari came first and the hunter follows. Each
step needs something the night wants: two raptors from a hunting zone on the tail, a herd of large plant-eaters,
then a tyrannosaur the player buys and keeps in a hunting zone. Those animals stand on the tail at the cut.

## 9. Where the first half's later parts land

- **The Dinosaur Parks Act** becomes the lease's one condition (rule 8). The licence's checklist goes; lodges are
  the stations the Act asked for.
- **The Ice Age and the cut** (rule 10). The Ice Age is four zones off the tail, the cut the Nth of them. N runs 1
  to 4 with security and is never shown; the cut comes 0 to 3 months after the letter, from month 7 to 18
  [measured: sim.mjs]. No player can count the zones to it. Good security makes it later (04 section 8).
- **The morning after** happens on the tail as built: broken pens, the lost named at their station, mending. Then
  the map comes back.
- **Carrying on**: the months go on, the investors ask again, the mammoths land on their four zones, and the town
  waits for the cheevo. The open park and the float's card go.

## 10. What each built thing is at night

The night is played across the tail's six zones, 720 by 480 m [research: need.md].

| Built by day | At night |
|---|---|
| A tail zone's ground | Grass and marsh are open ground; forest is trunks that block sight and slow the walk; rock is a ridge, read as open (05 terrain kinds) |
| Vehicle tours | The track is the band's way through the zone |
| Free to roam | Its large animals stand by the walk, one for three head, two a zone at most; stunned, never killed |
| Free to hunt | Its lodge is a station; with an armoury, the racks |
| A lodge | A station: light, the band's stop |
| A raptor pack | Pairs standing along the way (R149), its count at the cut |
| Prey and ferns | Nothing; prey place no animal |
| The zoo's pens at the strip | 05's pens beside the door; a moat holds them |
| The control room | The door and the rifle (05 as amended) |
| The airstrip | The way out |
| Zones off the tail, the Ice Age zones, the town | Nothing |
| A named animal | Its name, if the night shows names; nothing else |
| The threat meter | Reads as it always did |

## 11. The floor

Every scripted player owns 14 to 44 raptors in reach at the cut (medians 16 to 42) [measured: sim.mjs, 20 seeds
each]: the money
(raptor tours pay most), the hunter (who asks for raptors first) and the zoo's own crated raptors all point to the
tail, and the lease forbids them anywhere else. A player who stocks no raptor on the island meets the night with
the zoo's pens at the strip alone: 8 in reach, 4 packs, a gap of 446 m, 5 of 9 targets [measured: sim.mjs, floor
row]. That is a short, thin night. The night adds nothing (06 #9), so the floor's failure is the player's. The
neglecter is the gentler case: 16 in reach, gap 233 m, its high end of first-timer losses 5.8 of 100.

## 12. How it is taught

One new thing at a time, in the order of section 2, each with one line the player can ignore. No panel. Every
word the screen shows that the zoo did not:

| Word or picture | First shown | Introduced by |
|---|---|---|
| zone | the first square hovered | A1 |
| Locked down, Vehicle tours, Free to roam, Free to hunt | the zone's card | his words; the pictures show each |
| lodge | the first setting chosen | drawn on the square; A4 names its beds |
| beds | the investors' ask | A4 |
| feeds N | the first raptors in a zone | A3 |
| Keep | the first time raptors pass feeds | A5 |
| restaurant | the same | A5 |
| Spare | an animal's card on a hunting zone | A7 |
| ferns | when Keep is first set | A8 |
| the lease's reach | the animal row off the tail | A9 |
| small zoo | after the hunter | A14 |
| Ice Age | the letter | A17; 04's word |

No word in the island is coined before its line. Nothing on screen names a pack, herd, tail or night.

## 13. Kept, reworked, deleted, and new art

Kept: the zoo (rounds 1 to 3) and its tower line; size marks; the threat meter; the move as being built; the
night of 05 as amended, whole; the run control; the chat; pens and fences (locked-down zones are the zoo builder).
Reworked: rounds 4 to 6 become the island; the Act becomes rule 8; the Ice Age project becomes four zones; the cut
becomes the Nth of them; the morning after moves to the tail; the night's site is generated from the tail.
Deleted: the licence checklist (the Act's 205 core lines and 136 screen lines [research: day.md section 3]); the
headline and IPO rounds; scenes (about 170 lines with art); the open park and the float's card; the night's added
raptors (temporary, 06 section 8).

New art, all bright by day: four terrain tiles at map scale; the town's roofs; the airstrip and a plane; the
control room by day; a lodge; a tour track; ferns; the four setting pictures; gallimimus, raptor pair,
triceratops and mammoth at map scale; the hunter (a portrait for the chat); the Spare button's mark; cold high
ground for the Ice Age zones. The night needs from art only what 05 has, laid on the tail.

## 14. 06's decisions marked mine

1. The zoo is 04's first three rounds. **Stands.**
2. The threat meter stays all game and never warns. **Stands.**
3. Two towers sharing one animal lose nothing. **Stands**; the island's own sharing rule is novelty per setting.
4. The move comes at the lease with the zoo's money and animals. **Stands**; the sim lands $49M to $117M.
5. Resort beds filled a month is the number. **Stands**, at 240 by month 10.
6. The Act as the lease's conditions per zone. **Overturned**: one condition (raptors only near the control room)
   does the night's work, and a per-zone checklist is the licence that strangers failed on one rule.
7. The attack at the click that allocates the Ice Age zone. **Overturned**: the cut is the Nth of four zones, N
   hidden and set by security, because one fixed click is the same every game and can be predicted.
8. The night is the control room's zone and its neighbours, ending at the airstrip. **Stands, narrowed**: the
   control room is fixed at the strip and its neighbours are the hand-drawn tail.
9. The night adds nothing, even on a thin park. **Stands** (section 11).
10. Tame-and-ride is a use of a free-to-roam zone. **Stands**; not in the first hour.
11. Rivals are text. **Stands**: eggs rise 3% a month.
- About 8 by 6 zones. **Stands.**
- A zone the size of the zoo's first site. **Overturned**: a zone is 10 by 10 cells, so the tail of 3 by 2 zones is
  the 30 by 20 site the night's generator takes, with six settings to choose on it.
- A month about a minute of play. **Overturned**: a month runs in 10 seconds [guess], and the player's acts fill
  the rest (about 3 minutes a month for a first-timer [measured: sim.mjs]); a minute's wait is lost time.
- One airstrip. **Stands.**
- The sign shows three counts with an arrow on each. **Overturned**: two counts and "feeds N"; a red raptor count
  past N says the same as an arrow with one comparison and no plant count.

## 15. The decisions that are mine, for the owner

The tail and its hand-drawn terrain. Zones of 10 by 10 cells. The lease's one condition. Feeds N and Keep on the
sign. The restaurant taking what hunters do not. Spare as the toggle, and a named animal spared. The hunter's
months and prices. The investors' 240 by month 10 and their four months. Four Ice Age zones and the hidden N. The
cut by the bell five months after the letter. A month of 10 seconds. The town at $606M. The assistant's lines A1
to A17 (A0 and H are his).

## 16. Build order

Each step ends in a check that can fail and in a game playable from its first screen to its last. The six rounds
stay the game until step 6.

1. **The herd step** in the core, with no screen. Check: a test plays the three cases above and gets this table's
   counts. The game is the six rounds as live.
2. **The island map behind a test entry** (06's "starts on the island with money"): squares, prices, the four
   settings, lodges. Check: a scripted run opens a tail zone for $21M and cannot buy raptor eggs off the tail.
3. **Stocking, the sign, the month and the money**; the investors' ask. Check: the follower's plan, scripted on
   the real core, meets 240 by month 10 on 12 or more of 20 seeds, and a pack left alone crashes.
4. **The night from the tail**: the generator reads the tail's terrain, lodges as stations, the park's own packs
   along the way (R149). Check: the follower's tail at the cut meets at least 6 of 9 proxy targets with a bot.
5. **The hunter, the small zoo, the Ice Age zones and the cut** (rules 9, 10). Check: across the scripted players
   the cut falls on zone 1, 2, 3 and 4 at least once each, and no day text matches the first-half check's words.
6. **The swap.** The move ends on the island, and rounds 4 to 6 are deleted. The day before: after the move the
   player meets the licence, the headline, the IPO and the Ice Age stakes. The day after: the lease lands them at
   the strip, A0 plays, and the cut comes on the tail. Check: a stranger plays the zoo to the cut and opens,
   stocks and resets a zone with no instructions (section 18's frames).
7. **The morning after and carrying on** on the island. Check: after the morning the month runs and the
   investors ask again.

## 17. The simulation

`sim.mjs` plays rule 1 to rule 11 from the landing to the cut for six players on 20 seeds each, each starting from
its own zoo's end (`research/parks`), and the night through `research/night/proxy.mjs`. The final table:

```
1. Herds: left alone peak 20, month 18 6; prey first held at 10; raptors first 6 -> 3 in month 1
   raptor zones (zones / steady / crashed): follower 40/40/0; optimiser 60/30/0; careful 40/40/0;
   neglect 40/40/20; noSafari 40/40/0; firstTimer 40/40/5
2.                     follower   optimiser  careful    neglect   noSafari   firstTimer  target
   cash at landing $M  49         117        103        49        103        49
   first zone repaid   3          2          4          3         4          4           within 6
   lowest cash $M      24         66         77         25        40         26          never under 0
   ask met (month)     10         6          17         -         9          13          follower by 10
   met by 10, of 20    15         20         0          0         19         0           60-80%
   safari share %      48         58         52         37        0          46          largest, under 60
   best where: tail grass tours; tail forest hunt; marsh roam; beside the town locked
3. cut month           12         7          18         15        13         16
   N                   2          3          4          1         4          2           1 to 4
   in reach            30         42         26         16        26         30          28-44
   packs in reach      15         21         13         8         13         15          14-22
   gap m               97         71         116        233       102        91          under 240
   first-timer men     0.6        1.0        0.5        0.3       0.5        0.6         1-2
   ft lost high end    14.0       18.9       13.2       5.8       13.2       14.0        20 or fewer
   skilled men         0          0          0          0         0          0           0-1
   skilled kept rounds 4.5        3.2        5.9        9.3       5.9        4.5         4 or fewer
   targets met of 9    6          8          6          5         6          6
   R149 undone: gap m  802        567        802        882       812        802
   floor, no raptor stocked: in reach 8, packs 4, gap 446 m, met 5 of 9
4. first-timer island 53.5 min (51-54), 16 months; sag 3 months (months 4 to 6); whole day about 82.5 min
```

**What it made me change.** No player met an ask of 350; it is 240. Large plant-eaters never bred (floor(4/6) is
0); growth is now floor((L + 2) / 6). A pack held at feeds slowly died, because births rounded down; births round
to nearest and feeds is K / 10. Tours won on forest and roam on grass; the raptor trophy rose to $3M, sight now
applies to roam, a large animal draws 6 to roamers, and locked down near the town takes a quarter of the crowd,
so each setting wins somewhere. Grass cover of 10 let a pack left alone settle; it is 4, and the pack crashes.
The first-timer took 85 minutes; opening and setting a zone became one act and a missed ask got four months.
Nothing new came from month 4 to 9; the hunter moved to month 6 and the small zoo came in. Money piled up past
$500M; the town rose to $606M so the cheevo stays out of reach at the cut for most.

**What it cannot show, plainly.** First-timer men of 1 to 2 need about 42 raptors in reach in this proxy (0.0506 a
pack); the tail holds 26 to 30 for most parks, and only the optimiser reaches 1.0. need.md leaves the men to the
night's tuning, and this design does not add raptors to reach them. The skilled player keeps 4.5 to 5.9 rounds
on the slower parks against 4: rule 12 places them, and the island cannot change it. No night meets the 90 s
quiet stretch [research: need.md section 8]. The gap holds only with R149; undone, packs stand on their own
zones' ways and the gap is 567 to 882 m. Every row past 18 raptors in reach is the proxy's estimate; no such night
has been played. The first-timer's island runs 53.5 minutes against my guess of 30 to 50, mostly in the four
extra months; the sag is months 4 to 6 and money piles up after month 8.

## 18. The zone, frame by frame

A stranger, first zone. Words on screen counted per frame, chat included.

| Frame | On screen | Words | Where they could go wrong |
|---|---|---|---|
| 1 | The island map; the top bar ($49M, Month 1, the threat meter's one word); A0 in the chat | 45 | None: nothing to click but land |
| 2 | Pointer on a square by the strip: it lights, "Grass $6M"; A1 | 19 | Hovering a far square: its price is higher, nothing else |
| 3 | Click: a card with "Grass" and four pictures: "Locked down $7M", "Vehicle tours $21M", "Free to roam $17M", "Free to hunt $17M" | 15 | Locked down gives the zoo's pens; the safari line waits for another zone |
| 4 | Click Vehicle tours: money $28M; a track and lodge draw on; the card is the sign: the four settings in a row, Vehicle tours lit; "Add": "Gallimimus 10 $4M", "Velociraptor 2 Free", "Triceratops $6M"; A2 | 35 | Raptors before prey: A2 warns; ignored, half starve in a month |
| 5 | Click Gallimimus three times: thirty walk on; the sign: a gallimimus picture and "30" | 1 | None |
| 6 | Run the month; click Velociraptor three times: six raptors; the sign: "6 feeds 10"; A3 | 16 | Not reading "feeds": A5 comes when the count turns red |
| 7 | Month 3: raptors 13, red; "Keep 10" with minus and plus; A5 | 19 | Ignored: the pack crashes by month 10, and beds fall on the sign |
| 8 | Click Free to hunt in the sign's row: "$1M" on the pointer; click: the track stays, hunters at the lodge; A6 | 16 | Changing the best tour zone loses its safari guests; the beds count shows it |

The frames show 166 words in all, 118 of them the assistant's and 41 of those his. Every step is a click on the
thing itself: the land, a picture, an animal, a number. Nothing must be read first.

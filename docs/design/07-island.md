# 07: the island, by day and by night

Design round 5's result, 2026-12-19. It designs the island and the night played over it, from the owner's "Zoo, then
island" and "Corrections to 06, and the animals' minds" (`docs/owner-notes.md`). It does not replace 06; section 17
says where it departs from 06, decision by decision. The round is in `docs/design/round-5/`: five drafts, five
judges, and `synthesis/sim.mjs`, which plays these rules (`node sim.mjs` from that folder, under a second).

The base is draft A (06 with numbers). It was never ranked below third by the five judges. Grafted into it: E's
landing and switch; attention in seconds (B, D, E); the leader's zone as a repair no route skips (B); repairs in
distinct zones, the top zone of each setting first and none where the player wakes (A, D); C's wound that turns the
pack and its held zones; D's town and its rating card; B's breakout bill that falls through the band; C's heads on
the sign; E's keep buttons on the sign. Section 23 says where the judges disagreed and what this document chose.

**Labels.** (sim) is measured by `round-5/synthesis/sim.mjs` on seeds 1 to 20 for six scripted players: the
follower, the optimiser, the careful player, a player who neglects the herds, a first-timer, and a player who never
runs a safari. Ranges are the spread of the six players' medians unless marked. (research) is a file in
`round-5/research/`. (built) is the game as built, read from `numbers.json`. (guess) is a guess. A draft's letter in
brackets, as [A], marks a number kept from that draft, whose own label stands behind it. **His** marks the owner's
words, quoted exactly with his spelling.

## 1. The idea in one sentence

Wild land is bought zone by zone from the cheap far end of an island, each zone locked, toured, roamed or hunted,
with herds that grow by a few numbers a month and a security rating that pays best from 3 to 7, so that a raptor
safari is the best money on the island; at night the player walks from the control room through the zones they
tended most to mend the wrecked airstrip, past the animals they tended, or runs for the town.

## 2. The island's first hour, for a first-timer

The first-timer lands at minute 28: the zoo's three rounds took 24 (research: day.md section 6, stranger N) and the
move 4 (sim). The rows follow seed 2 of the sim's first-timer (sim section 3), who moved at month 7 of the clock and
reached the cut at minute 71. It does what the last line said, misses "prey first" on odd seeds, builds security only
to 3, and reads the sign only after a crash it saw (research: day.md section 6). Words are counted as printed.

| Island min | Month | On screen, and what the hand does | The assistant's line | Words |
|---|---|---|---|---|
| 0 | 0 | The island from above, bright: 8 by 6 squares of wild land, the town's roofs at the east edge. In the west, one square already has a solid edge: the airstrip, the control room and a lodge stand on it, and the zoo's crates sit by the plane, each with its zoo name. Top bar: money, the month, the threat meter, and the letter: "Island council: 0 of 30 guests in beds by month 4" (11 words). | **His:** "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts." | 39 |
| 0.5 | 0 | The first thing the hand does: it picks up a crate and drops it on the solid square. The crate opens into a pen with the animal's name. | "This zone's ours. Drop the crates here and guests will come see them." | 13 |
| 1 | 0 | The letter's line lights. | "The island council wants 30 guests a month sleeping here by month 4." | 13 |
| 4 | 2 | Beds fill: 6, then 34 by month 2. Met. The next letter. | "The Tourist Board wants 100 guests by month 12. Pens won't do it. Let's open some land." | 17 |
| 5 | 3 | The wild squares beside ours show their ground and price on hover: "Grass $4M" (2). The hand takes one; its edge turns solid. | "Each square is a zone. Far from town it's cheap; nearer town, people live on it." | 16 |
| 5.5 | 3 | A switch on the zone: four icons, Locked, Tours, Roam, Hunt, each with what it would pay next month. The hand picks Tours: the track is laid and a lodge rises, for one price. | "A zone can be locked, toured by jeep, free to roam, or free to hunt. Each shows what it would pay." | 21 |
| 9 | 4 | The animal bar: "Gallimimus 12 $12M". Dropped on the zone, they scatter. The sign rises at the zone's corner: twelve small prey heads, no hunters, an arrow up. | "Prey first. A dozen gallimimus on grass will double in a few months. Then raptors." | 15 |
| 9.5 | 4 | (the sign, same moment) | "This sign counts the prey and the hunters. The arrows show next month." | 13 |
| 11 | 5 | A chip beside the sign: "Security 2". The build bar lights each piece with what it adds: "Station +3", "Fence +2", "Shelter +1". The hand places a station; the chip reads 5. | "People want their dinosaur experiences to be safe. Every zone gets a security rating, 0 to 10. They're most comfortable between 3 and 7." (from his words) | 24 |
| 11.5 | 5 | (same moment) | "A security station lifts the rating most. Fences, shelters and escapes add a little." | 14 |
| 13 | 6 to 8 | Prey at 24: six raptors from the bar. As they land the chip drops to 3. | none: the chip and the sign show it | |
| 19 | 11 | 117 of 100: met. The underwriters' letter. | "The underwriters want 200 guests by month 20. Guests on the drive keep asking for a T. rex." | 18 |
| 19.5 | 11 | A roam zone with triceratops; the build bar shows the stable. | "A stable lets guests ride the big plant-eaters. Four or more, in a zone free to roam." | 17 |
| 22 | 12 | A raptor head on the sign turns red: next month the herd cannot feed it. Beside the hunters' count, "Keep 12 − +", the 12 marked as the suggestion. The hand clicks it. | "Red means those raptors will eat faster than the gallimimus breed. Set a keep and I'll sell the young above it." | 21 |
| 35 | 15 | Beds reach the strip's 150 seats: the runway. | "The strip is full. A runway lands 400 guests a month." | 11 |
| 35.5 | 15 | The Ice Age. The high land glows faintly white. | "The Ice Age. Mammoths land in six months. Mark out their ground on the high land." | 16 |
| 37 | 16 | The hand marks the high zone part by part, as the built Ice Age's stakes (built: `iceAge.ts`). The click on part N cuts to the night. | the built lines for parts | |

Who asks for what number by when (rule 9): the island council, 30 guests in beds a month by 4 months after the
landing; the Tourist Board, 100 by 12 months after the lease; the underwriters, 200 by 20 months after the lease.
One letter at a time, on the top bar, in one line. A letter missed at its date gives the bridge as built: two more
months and $10M once, with the zoo's built line for it.

## 3. Numbered rules

1. **The island** is 8 by 6 zones [06, guess]. A zone is 15 by 10 cells, a quarter of the zoo's 30 by 20 site, 360 by
   240 m at the night's 24 m a cell [A, sim; built]. The landing is in column 2 and the town in column 8 (his "3/4 of
   the way across the island"). The first zone is ours when the player lands, with the airstrip, the control room
   and one lodge standing on it [E]; the lease's price is what building them cost (sim: $35M of the zoo's money).
2. **Taking a zone** costs $4M plus $1.5M for each person bought out (guess). People by zones from the town: 400 in
   it, 30 next to it, 10 two off, 3 three off, none beyond (guess). So far land is $4M, the town's neighbours $49M and
   the town $604M. Only a zone touching one of ours can be taken.
3. **Terrain** sets what a zone's plants feed, its cover (prey the hunters cannot reach) and its view [A, guess]:
   grass 80 / 4 / 1.0; forest 48 / 12 / 0.4; scrub 32 / 6 / 0.7; beach 16 / 0 / 0.8; high land 24 / 8 / 1.2. A field
   adds 16, costs $2M, ripens in 2 months, two a zone (guess).
4. **A zone** holds one herd of plant-eaters, one pack of hunters and any number of pens [A, guess]. Its setting is
   locked, tours, roam or hunt (his). The switch shows each setting's pay next month before the click, costs $1M, and
   raises what the setting needs: the track for tours ($3M) and a lodge ($12M) when no resort stands in the zone or
   next to it [E; prices guess].
5. **The month's step** (section 6) runs in every zone not locked.
6. **Guests.** Sightseers a month from a zone = view × far-draw × (each kind's draw × its heads, at most 12 of a kind)
   × the rating's share (rule 10) [A, guess]. Draw a head: gallimimus 1, stegosaurus and triceratops 3, diplodocus 6,
   dilophosaurus 3, velociraptor 5, T. rex 25 (guess). Far-draw by zones from the town: 1.2, 1.2, 1.1, 1.0, 0.9, then
   0.8 (guess). A penned animal draws 0.75 of the same loose [A, sim]. A zone with a resort and 3 or more pens draws
   1.25 times [06, guess].
7. **Beds, seats and fees.** A resort sleeps 40, costs $12M and $0.6M a month (guess). Guests sleep in a resort in
   their zone or next to it. The airstrip lands 150 a month; the runway ($20M) 400 (guess). A guest pays $0.2M for the
   room, plus $0.3M on tours, $0.1M on roam, $0.03M at pens; riding adds $0.25M in a roam zone with a stable and 4 or
   more large plant-eaters; pens within 2 zones of the town draw day visitors at $0.3M [A, guess and sim].
8. **The keep.** Each zone's pack may have a keep, set with − and + on the sign. Above it, each month, the young go to
   a hunt zone with room, then to the restaurant (6 a month), then are sold at half the egg price (built:
   `MOVE.sellShare` 0.5). Egg prices rise 2% a month of the calendar [06; 2% guess].
9. **The letters** ask for guests in beds a month: the island council 30 by 4 months after the landing; the Tourist
   Board 100 by 12 months after the lease (sim: 95 let the follower meet it on 19 seeds of 20); the underwriters 200
   by 20 months after the lease (guess). Hunters in lodge beds count. Short at the date: two more months and $10M
   once (built: `BRIDGE`, days read as months).
10. **The security rating**, 0 to 10 a zone (his). The setting's base (locked 4, tours 2, roam 1, hunt 1), less 2 for
    hunters loose and 1 more over 12, less 2 for a T. rex; plus a station 3 and a second 1, a fence 2, a moat 3, an
    armoury in or touching the zone 1, a guest shelter 1, a guest escape 1, the control room 1 [A, guess]. Guests who
    come by rating 0 to 10: 0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6 of the draw [A, guess]. Where hunters
    run loose, breakouts are billed a month by rating: $4M, 3, 2, 1, 0.75, 0.5, 0.25 from 0 to 6, nothing from 7, half
    with a guest shelter [B; numbers guess]. The chip appears with its line; a click on it opens a card that shows
    each term of the sum [D].
11. **The move.** The player chooses the month, from the lease (month 7 of the clock, or 4 after the lobbyists) to
    month 12, when the clock forces it (his). The zoo keeps earning while it waits [06].
12. **The hunter** comes 3 months into the Tourist Board's letter if no zone is set to tours [A, guess]. He wants a
    raptor, then a dilophosaurus, a triceratops and a T. rex, and pays $8M, $12M, $20M and $50M on top of each kill
    (guess).
13. **Hunting.** A hunt zone's guests shoot its pack down to its keep, at most 6 a month and 2 more for each step of
    the quest (guess). A kill pays gallimimus $0.5M, raptor $4M, dilophosaurus $5M, stegosaurus $8M, triceratops $10M,
    T. rex $60M [A, guess and sim].
14. **The Ice Age** is asked 3 months into the underwriters' letter, once a raptor safari of 6 or more has run 3
    months or the hunter has had his raptor [A]. Its zone is marked out on high land in 7 parts, at most 3 a month
    (built: `ICE_AGE.parts`). The click on part N is the cut: N = 3 (built: `ICE_AGE.wait`) plus the median rating of
    the zones with hunters loose divided by 2.5 and rounded, at most 4 [A, guess]. Else the cut comes at the last
    letter's bell.
15. **Attention** is counted in seconds where no screen shows it [B, D, E]. The sim counts units of about 20 s
    (guess): an act in a zone is a unit to the zone; an act on an animal (penning, naming, painting, stocking, its
    keep, its stable) is a unit to that animal; the month's most-looked-at zone gets a unit, and so does the biggest
    show in it. A crate brings the zoo's count for its animal (sim: read as 0.7 a star of its pen, guess).
16. **The repairs.** M is the zones the player built besides the one they wake in, at most 5: the leader's zone first
    (unless the leader lives where the player wakes; then it patrols out), then the most-tended zone of each setting,
    then the rest by the count; never a zone twice [A, B, D]. K = 3 of 5, else M − 1. One part fewer is needed while
    the shortest round that holds the leader's zone would run over 25 minutes, down to 2 (sim).
17. **The animals at night.** The open zones' packs come two to a pair [05 rule 12]. The three animals the day
    counted most lead and patrol: pens' animals and the eldest of each open zone's herd and pack [A, B]. Every other
    pen is held (its zone rated 7 or more), a den (prey in the less-tended half with a pack within one zone) or out
    [A, guess]. A zone rated 6 or more keeps its pairs home: they stay in it, half of them near its repair [C, guess].
18. **A hit** [C]. A hit before the leap wounds; one in the leap kills. Either way the pair runs, and every pair of
    its zone keeps its distance for the night, in view, and follows, coming in only on easy prey: an empty rifle or a
    hurt player (sim: a fifth of them, guess). Racks hold 05 rule 12's 1.6 rounds a raptor met, at least 14 on the
    night, and stand only at the player's own stations and armouries [D].
19. **The town** is the other way out, from any point of the night [E]. Six in ten of the night's pairs follow the
    player, seen behind; a rack of 6 at each of the player's stations on the way; the strip is shut two months after
    [D, guess].

## 4. Land

Land is the bootstrap. The first two zones are 4 or more zones from the town on 20 of 20 seeds for all six players
(sim). The zoo brings $34M to $151M to the island after the lease's price (sim, from the research's parks at the end of
round 3 and the zoo's takings for each month waited). Far land at $4M leaves most of it for building. The island
earns $5M to $10M a month at month 3 and $28M to $75M at month 12 (sim). The town's neighbours ($49M) and the town
($604M, his cheevo) are for after the morning.

Terrain, and what each is for: grass feeds most and shows best, the safari's land; forest hides prey and hides
animals from sightseers, the hunters' land; scrub is a poorer safari; beach feeds little and shows well, land for
pens and resorts; high land is the mammoths'. Two zones in the middle columns are high land. The first zone is never
high land or beach, and a grass zone touches it [A, guess].

## 5. A zone

A zone must be ours to use (rule 2). To earn it needs a resort in it or next to it, and guests need the airstrip. His
words for the settings: "Basically for each area you can have it completely locked down, vehicle tours only, free to
roam, free to hunt (can toggle individual dinos on/off)."

| Setting | Who comes | What they pay a month | What it does to the herd | Best where (sim, one zone steady, $M a month) |
|---|---|---|---|---|
| Locked | Sightseers at pens; day visitors within 2 zones of the town | room + $0.03M; $0.3M a day visitor | No step: pens do not breed | The zoo's pens two zones from the town: 17.4, against 14.7 roaming |
| Tours | Sightseers in jeeps on the track | room + $0.3M | Steps; the keep sells the young | Grass with raptors and gallimimus: 32.4, the most of any row; scrub: 7.1 |
| Roam | Sightseers on foot; riders with a stable | room + $0.1M, + $0.25M riding | Steps; hunters draw half | Triceratops on grass with a stable: 11.9, against 10.7 toured |
| Hunt | Hunters, who book beds first | room + the kill | Shot down to the keep | Forest with raptors: 8.3, against 6.6 toured |

Each of the four is the best choice somewhere (sim). The switch shows each setting's pay for next month before the
click [E], so the player picks by the number in the hand.

**The stable** (his: "Tame and ride does have a building, a dinosaur stable!"): $10M and $0.4M a month, in a roam
zone; with 4 or more large plant-eaters, guests ride. **Single animals** (his "can toggle individual dinos on/off"):
in a hunt zone each named large animal has a huntable tag, the only per-animal control. **The small zoo and the
resort beside it**: three pens or more and a resort in one zone draw 1.25 times [06]. The zoo's crates are penned in
the first zone; penned animals never breed.

## 6. The herd

Three numbers a zone and one the player sets [A]: **P** prey, **R** hunters, **C** what the plants feed (terrain plus
fields, divided by the prey's size: 1 for a gallimimus, 3 for a triceratops), and the **keep**. Cover **S** is the
terrain's. The month, by hand (guess, tuned by sim):

- Born: if P ≤ C, half of P times (1 − P/C), rounded down. Hungry: if P > C, half of (P − C) die, rounded up.
- Eaten: each raptor eats one (a T. rex one large every two months), never below S.
- Fed raptors stay; each two fed have one young. Half of the unfed die.
- Then the keep: above it, the young leave the zone (rule 8).

Worked, grass with two fields, C = 112, S = 4: P 38, R 6. Born ⌊19 × 0.66⌋ = 12; eaten 6; fed 6, young 3. Next month
P = 44, R = 9. Births peak at C/8 a month when P = C/2, so a zone holds about one raptor for every 8 its plants feed:
14 on grass with two fields, 10 on forest, 8 on scrub (research: known.md, the yield ceiling b·K/4).

The three cases, prey/raptors at the start of each month (sim section 2; months 0 to 12, then 15, 18, 21, 24):

```
prey first, held at 12           10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/12 49/12 50/12 51/12 52/12 53/12 56/12 60/12 63/12 66/12
raptors first (prey at month 2)  0/6 0/3 10/1 13/1 17/1 22/1 28/1 36/1 44/1 52/1 60/1 66/1 70/1 76/1 76/1 76/1 76/1
prey first, pack left alone      10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/19 42/28 27/42 14/43 10/31 8/21 7/7 7/5 7/5 7/5
```

Prey first works: the pack holds at 12 from month 7 and the prey never falls under 20. Raptors first starve to one in
two months. A pack left alone peaks at 43 in month 10 and is 5 by month 18. In play, a pack fell to half its peak on 0
to 7 seeds of 20 for the four players who read the sign, and on 20 of 20 for the neglecter and the first-timer (sim).

**The sign** stands at the zone's corner [C, E]: the prey as small heads and the hunters as heads, each count with an
arrow for next month by the same arithmetic, keep applied. It forecasts, because a count's own last change warns too
late (research: known.md). A hunter's head turns red when next month the herd cannot feed it. Beside the hunters,
"Keep 12 − +", with the suggested number marked [E]. The sign shows no plants count; a field shows as a field.

**Plants** add 16 a field. **Hunts, the restaurant and sales** take heads above the keep, in that order: they keep
counts down more than they pay (sales and the kitchen 0 to 5% of the money, sim).

## 7. Money and the objective

What pays, median share of all money from the landing to the cut (sim): tours 44 to 63% for the five players who run
safaris; pens 23 to 31%; hunting 11 to 21% for those who hunt; roam 0 to 10%; sales 0 to 5%. The player who never runs
a safari earns roam 42%, pens 22%, hunting 21% and the hunter's quest 14%.

Upkeep a month (guess): a zone $0.3M, the airstrip $1M, a resort $0.6M, a station $0.4M (built), an armoury $0.4M, a
track $0.2M, a restaurant $0.3M, a pen $0.1M, a stable $0.4M, a guest shelter $0.1M, a guest escape $0.2M.

**The objective** is one number by a date from one named party [06]: guests in beds a month (rule 9). The follower
meets the council first time on 19 seeds of 20, the Tourist Board on 16 (04 section 9's 60 to 80%), and the
underwriters' letter is met or still open at the cut on 20 (sim). **When to move**: the careful player waits to month
12 and lands with $131M, then misses the Tourist Board's first date on every seed (0 of 20); the follower moves at 7
with $60M and meets it on 16 (sim). Waiting buys a richer start and costs the letters' slack. **A player who is
behind** gets the bridge once, and the assistant's next idea when a letter stalls three months (open some land, a
second safari when beds stand empty, a runway when seats are full).

## 8. The hunter's quest

His: "If you don't offer safaris the game will have a big game hunter dude who comes by and is like "man, I sure
would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge. It's a quest. The dude has a quest for
you where you give him progressively larger game to hunt."

He comes 3 months into the Tourist Board's letter if no zone is set to tours (rule 12) and says his line (21 words).
The assistant: "He'll start smaller. Set a zone to hunt and give him a raptor." (13). Each step needs a hunt zone: a raptor
from its pack, then a single dilophosaurus, triceratops and T. rex, each bought and tagged huntable. His friends add
2 hunters a month a step. The player who never runs a safari meets him on 20 seeds of 20 and pays out all four steps
(sim); the quest is 14% of its money. A player who offers safaris never meets him; the underwriters' guests ask for a
T. rex on the drive instead, so both paths reach the tyrannosaur.

## 9. Where the first half's later parts land

**The Dinosaur Parks Act** stays at the zoo [06]. On the island none of it binds (his: "you aren't required to follow
security regulations!"). Its stations, fences, moats and armouries return as what raises a zone's rating.

**The Ice Age and the cut** move onto a high zone, as built otherwise: the letter, seven parts, the cut at part N = 3
to 7, nothing on screen showing N (rule 14). The cut came by part on 20 seeds of 20 for five players and 14 of 20 for
the neglecter, at month 13 to 19 (median by player; sim). No player can predict the part: N rises with ratings the
player raised for guests.

**The morning after** is as built, on the island. A player who reached the plane finds it mended. A player who ran for
the town finds the strip shut for two months: $61M to $149M of takings (sim). Then the player builds on the same
island: the mammoths land on the high zone, and the town's neighbours and the town are the goals left. The open park
after the bell is deleted; the island is the open park.

## 10. Security on the island

His words: the advisor gives "a 0-10 Security Rating for each zone" and says "people will be most comfortable between
3 and 7 (this is accurate and has gameplay consequences)". The chip shows the number the game uses, and appears with
the advisor's line at the first zone with animals loose [strangers' judge].

**What raises it** (rule 10): a raptor safari on tours starts at 0. A station makes it 3; a station and a fence 5; a
shelter and an escape more make 7; a moat and a second station take it to 10.

**What guests do**, on one grass raptor safari held at 12 (sim `--matrices`; guests a month, and $M a month less what
the security cost, spread over 24 months):

| Rating | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Guests | 20 | 32 | 46 | 55 | 58 | 58 | 58 | 55 | 46 | 40 | 35 |
| $M less the build | 12.5 | 20.6 | 27.3 | 32.1 | 33.9 | 33.9 | 34.0 | 32.3 | 27.2 | 25.1 | 21.0 |

- **Under 3** guests stay away (35% at 0) and breakouts bill $2M to $4M a month.
- **From 3 to 7** guests come in full or nearly, and the bill falls through the band to nothing at 7. Every rating
  inside the band beats every rating outside it, in guests and in money. 6 earns the most, so the careful player is a
  little better off. So his "this is accurate" holds by the sim's numbers.
- **Over 7** walls and guns fill the view and fewer come: 80% at 8, 60% at 10.

The players who aim at 3 sit at 4 at the cut (10th to 90th: 2 to 5); the careful player at 6 (2 to 7) (sim).

**What the rating does at night**: pens in a zone rated 7 or more hold, unless their animal leads; a zone rated 6 or
more keeps its pairs home; guests live at 8% a point plus 25% with a shelter and 25% with an escape, at most 95% [A,
guess; his "If you have high security you can let your guests survive mostly"]; and N for the cut rises with the
ratings.

## 11. The night on the island

His: "Night plays out all over the island. You are allowed to run for the town; generally you will want to head to
the airstrip. It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces you
to go to your secondary zones and complete objectives there)."

**Where the player wakes.** At the control room's door in the first zone, with the rifle and six rounds [05 rule 1]. A
pair is feeding on the plane's steps: the first raptors are met busy, and can be passed [E].

**The airstrip and what it lacks.** The plane sits on the strip beside the control room. Its missing parts are drawn
on it as 05's sockets, only as many as are needed; the map's spare ink goes out once the count is met [strangers'
judge]. Each part is fetched by a job in a zone the player built, by what the zone has: the gate of the leader's pen,
the stable's workshop, the hunt lodge's fuel, the jeep shed, a resort's power. Each job is 05's hold E [05 rule 6].
The last socket sounds the siren [05 rule 11], and the plane's door is the shelter door.

**The count of attention** (rule 15) is kept where no screen shows it. His: "We want it to be a tour of your earlier
game so we Are low-key going to push you to go into the areas that you built. We care about what you spent time on.
Because if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot." The top of the
count leads the night, and its zone is a repair no route skips.

**The repairs as a tour** (rule 16). Measured (sim): M is 3 to 5 and K is 2 or 3. The leader's zone is on both the
skilled and the first-timer's route on 20 seeds of 20 for every player. The zones the skilled route repairs held 48
to 63% of the day's count, and the zone the player wakes in held 20 to 25% more, so the night visits most of where the
time went. The route's settings follow each player's day: tours twice for the follower, tours, hunt and roam for the
optimiser, hunt and roam for the player with no safari.

**Distance, and how the night stays 15 to 25 minutes.** The player walks. The all-in pace is 1.4 m/s skilled and 1.33
first-timer, a job costs 240 m inside its zone, and a leg is the straight line between zone centres × 1.15 (research:
night/island.md). Measured (sim): skilled 18.0 to 21.6 minutes median by player (10th to 90th percentile 14.2 to
25.2); first-timer 18.3 to 22.9 (14.4 to 27.0). One part fewer was needed on 3 to 17 seeds of 20, most for the player
whose roam and hunt zones lie far apart.

**The level** is the built zones, the wild ring round them and the strip to the town: 5.3 to 6.6 of today's 600-cell
sites (sim). The first prebuilt islands use 2 by 2 zones, which is today's site exactly (section 19, step 2).

**The town** is the other way out, from any point of the night (rule 19). From the door it is 2.5 km. Six in ten of
the night's pairs follow, seen behind on the ridges (his: "they will do things to make it hard for you to escape").
Measured (sim): 23 to 24 minutes; a first-timer loses 1.6 to 8.7 men and 7 to 85 nights of 100; a skilled player loses
none. The tour costs the first-timer 0 to 3 nights of 100. The night ends at the town's gate, with the shapes that
followed standing at the edge of its lights.

**Guest shelters and escapes** (his: "You can build guest Escapes and shelters. If you have high security you can let
your guests survive mostly."). A shelter is lit and shut, faces at the windows. An escape is a boat or a jeep stand at
the zone's edge, empty at night. Packs feeding on guests stay at the resorts, so losing guests never makes the night
easier.

## 12. The animals at night

None of this is shown in words. No line, card, log or name tells the player why the animals act as they do (his:
"there will never be an explanation or loredump the game doesn’t need it"). Each rule below is something the player
sees.

**The wild ones** (his: "wild dinosaurs are where your interchangeable enemies are drawn from") are the open zones'
packs at the cut, two to a pair. At the cut (sim): 8 to 24 wild raptors and 6 in the zoo's pens (median by player).

**The exhibit animals** (his: "Exhibit dinosaurs are individual") are every pen's animals, the stable's, and the eldest
of each herd and pack the player tended. The three with the most count lead; the first is 05's big one, the other two
patrol between their pens and the jobs. A plant-eater that leads walks with a pair of wild raptors (his: "you can
always give them a posse"). Measured (sim): a velociraptor leads on 11 to 20 seeds of 20 by player. It is the safari
pack's eldest for the follower (17 seeds) and the player with no safari (20), and a zoo raptor for the optimiser (20)
and the careful player (19).

**A pen at night is in one of three states**, each read from outside: **out** (breached from inside: earth dug under
the wall, the gate bent outward, tracks going out); **den** (breached from outside: the fence bent inward, a carcass,
raptors feeding, busy and passable); **held** (the animal inside, pacing). His "high-security exhibit for an
unimportant dinosaur" is the held pen. Measured held / den / out: careful 4 / 0 / 2; the others 0 / 2 or 3 / 5 to 7
(sim). The first den: the character says "Something got in there." (4 words; his "your character will comment on it
the first time they see it").

**A hit** (rule 18; his "Wounding them and not killing is a strat, and not just because you’re short on ammo.", "They’ll
retreat quickly.", "they’re not eager to get into a fight and would prefer easy prey"). A raptor stands in view, then
leaps [05 rule 2]. A hit before the leap wounds; a hit in the leap kills. Either way the pair runs, the hurt one
limping. Every pair of that zone now keeps its distance, in view, and follows. They come in on easy prey: when the
rifle clicks empty, every follower in sight rises at once, and that is the tell. The first time a pair runs, the
character says his "maybe I should leave one alive" (6 words).

Against 05's one hit, one raptor, at rule 12's racks (sim; first-timer men lost, nights lost of 100):

| Fight | First-timer hitting 0.53 (fitted) | First-timer hitting 0.3 (a stranger's) | Skilled rounds left |
|---|---|---|---|
| 05: one hit, one raptor | 0.1 to 0.4 men, 0 to 1 lost | 1.1 to 3.7 men, 4 to 32 lost | 9.2 to 10.7 |
| Rule 18: a wound turns the pack | 0.1 to 0.9 men, 0 to 3 lost | 0.5 to 2.0 men, 1 to 11 lost | 9.7 to 11.6 |
| Rule 18, racks cut to 0.8 a raptor | 0.7 to 2.0 men, 2 to 11 lost | 2.1 to 6.1 men, 12 to 64 lost | 4.8 to 8.9 |

Strangers hit 0.18 to 0.58 of their shots (research: night/island.md, strangers O and P). Rule 18 at 05's racks is
the better fight with few rounds: only it holds a first-timer within 0.5 to 2 men across that spread. The kill rule
loses 2.7 to 3.7 men at a stranger's rate on four of the six players' islands. Cutting the racks makes a good shot's night right
and a poor shot's night lost.

**Each clever thing is shown before it costs** (his: "if the player doesn’t see it it doesn’t matter"): a pair that
tails is eyes on a ridge that keep pace for at least 4 s before it comes (guess); a pair that learned limps and watches
from farther off; the followers rise at an empty rifle's click; the town's followers are shapes behind on the ridges;
a den shows its carcass from the fence; a herd that bolts shows where a pack will come from; an ambush hisses first.

**The plant-eaters** (his: "just because they are herbivores does not mean that they are not in on it") are the
island's eyes. A herd that sees the player bolts toward the nearest pack, and that pack comes back the way the herd
ran, 10 s later [A, guess]. Large ones hold their ground and charge, are stunned and never killed [05 rule 9].

**Rule 4 on the island.** 05's hiss for lingering in one animal's sight stays as that animal's warning, and it settles
where the player sees it when they back off [E]. The break, which brings every pack in earshot, fires only where
people stand together: at a full guest shelter's door and at the town's edge, and only after every head in sight has
turned toward the player [B].

**05's twelve rules on the island:**
- **Stand:** 1, the rifle at the door (the control room's) with 6 rounds; 3, a man for a raptor, the owner's scene, one
  hit of the player's own, large animals stunned; 5, noise at 48 m; 6, jobs, hold E 3 s; 9, large animals hold their
  ground; 11, the siren (at the plane).
- **Change:** 2, one hit, one raptor, becomes rule 18; 4, the truce breaks only at a full shelter's door and the town's
  edge, after every head turns, and the hiss settles in view; 7, K of M becomes 3 of 5, else M − 1, one fewer while
  the round runs over 25 minutes; 8, the big one is the animal the day counted most, with two that patrol and a posse
  for a plant-eater; 10, stations stay lit and their racks give once, at most 12, and racks now stand only at the
  player's own stations and armouries; 12, the band keeps 1.6 rounds a raptor and 14 at least, and the night adds no
  animal.
- **Go:** rule 12's pull of 0.3 and 0.5 toward a middle, because the walk now goes to the zones.

## 13. What each built thing is at night

| Built by day | In the dark |
|---|---|
| The first zone: airstrip, control room, lodge, the zoo's pens | The door, the rifle and six rounds; a pair feeding on the plane's steps; the plane's sockets; the zoo's pens in their states |
| A small zoo | Its pens in their states; a job at its most-tended pen when the zone is on the list |
| Tours and the track | The track is the lit way through; the jeep shed holds a part; the zone's pairs, half near the job |
| Roam | Lit guest paths; plant-eaters that bolt toward the nearest pack |
| Hunt and its lodge | The lodge's fuel; pairs that have been shot at |
| Stable | Its animals in a pen's three states; its workshop holds a part |
| Security station | Lit, nothing attacks inside; its rack, 05's rounds; a man waits there if the cut cut him off |
| Armoury | The heavy gun and a rack |
| Fence, moat | Part of the rating: at 6 or more the zone's pairs stay home; at 7 or more its pens hold |
| Guest shelter | Lit and shut, faces at the windows; a full one's door breaks the truce |
| Guest escape | An empty boat or jeep stand; its guests live |
| Resort | Lit ground; power for a socket; the guests not sheltered, and the pairs feeding there |
| A field | Tall cover, slow ground |
| Large plant-eaters | Hold their ground; stunned, never killed |
| Wild land | The town road crosses it; the followers come over its ridges |
| The town | The far way out, 2.5 km, no job; its lights on the horizon |
| The threat meter | Reads as it always did |

**The night adds nothing** [06]: every animal met was on the island at the cut.

## 14. The floor

The Ice Age is never asked until a raptor safari of 6 or more has run 3 months or the hunter has had his raptor (rule
14). So every player who reaches the Ice Age owns a pack for reasons of the day: safaris pay most, and the hunter pays
for raptors. Raptors at the cut, wild + penned, median (sim): follower 24 + 6, optimiser 18 + 6, careful 16 + 6,
neglecter 11 + 6, first-timer 17 + 6, no safari 8 + 6. Islands with 20 to 34: 18, 20, 19, 6, 14 and 2 of 20.

A player who does not keep a night's worth gets a thinner night, and the night does not fill it. The neglecter's packs
eat their prey down and crash; the player with no safari keeps raptors only in a hunt zone that hunters shoot down to
its keep. Their nights still run 18 to 23 minutes and the first-timer loses 0.1 men on them (sim), because rule 12's
rounds follow the raptors met. This is the floor's known weakness (section 20).

## 15. How it is taught

The order is section 2's: the crate, the letter, the next letter, a zone, the switch, prey first, the sign, the
rating, the station, the underwriters, the stable, the keep, the runway, the Ice Age. Each line is said once, when the
player first does the thing that makes it matter, and can be ignored.

Lines met only by some players (words counted):
- The crash: "They ate every gallimimus, then starved. Watch the arrows on the sign." (12), when a pack falls to half.
- The field: "Plant a field and the land feeds more. It grows in two months." (13), when prey first falls under a keep.
- Roam: "Free to roam: guests walk among the plant-eaters. Give them a stable and they'll ride." (15).
- Shelters and escapes: "Guests like a way out. A shelter or an escape adds a point." (13), at the first zone under 3
  that has a station.
- Over 7: "Guests can see too many guns here. They come for dinosaurs." (11).
- The gate: "Pens this close to town get day visitors. They need no bed." (12).
- The restaurant: "Dinosaur on the menu. It serves six a month from above your keep." (13).
- The bridge: the zoo's built line, unchanged.
- The hunter (section 8): his line (21) and "He'll start smaller. Set a zone to hunt and give him a raptor." (13).

His tower line (67 words) is the ceiling. The longest lines here are his own (39 and 21) and the rating's, built from
his words (24); every other is 21 or under. The night has two lines: "Something got in there." and his "maybe I should
leave one alive".

Words the screen shows, and where each is first said: **zone** (its line, at the first hover of wild land);
**Locked, Tours, Roam, Hunt** (the switch, with its line); **security rating** (his word; the chip, with the advisor's
line); **station, fence, shelter, escape, moat, armoury** (each on its button with its "+N"); **track, stable, runway,
resort, lodge, beds, field** (plain words, each in its line or on its button); **keep** (the only coined word, at the
first red head). The sim's own words (count, unit, eldest, den, leader, posse, held, N, M, K) never reach the screen.

## 16. Kept, reworked, deleted; new art

- **Kept:** the zoo (rounds 1 to 3) with the Act; the advisor and the letters' parties; the bridge; the Ice Age's
  parts and N; the cut by part and at the bell; the morning after; R149's own animals along the way; the threat
  meter; Large and Colossal marks; names and paint; 05's rules as section 12 lists them.
- **Reworked:** rounds 4 to 6 become the island's three letters (the Ministry's licence becomes the lease, which ends
  the zoo; the Tourist Board stays, asking beds; the IPO's underwriters stay, asking beds). The Ice Age moves from a
  staked square to a high zone. 05's shelter door becomes the plane's door. The band's choice of jobs becomes the
  day's count. The test door's late parks become prebuilt islands at the cut.
- **Deleted:** the parcels and their columns (`ROUNDS[].maxX`, `BRIDGE.columns`); the headline's scene ask; the IPO as
  a round; the open park after the bell; `addedRaptors05` and `LATE_PARK`'s added grounds; `freeGrounds`' placement on
  one site; the night on one 600-cell site; the assistant's "Tours pay best".
- **New art** (from the art job): the island from above with zone edges (dashed wild, solid ours); wild ground for
  grass, forest, scrub, beach and high land; the town's houses and its lights at night; the airstrip, the runway and a
  plane with sockets, whole and wrecked; a lodge and a resort; a jeep, its track and its shed; the hunt lodge; a
  stable with stalls and a workshop; a guest shelter; a guest escape (a boat or jeep stand); a fence and a moat on a
  zone's edge; the sign (prey and hunter heads, a red head, arrows, "Keep − +"); the rating chip and its card; the
  switch's four icons; the build bar's "+N" marks; a field of plants; a gallimimus herd; the huntable tag; a
  restaurant; the hunter; a pen dug out from inside, a pen broken in with a carcass, a held pen; a limping raptor.

## 17. 06's decisions marked mine, one by one

Section 9's twelve:
1. The zoo is 04's first three rounds, and the Act lives there: **stands**.
2. The threat meter stays all game and never warns: **stands**.
3. Two towers sharing one animal lose nothing: **stands** (the zoo's; a small zoo's towers follow it).
4. Staying at the zoo earns the island's starting money: **stands**, measured: $60M at month 7 against $131M to $151M
   at month 12, at the cost of the Tourist Board's first date (sim).
5. The island's number is resort beds filled a month: **stands**: 30, 100 and 200, hunters in lodge beds counted.
6. The attack at the click that allocates the Ice Age zone: **stands, moved one step**: the click on the zone's Nth
   part, N from the ratings, so no player can predict it.
7. The airstrip's repairs are 05's jobs in built zones, picked by time spent: **stands, sharpened**: seconds, never a
   zone twice, none where the player wakes, the leader's zone always on the route.
8. The night adds nothing, even on a thin park: **stands** (section 14 says what a thin park meets).
9. A hit that does not kill turns the animal and its pack: **stands, bettered** as rule 18, with 05's racks kept,
   because cut racks lose a poor shot's night (section 12).
10. The truce is drawn by people standing together: **overturned in part**: on the island nobody stands with the
    player except at a full shelter's door and the town's edge, so the break fires there only, after every head
    turns.
11. The radio and the operation are not built now: **stands**.
12. Rivals are text: **stands**; egg prices rise 2% a month by the calendar.

Section 7's four items: the airstrip wrecked and mended in built zones **stands**; the tour **stands**; the town
**stands**, its cost measured; a zone at night is its day setting **stands** (section 13). Item 6, distance: settled by
zones a quarter of the zoo's site and a loop from the first zone; no vehicle at night.

Section 7a's nine rules of thumb: 1, two kinds of enemy, **stands**; 2, attention becomes importance, **bettered**
(seconds, the eldest of a herd can lead, the leader's zone always repaired); 3, three states, **bettered** with the rule
for which pen gets which; 4, they do not want a fight, **bettered** as rule 18; 5, seen or it did not happen,
**stands**, with a tell for each thing; 6, staff are the target and guests are food, **bettered**: pairs feeding on
guests stay at the resorts; 7, people together draw all, **overturned in part** (decision 10); 8, plant-eaters are in on
it, **bettered**: a herd bolts toward the nearest pack; 9, nothing is explained, **stands**.

06's guesses: 8 by 6 zones **stands**. A zone the size of the zoo's first site: **overturned**, a quarter of it, so a
leg is a walk. A month about a minute: **stands loosely** (a first-timer's island month is about 2.5 minutes, sim).
One airstrip **stands**, the runway its upgrade. The sign of three counts with an arrow each: **overturned**: two
counts as heads with arrows, a red head for a hunter the herd cannot feed, no plants count.

## 18. The decisions that are yours, for the owner to overturn

1. The first zone, its airstrip, control room and lodge stand at the landing, and the first act is dropping a crate.
2. A zone is a quarter of the zoo's site, 360 by 240 m at night, so the night walks.
3. The switch raises the track and a lodge, and shows each setting's pay before the click.
4. One herd and one pack a zone; the keep is the one number the player sets.
5. Asks of 30, 100 and 200 guests in beds; the council counted from the landing, the others from the lease.
6. The rating's parts, the guests' share at each rating, and the breakout bill falling to nothing at 7.
7. The Ice Age asked only after a raptor safari or the hunter's raptor, and cut at its Nth part.
8. The hunter's ladder ends at the T. rex; a safari player meets the T. rex through the underwriters.
9. Attention in seconds, the zoo's count carried in the crates, and the eldest of a herd or pack able to lead.
10. Repairs: the leader's zone always, the top zone of each setting, 3 of 5, one fewer over 25 minutes.
11. Rule 18, the wound that turns the pack and its zone, at 05's 1.6 rounds a raptor until people's hit rates are
    measured.
12. Racks only at the player's own stations and armouries.
13. Pens hold at 7; a zone's pairs stay home at 6.
14. The truce breaks only at a full shelter's door and the town's edge.
15. Six in ten pairs follow a run for the town; the strip shut two months after.
16. Egg prices rise 2% a month.
17. "DinoTopia" stays his decision; it appears nowhere in this design.

## 19. Build order

Each step ends in a check that can fail and in a publish playable from its first screen to its last. The six rounds
live today stay the game until step 7. The night as built (05 and the test parks) stays playable at every step.

1. **The island's core as pure functions**: zones, prices, the herd's step, guests, the rating and its bill, the
   letters, the count of attention, in `src/core/island/`, from the sim's rules. Check: a table tool prints section
   6's three herd cases to the head and section 10's ladder with its best inside 3 to 7, and fails otherwise. Publish:
   the six rounds, unchanged.
2. **Prebuilt islands at the cut on today's site**: 2 by 2 zones of 360 by 240 m is the 720 by 480 m site the generator
   takes now. 05's rules with rule 18 and 05's racks, the leader and its zone, the pens' states, behind the test door.
   Check: the night bot runs 15 to 25 minutes on 20 prebuilt islands, and the leader's zone is on every route.
   Publish: the six rounds; the test door gains "an island at the cut".
3. **People's hit rates.** Two cold strangers play the prebuilt islands. Their hits a shot set the racks, between 0.8
   and 1.6 rounds a raptor. Check: their men lost sit in 05's 1 to 2 on a first night. Publish: as step 2.
4. **A night level past one site**: the site's size out of the constants, a nearest-cell search that does not scan
   every cell, the walk graph; islands of 5 to 7 sites. Check: on 20 scripted islands at the cut every animal placed
   is one the island owns, every job and the town are reachable, and the bot's minutes sit within a fifth of section
   20's rows. Publish: as step 2, with full-size islands at the test door.
5. **The island screen, locked only**: the map, the landing with its first zone standing, taking zones, crates as
   pens, the council's letter, the bridge, the month to move. Check: a scripted follower meets the council by month
   4 through the screen's own clicks on 15 seeds of 20; the words check passes. Publish: the six rounds; a test entry
   starts on the island.
6. **Open land**: the switch with its pay, herds, the sign with heads, arrows and the keep, fields, the rating chip,
   its card and the "+N" pieces, the stable, the Tourist Board. Check: the herd cases to the head through the screen's
   state, and the prototype's storyboard (section 21) played by two cold strangers who allocate, stock and change a
   zone's setting with no instructions. Publish: as step 5.
7. **Hunts, the hunter, the restaurant, the T. rex, the underwriters, the Ice Age zone, the cut, and the night over
   the island from the save's count.** Check: all six scripted players reach the cut through the screen within
   section 20's rows, and today's surprise checks pass. **Here the island replaces rounds 4 to 6.** The day before,
   a player meets the six rounds as live, the Ice Age on the site, the cut and the night on one site. The day after,
   the same zoo, the clock and the choice of month, then the island to the cut and the night over it.
8. **The morning on the island and building on after it**; the open park deleted. Check: the morning's frames after
   the plane and after the town. Publish: the whole game.
9. **The art** replaces the placeholders. Check: the art job's own.

## 20. The simulation

`round-5/synthesis/sim.mjs` plays these rules from the landing to the cut on 20 seeds for six players, then the night
with `../research/night/island.mjs` (the tour, the fights, the town) and `../research/night/proxy.mjs` (05's targets).
Its table, as printed:

```
  -- the herd
  prey first, then raptors, held by the sign                             pack 10-12 from month 8, prey 20+       met: 49/12 53/12 58/12 62/12 66/12
  raptors first                                                          pack under half in 2 months             met: 0/6 0/3 10/1 13/1 17/1
  a pack left alone                                                      peak 24+, then 6 or fewer in 12 months  met: peak 43 at month 10, low 5
  in play: seeds with a crash (pack halved from 8+)                      readers few; neglect many               7/20 | 0/20 | 1/20 | 20/20 | 20/20 | 0/20
  -- the economy and the security rating
  money at the landing $M (moved at month)                               report                                  60 (7) | 151 (12) | 131 (12) | 60 (7) | 34 (4) | 60 (7)
  first two zones 4+ zones from town                                     18/20+                                  20/20 | 20/20 | 20/20 | 20/20 | 20/20 | 20/20
  earned a month at months 3, 6, 12 ($M)                                 rises from cheap land                   6,10,55 | 10,33,75 | 9,26,51 | 6,25,36 | 5,8,30 | 8,19,28
  zone-months locked/tours/roam/hunt %                                   each 5%+ (optimiser)                    40/45/6/10 | 33/38/14/15 | 41/43/4/12 | 32/41/16/11 | 43/44/6/7 | 35/0/44/21
  best setting by land, one zone steady                                  each of four best somewhere             grass safari: tours; forest: hunt; scrub: tours; grass, triceratops: roam; by the town, the zoo's pens: locked
  income %: tours/roam/locked/hunt/kitchen/sales/quest                   tours largest, 35-70%                   56/1/23/11/0/4/0 | 44/9/25/21/0/2/0 | 49/0/26/18/0/5/0 | 63/10/25/0/0/0/0 | 63/1/31/0/0/0/0 | 0/42/22/21/0/0/14
  rating of zones with animals at the cut [10th-90th]                    the aim: 3 (careful 7)                  4 [3-5] | 4 [3-5] | 6 [2-7] | 4 [3-5] | 4 [2-5] | 4 [3-5]
  one safari: ratings with most guests; most $ less build                inside 3-7                              guests 4-6; money 4-6; at 0: 35% of the guests
  letters met first time (council-Board-underwriters)                    follower 12-16 of 20 each               19-16-20 | 20-19-20 | 20-0-20 | 19-19-14 | 19-10-20 | 20-0-20
  hunter: seeds he came; his steps paid                                  the no-safari player meets him          0; 0 | 0; 0 | 0; 0 | 0; 0 | 0; 0 | 20; 4
  cut: month [range]; by part/bell                                       months 12-24; by part                   15 [13-19] 20/0 | 13 [12-14] 20/0 | 15 [15-15] 20/0 | 15 [12-22] 14/6 | 17.5 [14-20] 20/0 | 19 [19-19] 20/0
  -- the night as a tour
  zones built; K of M; seeds a part fewer; % attention route/wake        repairs where the time went             5; 3/4; 7; 63/21 | 5; 3/4; 4; 62/22 | 4; 2/3; 3; 56/22 | 5; 3/4; 8; 49/25 | 5; 2/4; 4; 59/24 | 6; 2/5; 17; 48/20
  leader's zone on both routes; top zone on sk route                     20/20; most                             20/20; 20/20 | 20/20; 19/20 | 20/20; 19/20 | 20/20; 16/20 | 20/20; 20/20 | 20/20; 20/20
  settings of the sk route's repairs, commonest                          follows the time spent                  tt:6 | thr:5 | th:10 | th:4 | tt:8 | hr:16
  night minutes, skilled [10th-90th]                                     15-25                                   20.8 [15.3-23.7] | 20.9 [18.2-24.2] | 18 [14.2-22.4] | 21.6 [17.9-25.2] | 18.9 [14.5-24.4] | 18.4 [15.6-23.9]
  night minutes, first-timer [10th-90th]                                 15-25                                   21.5 [15.6-26.1] | 21.4 [18.5-25] | 18.3 [14.4-24.2] | 22.9 [18.6-27] | 19.9 [14.8-27] | 18.7 [15.9-24.2]
  -- the animals at the cut
  raptors wild + penned                                                  20-34                                   24+6 | 18+6 | 16+6 | 11+6 | 17+6 | 8+6
  seeds with 20-34 raptors                                               18/20 (neglect: say)                    18/20 | 20/20 | 19/20 | 6/20 | 14/20 | 2/20
  leader: commonest (seeds); a zoo animal; an eldest                     the most-tended lead                    veloc 20; 3; 17 | veloc 20; 20; 0 | veloc 20; 19; 1 | veloc 11; 14; 5 | veloc 18; 11; 9 | veloc 19; 0; 20
  pens at night held/den/out                                             all three seen                          0/3/6 | 0/2/6 | 4/0/2 | 0/2/7 | 0/3/6 | 0/2/5
  -- the two fights: ft rounds left/men/lost of 100; sk rounds left/men
  05: one hit one raptor, racks 1.6 a raptor                             ft 0-3 left, 1-2 men, 20; sk 4-, 0-1    3.9/0.3/1; 9.2/0 | 3.3/0.4/1; 9.2/0 | 4.1/0.1/0; 10.1/0 | 4.1/0.2/0; 10.7/0 | 4.6/0.3/0; 9.2/0 | 4.1/0.1/0; 10.3/0
  rule 26: a wound turns the pack, racks 1.6                             same                                    6.6/0.9/3; 9.7/0 | 6.1/0.8/2; 9.9/0 | 8.3/0.1/0; 10.7/0 | 8/0.1/0; 10.6/0 | 6.6/0.2/0; 10/0 | 8.1/0.1/0; 11.6/0
  rule 26, racks 0.8 a raptor                                            same                                    2.8/2/11; 8.9/0 | 2.5/1.6/7; 8.5/0 | 1.6/0.7/2; 5.2/0 | 1.9/1.5/6; 6.7/0 | 2/1.5/6; 7.1/0 | 1.6/0.7/2; 4.8/0
    ft hitting 0.3: 05, racks 1.6                                        same                                    0/3.7/32; 9.2/0 | 0/3.2/25; 9.2/0 | 0/1.1/4; 10.1/0 | 0/2.7/19; 10.7/0 | 0/2.9/22; 9.2/0 | 2/2.1/12; 10.3/0
    ft hitting 0.3: rule 26, racks 1.6                                   same                                    4.4/2/11; 9.7/0 | 3.5/1.8/9; 9.9/0 | 4.3/0.5/1; 10.7/0 | 4.6/1.2/4; 10.6/0 | 4.4/1.3/5; 10/0 | 4.3/0.5/1; 11.6/0
    ft hitting 0.3: rule 26, racks 0.8                                   same                                    0/6.1/64; 8.9/0 | 0/4.8/47; 8.5/0 | 0/2.1/12; 5.2/0 | 0/4.4/42; 6.7/0 | 0/4.4/42; 7.1/0 | 0/2.1/12; 4.8/0
  proxy, 05's targets: ft lost/sk lost; ft men; met                      ft 20-, sk 5; ft 1-2                    1/0; 0.4; 5/9 | 0/0; 0.3; 4/9 | 0/0; 0.1; 5/9 | 0/0; 0.2; 4/9 | 0/0; 0.2; 5/9 | 0/0; 0.1; 5/9
  -- the run for the town
  km; ft min/men/lost; sk men/lost                                       deadlier than the tour                  2.5; 24/8.7/85; 0/0 | 2.5; 23/5.5/56; 0/0 | 2.5; 23/3.5/30; 0/0 | 2.5; 23/2.9/21; 0/0 | 2.5; 23/6.8/71; 0/0 | 2.5; 23/1.6/7; 0/0
  the morning after: strip shut, $M                                      more than a month                       138 | 149 | 109 | 87 | 61 | 89
  -- the day's length
  first-timer's minutes to the cut [range]                               60-100                                  70 [64-75] | 75 [70-76] | 72 [70-74] | 66 [63-70] | 68 [61-71] | 70 [68-71]
  seeds with 3+ months and no click (longest)                            none over 3                             0 (0) | 0 (0) | 0 (0) | 5 (5) | 0 (0) | 0 (0)
  night level in today's 600-cell sites                                  report                                  6.1 | 5.3 | 5.6 | 5.8 | 5.8 | 6.6
```

Columns: follower | optimiser | careful | neglecter | first-timer | no safari. "Rule 26" in the sim is this document's
rule 18 (C's number). The first-timer's day is the zoo's 24 minutes, the move, and the island (research: day.md and
data/README.md for the zoo; the island's minutes a click and a new thing are guesses).

**What the simulation made me change.**
- The Tourist Board's ask rose from A's 95 to 100: with the landing standing and the switch raising the lodge, beds
  fill sooner, and at 95 the follower met it on 19 seeds of 20, past 04's 60 to 80%.
- E's rule that no two repairs touch was tried (`--spread`) and dropped: the nights ran no shorter, and the neglecter's
  route held less of its day's count. Repairs take the top zone of each setting instead.
- One part fewer while the round runs over 25 minutes was added: without it the player with no safari ran 27.1
  minutes skilled and 28.1 first-timer (median).
- Two rack rules were tried and dropped: racks that top the rifle up to six (`--topup`) lost a first-timer at a
  stranger's 0.3 up to 4.4 men and 42 nights of 100; racks of 0.8 a raptor lost up to 6.1 men and 64 nights. 05's
  1.6 stands with rule 18.
- A's crate count of 2 a star made a zoo animal lead on every seed; at 0.7 a star the zoo animal leads where the
  player keeps tending it (0 to 20 seeds of 20 by player).
- A crash is now counted as a pack at half its peak; A counted a halving inside one month, which the step never makes.

**What is not shown, said plainly.**
- The skilled player keeps 9.7 to 11.6 rounds (05's target: 4 or fewer), and a first-timer at the fitted 0.53 loses
  0.1 to 0.9 men (target 1 to 2). The night is easy for good shots until step 3 sets the racks.
- The proxy meets 4 or 5 of 05's 9 targets on every island (the shared research proxy, calibrated on 05's park).
- Islands with 20 to 34 raptors: 6 of 20 for the neglecter, 14 for the first-timer, 2 for the player with no safari.
- The first-timer's night runs past 25 minutes at the 90th percentile on four players' islands (25.0 to 27.0).
- A velociraptor leads on every player's islands, so no plant-eater leads and no posse walks in the sim.
- The neglecter's island has stretches of 5 months with no click on 5 seeds of 20.
- A stranger allocating, stocking and changing a zone is shown only by the next stage: a prototype and two cold
  strangers (step 6).

## 21. The zone, frame by frame

A stranger, no instructions, at month 3 with the Tourist Board's letter open. Words on screen are counted; the
assistant's lines (section 2) are apart and can be ignored.

1. **The map.** Our zone solid-edged; wild zones dashed, each with its ground drawn. Top bar: "$41M", "Month 3",
   "Tourist Board: 34 of 100 guests in beds by month 12" (13 words). Hover a wild zone: "Grass $4M" (2). Can go
   wrong: clicks the town: "TOO DEAR" (2); a zone not touching ours: "NOT NEXT TO OURS" (4).
2. **Taking it.** Click: the edge turns solid, money drops by $4M with the coin sound, and the switch appears on the
   zone, Locked lit: four icons with their words and each one's pay next month, "Locked $0M Tours $3M Roam $1M Hunt
   $0M" (8). Beside it the rating chip appears with its line: "Security 4" (2).
3. **The switch.** Click Tours: "$16M" on the cursor (1); the track is laid and a lodge rises. The chip turns to 2.
   Can go wrong: picks Hunt first. Nothing breaks; its pay read $0M before the click and the zone's guests stay 0
   until it holds animals.
4. **Stocking.** The animal bar: "Gallimimus 12 $12M" (3), "Velociraptor 6 $12M" (3), and the crates by name. Drop
   the gallimimus: they scatter, and the sign rises: twelve small heads and an arrow up (no words). The switch's Tours
   pay rises.
5. **Raptors too soon.** The stranger who drops raptors now sees the prey arrow turn down at once, raptor heads turn
   red, the chip fall to 0 and the zone's guests fall with it. The build bar's station shows "+3" (1). The crash line
   comes when the pack falls to half.
6. **Changing the setting later.** The switch again, its pay beside each: Tours to Hunt costs $1M; the track stays;
   the chip drops by one. Hunters arrive next month and the hunters' heads fall to the keep. "Keep 12 − +" (2 and two
   signs) sits on the sign, the 12 marked.

Words a stranger reads to take, set and stock a zone: 13 + 2 + 8 + 2 + 1 + 3 + 3 + 1 + 2 = 35 on screen. Where they
could go wrong: raptors before prey (the sign shows it within a month and the chip at once), hunt with nothing to
hunt (its pay read $0M), a zone not touching ours (refused with its reason).

## 22. The seventeen fixed points

1. "Zoo, then island": every item of his passage has a rule, a price, a picture or a line here (sections 3 to 9).
2. Gameplay over realism: a few numbers a zone, herds that double in a few months, a month about two and a half minutes.
3. A complete surprise: no day screen hints at a night; the threat meter lies as built; nothing counts to the cut,
   whose part N is hidden.
4. "There's way too much text": one new thing at a time, each line ignorable and at most 24 words but his own; one
   coined word (keep), said before it is shown.
5. "pile of stuff": one number from one party by a date, and every zone's switch shows what each choice pays.
6. 05 as amended: the rifle at the door, few rounds, one hit of the player's own, a man for a raptor, large animals
   stunned, the night adds no animal; a careful island is a little better off (its pairs stay home, its pens hold).
7. The bright look: the art list in section 16.
8. Naming: every crate, pen and herd's eldest keeps the name the player gave it, and names lead the night.
9. His assistant lines stay word for word: the zoo's three and the tower's untouched; his resorts line and the
   hunter's line as he wrote them.
10. Large and Colossal marks only: no new mark.
11. No `[...]` passage is designed for.
12. His corrections, every sentence: the move's choice (rule 11), the rating 0 to 10 with 3 to 7 best (rule 10,
    section 10), the night over the island with the town and repairs (section 11), the stable (section 5), shelters
    and escapes (section 11).
13. The tour and attention: repairs follow the day's count in seconds, the leader's zone always.
14. Lore is motive and never text: no line, card, log or name says why; every clever thing has a tell before it
    costs (section 12).
15. Night mechanics are open: rule 18 from his "Wounding them and not killing is a strat", "They’ll retreat quickly."
    and "would prefer easy prey".
16. The radio and the surgery: not designed or built.
17. "DinoTopia": his decision; not used here.

## 23. Where the judges disagreed, and what this document chose

- **The base.** Each judge ranked a different draft first. Chosen: A, the only draft never ranked below third (rank
  sum 10 against 16 or 17), with the grafts the judges agreed on.
- **The racks.** The engineer would keep 05's 1.6 rounds a raptor until people's hit rates are measured; the others
  would cut them to 0.6 or 0.8. Chosen: 1.6 with rule 18, because only that setting holds a first-timer within 0.5 to
  2 men at both a fitted 0.53 and a stranger's 0.3 (sim). Build step 3 measures hit rates and sets the racks then.
- **Rule 4's break.** The strangers would delete it; the cut would keep it at the town's edge only; the owner's judge,
  the builder and the engineer would keep it at a shelter's door. Chosen: both a full shelter's door and the town's
  edge, the only places people stand together on the island, after every head in sight turns, with the hiss settling
  in view.
- **Egg prices by the calendar.** The strangers would drop them. Chosen: kept at 2% a month, the only trace of rivals,
  shown as a price and never as text.
- **The floor.** The cut wanted D's hatchery; the builder rejected it. Chosen: A's gate on the Ice Age, because a
  hatchery is a building whose only job is the night. Its cost is printed: thin parks for the neglecter and the
  player with no safari.
- **The storm line.** The owner's judge and the cut wanted D's storm line as the day's reason for shelters; the
  engineer called it an extra. Chosen: the plain line "Guests like a way out. A shelter or an escape adds a point.",
  because storms are weather the game never shows.
- **The night's length.** The engineer wants it from the zone's size alone. Chosen: one part fewer while the round
  runs over 25 minutes, never a zone twice, because without it the player with no safari ran 27 minutes (sim).
- **The number.** The strangers' judge liked E's asks in money; the builder and the engineer rejected takings.
  Chosen: guests in beds a month, hunters in lodge beds counted.
- **The cut's click.** B's Nth of four zones against a hidden part N. Chosen: part N, moved by the ratings.
- **Zoo stars in the count.** The builder would carry them; the cut and the engineer would not. Chosen: the count is
  seconds, the zoo's carried in the crate at a third of A's weight, so a zoo animal leads only where it is still
  tended.
- **The level.** The cut and the engineer wanted B's tail, a fixed small island. Chosen: A's grid, with the first
  prebuilt islands on 2 by 2 zones, today's site, so the generator grows after people have played the night.

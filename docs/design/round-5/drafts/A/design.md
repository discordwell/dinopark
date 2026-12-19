# Seat A: 06 with numbers

Seat A, round 5, 2026-12-19, amended the same day to the owner's corrections. This draft starts from 06 as written. It takes 06 sections 5, 7 and 7a and the twelve decisions of its section 9 as given, puts a number on every guess, and changes only what `sim.mjs` forced. Run it from this folder with `node sim.mjs` (about 1 s; `--seeds 40` for more, `--show follower 3` for one game month by month, `--moves` for every month a player could move). Labels: **[his]** the owner's words; **[06]** a line 06 wrote; **[built]** the game as built (`research/data/numbers.json`); **[research]** a research file; **[guess]** mine; **[sim]** a guess the simulation set against a target, listed in section 20. A number with no label is measured by `sim.mjs` on 20 seeds a player.

**What the owner's corrections changed in this draft, and what they did not:**
1. The lease's conditions are gone from the island, and the control room's ring with them. Security is a 0 to 10 rating on each zone (section 10). By the sim's ladder, every rating from 3 to 7 beats every rating outside it, in guests and in money.
2. The night is played over the whole island (section 11). The player wakes at the control room, walks to one job in each of the zones the day counted most, and mends the wrecked airstrip beside the door. The other way out is a 2.5 km run for the town.
3. Exhibit animals are individuals: the three the player tended most lead the night, and every other pen is held, a den or empty (section 12). A hit turns its pair, and the racks hold fewer rounds.
4. The player chooses the month to move, from the lease to the clock's twelfth month. Each month of waiting buys about $12M and costs a month on the last two letters.
5. Riding needs a stable. Guest shelters and escapes are built zone by zone.
6. Untouched: the idea's day, the herd's arithmetic and its three cases, land and its prices, the four settings, the keep, the letters' parties and asks, the hunter, the Ice Age and the cut, and the zone of 15 by 10 cells. The zone's size stays for a new reason: a leg between two zones is a short walk.

## 1. The idea in one sentence

The island is 06 with numbers: wild zones bought cheap far from the one town and set locked, tours, roam or hunt, herds that grow by one line of arithmetic a month, a security rating on each zone that pays best from 3 to 7, and resort beds filled a month asked for by three letters, so that a raptor safari is the best money on the island and the night is an 18-minute walk through the zones the player tended most, past the animals they named, to mend the airstrip.

## 2. The island's first hour, for a first-timer

The first-timer arrives at minute 28: the zoo's three rounds took 24 [research: stranger N, day.md s.6] and the move 4. The rows below are seed 2 of `sim.mjs` section 4. This first-timer keeps a zoo's habits. It does what the last line said, misses "prey first" on odd seeds, builds security only to 3, and reads the sign only after a crash it saw (day.md s.6). It moved when the lease came, at month 7 of the clock. Words are counted as printed. The owner's lines are his, word for word.

| Island min | Month | On screen, and what the hand does | The assistant's line | Words |
|---|---|---|---|---|
| 0 | 0 | The island from above: 8 by 6 squares of wild land, the town's roofs at the east edge, the zoo's crates on a beach in the west. Top bar: money, the month, the letter's one line. | "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts." [his] | 39 |
| 0.5 | 0 | Each wild square shows its price on hover. The hand clicks the square under the crates. Its edge turns from dashed to solid. | "Each square of land is a zone. Click one to make it ours. Far from town it's cheap." | 18 |
| 1 | 0 | The letter's line fills: "Island council: 0 of 30 guests in beds by month 4" (11 words). | "The island council wants 30 guests a month sleeping here by month 4." | 13 |
| 2 | 1 | The build bar shows the airstrip. The hand lays it in our zone. | "Guests fly in. The airstrip goes first, on flat land." | 10 |
| 2.5 | 1 | The control room. It can be placed only in the airstrip's zone. | "The control room goes beside the airstrip." | 7 |
| 3 | 1 | The resort, 40 beds. | "Guests need beds. A resort sleeps 40, and guests stay near what they came to see." | 16 |
| 7 | 2 | The crates open into the bar as pens: the zoo's own animals, each with its name. The hand pens them in the first zone. Beds fill: 6, then 34 by month 4. | "The zoo's animals are still in their crates. Pen them here for now." | 13 |
| 11 | 4 | Month 4: 34 of 30, met. The next letter. Wild zones beside ours now show their land: grass, forest, scrub, beach, high land. | "The Tourist Board wants 95 guests by month 12. Pens won't do it. Let's open some land." | 17 |
| 12 | 5 | The hand clicks a second zone, then its setting chip: Locked, Tours, Roam, Hunt. | "A zone can be locked, toured by jeep, free to roam, or free to hunt. Tours pay best." | 18 |
| 12.5 | 5 | Tours is chosen and the track tool lights. The hand drags a track across. | "Jeeps need a track. Drag it across the zone." | 9 |
| 16 | 6 | The animal bar: a dozen gallimimus, $12M. Dropped on the zone, they scatter. The sign rises at the zone's corner: Plants 80, Prey 12 ↑6, Hunters 0. | "Prey first. A dozen gallimimus on grass will double in a few months. Then raptors." | 15 |
| 16.5 | 6 | (the sign, same moment) | "This sign counts what the land feeds, the prey and the hunters. Arrows show next month." | 16 |
| 17 | 6 | A chip beside the sign: "Security 2". Its guests' count reads lower than the zone next door. | "People want their dinosaur experiences to be safe. Every zone gets a security rating, 0 to 10. They're most comfortable between 3 and 7." [his words, cut to one line] | 24 |
| 18 | 7 | The build bar's station shows "+3". The hand places it; the chip reads 5. | "A security station lifts the rating most. Fences, shelters and escapes add a little." | 14 |
| 21 | 8-10 | Prey at 24: six raptors in the bar. As they land the chip drops to 3. | none: the chip says it | |
| 24 | 12 | 89 of 95: two more months. Month 13: 108, met. | "Close. They'll give us two more months." | 7 |
| 26 | 13 | The underwriters' letter. | "The underwriters want 200 guests by month 20. Guests on the drive keep asking for a T. rex." | 18 |
| 27 | 14 | A third zone set to hunt beside the safari. A click on its hunters' count: "Keep 8". | "Too many raptors eat out their prey, then starve. Set a keep: I'll sell the young above it." | 18 |
| 31.5 | 15 | A roam zone with five triceratops. The build bar shows the stable. | "A stable lets guests ride the big plant-eaters. Four or more, in a zone free to roam." | 17 |
| 35.5 | 17 | Beds reach the airstrip's 150 seats: the runway. Then the Ice Age. The high land glows faintly white. | "The Ice Age. Mammoths land in six months. Mark out their ground on the high land." | 16 |
| 39 | 18 | The hand marks the high zone part by part, as the built Ice Age's stakes [built: iceAge.ts]. | (the built lines for parts) | |
| 45 | 18 | The click on part 4 (N = 3 + 1 for this park's security) cuts to the night. | none | |

Who asks for what number by when: the island council, 30 beds filled a month by 4 months after the landing; the Tourist Board, 95 by 12 months after the lease; the underwriters, 200 by 20 months after the lease (rule 9). For a player who moves when the lease comes, these are island months 4, 12 and 20. One letter at a time, on the top bar, in one line.

## 3. Numbered rules

1. **The island** is 8 by 6 zones [06]. A zone is 15 by 10 cells [sim], a quarter of the zoo's 30 by 20 site, 360 by 240 m at the night's 24 m a cell [built]. The landing is in column 2, three quarters of the way from the town in column 8 [his: "3/4 of the way across the island"]. The airstrip and the control room both stand in the first zone [guess], so the night begins and ends there.
2. **Taking a zone** costs $4M plus $1.5M for each person bought out [guess]. People by distance in zones from the town: 400 in the town, 30 next to it, 10 two off, 3 three off, none beyond [guess]. So far land is $4M, three off $8.5M, two off $19M, next to the town $49M, the town $604M (his cheevo). Only a zone touching one of ours can be taken.
3. **Terrain** sets what a zone's plants feed (in small heads), its cover (prey the hunters cannot reach) and its view (a sightseer's share) [guess]: grass 80 / 4 / 1.0; forest 48 / 12 / 0.4 [sim]; scrub 32 / 6 / 0.7; beach 16 / 0 / 0.8; high land 24 / 8 / 1.2. A field of plants adds 16, costs $2M, ripens in 2 months, two a zone [guess].
4. **A zone holds** one herd of plant-eaters, one pack of hunters and any number of pens [guess]. Its setting is locked, tours, roam or hunt [his]. Changing a setting costs $1M [guess].
5. **The month's step** (section 6) runs in every zone not locked.
6. **Guests.** Sightseers a month from a zone = view x far-draw x (each kind's draw x its head, counting at most 12 of a kind) x the rating's share (rule 10) [guess]. Draw a head: gallimimus 1, stegosaurus 3, triceratops 3, diplodocus 6, dilophosaurus 3, velociraptor 5, T. rex 25 [guess; raptors high because "people pay a *lot* for safaris", his]. Far-draw by zones from the town: 1.2, 1.2, 1.1, 1.0, 0.9, then 0.8 [guess]. Penned animals draw 0.75 of the same loose [sim], times the pen's stars as at the zoo [built]. A zone with a resort and 3 or more pens draws 1.25 times [06, guess on the size].
7. **Beds, seats and fees.** A resort is $12M, upkeep $0.6M, 40 beds [guess]. Guests sleep only in a resort in their zone or next to it. The airstrip ($15M) lands 150 a month, the runway (+$20M) 400 [guess]. A guest pays $0.2M for the room [sim], plus $0.3M on tours, $0.1M on roam, $0.03M at pens [guess]. A roam zone with a stable ($10M, $0.4M a month) and 4 or more large plant-eaters adds $0.25M a guest for riding [sim]. Pens within 2 zones of the town also draw the town's day visitors, who need no bed and pay $0.3M at the gate [sim].
8. **The keep.** Each zone's pack may have a keep. Above it, each month, the young go to a hunt zone with room, then to the restaurant (6 a month, $0.8M small, $2M large) [guess], then are sold at half the egg price [built: MOVE.sellShare 0.5]. Egg prices: gallimimus $1M, raptor $2M, dilophosaurus $2.5M, stegosaurus $4M, triceratops $5M, diplodocus $8M, T. rex $30M, rising 2% a month of the calendar [06: rivals are text; 2% a guess].
9. **The letters.** The island council, 30 by 4 months after the landing; the Tourist Board, 95 by 12 months after the lease [sim]; the underwriters, 200 by 20 months after the lease [guess]. Short at the date: two more months and $10M once [built: BRIDGE, days read as months]. A letter stuck for three months gets the assistant's next idea (open some land) [sim]. Missed after the bridge: the next letter opens anyway.
10. **The security rating** of a zone, 0 to 10 [his]. It starts at the setting's base (locked 4, tours 2, roam 1, hunt 1). Loose hunters take 2 off, and 1 more for a pack over 12; a T. rex takes 2 off. A station adds 3 and a second adds 1; a fence 2 ($4M); a moat 3 ($10M); an armoury in the zone or touching it 1; a guest shelter 1 ($3M); a guest escape 1 ($6M); the control room 1 [guess]. Sightseers who come, by rating 0 to 10: 0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6 of the draw [guess, checked in section 10]. Under 3, with hunters loose, each point short costs $1M a month in incidents, half with a guest shelter [guess].
11. **The move.** The player chooses the month, from the lease (month 7 of the clock, or 4 for a player who paid lobbyists [built]) to month 12, when the clock forces it [his]. The zoo keeps earning while it waits [06 decision 4].
12. **The hunter** comes 3 months into the Tourist Board's letter if no zone is set to tours [guess]. He wants a raptor, then a dilophosaurus, a triceratops, a T. rex, and pays $8M, $12M, $20M, $50M on top of the kill [guess].
13. **Hunting.** A hunt zone's guests shoot its pack down to its keep, at most 6 a month plus 2 a step of the hunter's quest [guess]. A kill pays: gallimimus $0.5M, raptor $4M [sim], dilophosaurus $5M, stegosaurus $8M, triceratops $10M, T. rex $60M [guess].
14. **The Ice Age** is asked 3 months into the underwriters' letter, once a raptor safari of 6 or more has run 3 months or the hunter has had his raptor [06 s.7's floor; numbers guess]. Its zone goes on high land, marked out in 7 parts, at most 3 a month [built: ICE_AGE.parts, ADVISOR.partsADay]. The click on part N is the cut: N = 3 [built: ICE_AGE.wait] plus the median rating of the zones with hunters loose, divided by 2.5 and rounded, at most 4 [guess]. Else the cut comes at the last letter's bell.
15. **The night** (section 11). The player wakes at the control room's door with the rifle and six rounds [05 rule 1]. The airstrip is wrecked. Each of the M zones the day counted most holds one job, M at most 6, the leading animal's zone always among them; K = M − 2 jobs mend the plane from five zones up, M − 1 below [05 rule 7]. While a skilled walk would take under 15 minutes, one more job is needed in the next zone by the count; over 25, one fewer [sim]. Or the player runs for the town.
16. **The animals at night** (section 12). The open zones' packs come two to a pair [05 rule 12]. The three pens the day counted most lead and are out. Every other pen is held (rating 7 or more), a den (prey in the less-tended half with a raptor pack within one zone), or out [guess]. A hit near kills and a hit far wounds; either turns the pair away [guess]. Racks hold 0.6 rounds a raptor met, at least 7 on the night [sim].

## 4. Land

Land is the bootstrap. The first two zones are far from town on every seed and every player (20 of 20). The zoo brings $69M to $181M (median by player) [research: parks/*.json at the end of round 3, plus the zoo's takings for every month the player waits, or 4 months less $10M of lobbying; a day's takings read as a month, guess]. Far land at $4M a zone leaves most of that for building. By month 12 the island earns $23M to $76M a month; at month 3 it earns $4M to $6M. The march toward the town is slow in the first half: the nearest zone owned at the cut is 4 to 5.5 zones from the town (median). The town's neighbours ($49M) and the town ($604M) belong to the second half, after the morning (section 9).

Terrain, and what each is for:
- Grass feeds most and shows best. It is the safari's land.
- Forest hides prey and hides animals from sightseers. It is the hunters' land.
- Scrub is a poorer safari.
- Beach feeds little and shows well. It is the land for pens and resorts.
- High land is where the mammoths go. Two zones in the island's middle columns are high land.

## 5. A zone

A zone must be ours (rule 2). To earn, it needs a resort in it or next to it, and guests need the airstrip. Its four settings [his, "completely locked down, vehicle tours only, free to roam, free to hunt"]:

| Setting | Who comes | What they pay a month | What it does to the herd | Best (sim section 3a) |
|---|---|---|---|---|
| Locked | Sightseers at pens; the town's day visitors within 2 zones of it | room + $0.03M; $0.3M a day visitor | No step: pens do not breed | The zoo's pens two zones from the town: $17.4M against $14.7M roaming |
| Tours | Sightseers in jeeps on a track ($3M) | room + $0.3M | Steps; the keep sells the young | Grass with raptors and gallimimus: $33.4M, the most of any row |
| Roam | Sightseers on foot; riders with a stable | room + $0.1M, +$0.25M riding | Steps; hunters draw half | Triceratops on grass with a stable: $11.9M against $10.7M toured |
| Hunt | Hunters, who book beds first | room + the kill | Shot down to the keep | Forest with raptors: $9.1M against $7.6M toured |

Each zone also shows its **security rating** on a chip beside the sign (section 10). What raises it is built in the zone: a station, a fence, a moat, a guest shelter, a guest escape.

**The stable** [his: "Tame and ride does have a building, a dinosaur stable!"]: $10M, $0.4M a month, in a roam zone. With 4 or more large plant-eaters in the zone, guests ride, at $0.25M each. Its animals are named and counted as a pen's are (section 11).

**Single animals** [his, "can toggle individual dinos on/off"]: in a hunt zone each named animal has a tag, huntable or not. A single animal bought for the hunter (a dilophosaurus, a triceratops, a T. rex) is huntable when tagged. The tag is the only per-animal control.

**The small zoo and the resort beside it** [his, "maybe, like, a small zoo that's themed to go with the area"]: three pens or more and a resort in one zone draw 1.25 times [06]. The zoo's towers work in it as at the zoo. The zoo's animals arrive as crates, each with its name, its paint and its pen's stars, and are penned in the first zone; they never breed.

## 6. The herd

Three numbers a zone and one the player sets: **P** prey (plant-eaters), **R** hunters, **C** what the plants feed (terrain plus fields, divided by the prey's size: 1 for a gallimimus, 3 for a triceratops), and the **keep**. Cover **S** is the terrain's (rule 3). The month, by hand [guess, sim]:

- Born: if P ≤ C, half of P times (1 − P/C), rounded down. Hungry: if P > C, half of (P − C) die, rounded up.
- Eaten: each raptor eats one (a T. rex one large every two months), never below S.
- Fed raptors stay; each two fed have one young (half, rounded down, if 2 or more fed). Half of the unfed die.
- Then the keep: above it, the young leave the zone (rule 8).

Worked: grass with two fields, C = 112, S = 4. P 38, R 6: born = ⌊19 × 0.66⌋ = 12; eaten 6; fed 6, young 3. Next month P = 38 + 12 − 6 = 44, R = 9. Then 48 and 13; a keep of 12 sells one. A zone's births peak at C/8 a month, at P = C/2. So **a zone holds a pack of about one raptor for every 8 its plants feed**: 14 on grass with two fields, 10 on forest, 8 on scrub. A keep above that eats the prey down.

The three cases, prey/raptors at the start of each month (sim section 2; months 0 to 12, then 15, 18, 21, 24):

```
prey first, held at 12           10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/12 49/12 50/12 51/12 52/12 53/12 56/12 60/12 63/12 66/12
raptors first (prey at month 2)  0/6 0/3 10/1 13/1 17/1 22/1 28/1 36/1 44/1 52/1 60/1 66/1 70/1 76/1 76/1 76/1 76/1
prey first, pack left alone      10/0 14/0 20/0 28/0 38/6 44/9 48/13 48/19 42/28 27/42 14/43 10/31 8/21 7/7 7/5 7/5 7/5
```

Prey first works: the pack holds at 12 from month 7 and the prey never falls under 20. Raptors first starve to one in two months. A pack left alone peaks at 43 in month 10, is 7 by month 15 and 5 by month 18, with the prey eaten down to 7.

**The sign** [06: three counts and an arrow on each] stands at the zone's corner: Plants C, Prey P, Hunters R. Each arrow is next month's change by the same arithmetic, keep applied. It is a forecast, because a count's own last change warns too late [research: known.md]. A player who reads it sets a keep when the hunters' arrow points up and the prey's down, plants a field when the prey keeps falling below half of C, and lowers the keep by 2 if it still falls. The follower and the careful player play by these three rules; the optimiser sets its keeps at once.

**Plants**: a field adds 16 to what the land feeds, two a zone. **Hunts, the restaurant and sales** each take heads above the keep, in that order (rule 8). Sales and the restaurant are 0 to 5% of the money in the sim: they keep counts down more than they pay. Hunting is 11 to 21% for the three players whose hunt zones hold raptors.

## 7. Money and the objective

What pays, median share of all money from the landing to the cut: tours 44 to 65% for every player; pens 25 to 36%; hunting 11 to 21% for those who hunt; roam 0 to 8%; sales 0 to 5%. Per zone, the steady month of each setting on each land (sim section 3a; one zone rated 3 or more, its upkeep and three resorts paid, one resort by the town):

```
grass, raptors + gallimimus            locked    1.4   tours * 33.4   roam   16.3   hunt   21.7
forest, raptors + gallimimus           locked    1.4   tours    7.6   roam    4.0   hunt *  9.1
scrub, raptors + gallimimus            locked    1.4   tours *  8.1   roam    3.5   hunt    4.9
grass, triceratops and a stable        locked   -1.5   tours   10.7   roam * 11.9   hunt   -3.5
two zones from the town, the zoo's pens locked * 17.4   tours   13.3   roam   14.7   hunt   -2.3
```

Upkeep a month [guess]: a zone $0.3M, the airstrip $1M, a resort $0.6M, a station $0.4M [built], an armoury $0.4M, a track $0.2M, a restaurant $0.3M, a pen $0.1M, a stable $0.4M, a guest shelter $0.1M, a guest escape $0.2M.

**The objective** is one number by a date from one named party [06 decision 5]: resort beds filled a month, the island's guests being "upscale" [his]. Three letters (rule 9). The follower meets the council first time on 19 of 20 seeds and the Tourist Board on 15 of 20 (04 s.9's 60 to 80%). The underwriters' letter is met, or still open when the Ice Age cut comes, on 16 to 20 of 20: the cut ends the half inside it.

**When to move** (rule 11; `node sim.mjs --moves`). The follower who moves at the lease lands with $95M and meets the Tourist Board first time on 15 of 20 seeds. Each month it waits adds about $12M, and the Tourist Board's date comes a month sooner on the island: at month 10 it lands with $130M and meets it first time on 5; at month 12 with $154M and on none. By the cut the money a month is the same ($59M to $62M). So waiting buys a richer start and costs the letters' slack. The careful player waits to month 12; the optimiser tries every month and also picks 12 (it lands with $181M and misses the Tourist Board's first date on every seed). A first-timer who paid lobbyists lands at month 4 with $69M.

**A player who is behind** gets two more months and $10M once, the bridge as built. The cheapest ways up are the ones the assistant names: more beds when beds are full, a runway when seats are, a second safari when beds stand empty, a station when a zone's rating is under 3. The neglecting player, who never sets a keep, still meets the first two letters (19 and 20 of 20) on pens and young packs; its safaris then eat their prey down.

## 8. The hunter's quest

He comes if the player has not set a zone to tours 3 months into the Tourist Board's letter. He says his line [his, word for word]: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge." (21 words). The assistant: "He'll start smaller. Set a zone to hunt and give him a raptor." (13). Each step needs a hunt zone: a raptor from its pack, then a single dilophosaurus, triceratops and T. rex, each bought and tagged huntable. He pays $8M, $12M, $20M, $50M on top of each kill, and each step adds 2 hunters a month (his friends). His lodge is the hunt zone's lodge, and at night its rack is the island's fullest. A player who offers safaris never meets him; the underwriters' guests ask for a T. rex on the drive instead, so both paths meet the tyrannosaur. In the sim no scripted player meets the hunter on 20 seeds: the assistant's "Tours pay best" sends every one of them to tours within three months of the Tourist Board's letter. The quest is kept for a player who ignores that line, and the Ice Age's gate accepts his raptor (rule 14).

## 9. Where the first half's later parts land

**The Dinosaur Parks Act** stays at the zoo with its checks [06 decision 1]. On the island none of it binds [his: "you aren't required to follow security regulations!"]. Its stations, fences, moats and armouries come back as what raises a zone's rating (section 10), and its shelter comes back as the guests' shelter.

**The Ice Age and the cut.** As built, moved onto a zone: the letter, then seven parts marked one beside another, the cut at part N = 3 to 7, with nothing on screen showing N. The cut came by part on 20 of 20 seeds for four players and 16 of 20 for the neglect player, at month 15 to 18 (median by player); the rest came at the bell. No player can predict the part: N rises with ratings the player raised for guests.

**The morning after** is as built (mending, the lost named at their stations, the bell moved two months on), on the island. A player who reached the plane finds the airstrip mended. A player who ran for the town finds it as they left it: a month with no flights and $5M for each job undone, $50M to $90M in all (median by player). After it the player goes on building the same island: the letters are done, the mammoths land on the high zone, and the town's neighbours and the town itself are the goals left. The open park after the bell is deleted; the island is the open park.

## 10. Security on the island

His words are rule 10's source: the advisor "will tell you that people want their dinosaur experiences to be safe and provide a 0-10 Security Rating for each zone; he'll say that people will be most comfortable between 3 and 7 (this is accurate and has gameplay consequences)". The chip shows the same number the game uses. The advisor says it once, at the first zone with animals loose (section 2).

**What raises it** (rule 10): the setting's base, less what runs loose, plus what is built. A safari of raptors on tours starts at 0 (2 − 2). One station makes it 3. A station and a fence make it 5. Add a guest shelter and an escape for 7. A moat and a second station take it to 10. A locked zone of pens with the control room starts at 5.

**What guests do**, by rating, on one grass raptor safari with its pack held at 12 (sim section 3b; guests a month, and money a month less what the security cost spread over 24 months):

| Rating | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Guests | 20 | 32 | 46 | 55 | 58 | 58 | 58 | 55 | 46 | 40 | 35 |
| $M less the build | 13.5 | 21.1 | 28.3 | 33.1 | 34.3 | 34.4 | 34.1 | 32.3 | 27.2 | 25.1 | 21.0 |

- **Under 3**, guests stay away: a zone at 0 draws 35% of its best. Each point under 3 costs $1M a month in incidents where hunters run loose, half with a guest shelter.
- **From 3 to 7**, guests come in full or nearly: 95% at 3 and 7, all of them from 4 to 6. Every rating inside the band beats every rating outside it, in guests (55 or more against 46 or fewer) and in money after the build (32.3 or more against 28.3 or fewer). So his "this is accurate" holds by the sim's own numbers.
- **Over 7**, the walls and guns fill every view and fewer come: 80% at 8, 60% at 10.

What the scripted players do: four of them aim at 3 and sit at 4 at the cut (10th to 90th: 1 to 5); the careful player aims at 7 and sits at 7 (2 to 8).

**What the rating does at night**, and nothing else does it:
- A pen in a zone rated 7 or more holds its animal, unless that animal leads (section 12).
- Guests alive: 8% a point of their zone's rating, plus 25% for a guest shelter and 25% for an escape, at most 95% [guess]. The careful player's guests live at 70%; the others' at 28 to 45% [his: "If you have high security you can let your guests survive mostly"].
- The cut's N rises with the median rating of the hunters' zones (rule 14), so the animals wait longer on a well-kept island (04 section 8).

## 11. The night on the island

**His:** "Night plays out all over the island. You are allowed to run for the town; generally you will want to head to the airstrip. It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces you to go to your secondary zones and complete objectives there)."

**Where the player wakes.** At the control room's door in the first zone, with the rifle and six rounds by the map [05 rule 1]. The map shows the island, the K jobs inked in blue, the plane on the strip, and the town's lights far to the east.

**The airstrip and what it lacks.** The plane sits on the strip beside the control room, overrun. What it lacks is drawn on it as 05's sockets, K of them. Each socket is filled by a job in a zone the player built, by what that zone has: the gate of the leading animal's pen, a part from the stable's workshop, fuel from the hunt zone's lodge, a part from the tour zone's jeep shed, power at a resort. Each job is 05's one act, hold E [05 rule 6]. The last socket sounds the siren [05 rule 11], and the plane's door is 05's shelter door.

**The count of attention**, kept where no screen shows it [his: "dinosaurs that you put more attention on become more important"]:
- Each exhibit animal starts with 2 for each star of its pen at the zoo (its crate carries them). It gains 1 for each click on it or its pen: naming, painting, moving, a tower on it, a look [guess]. The T. rex gains 1 for each click on its armoury. The sim counts the stars, the click that pens the animal and the armoury's clicks; other clicks on one animal are not simulated.
- Each zone gains 1 for each click in it, and the month's busiest zone gains 1 more.

**The repairs.** M is the six zones (or fewer) with the most count. The leading animal's zone is always among them, and its job is at that animal's pen [his: "you will have to enter their cage to access something"]. K = M − 2 from five zones up and M − 1 below [05 rule 7]. While a skilled walk of the jobs would take under 15 minutes, the next zone by the count gets a job and one more is needed, up to 5; over 25 minutes, one fewer is needed, down to 2 [sim].

What the sim shows (section 20): M is 4 or 5 by player, K is 3, and the zones the skilled route mends held 68 to 84% of the day's count. The route's settings follow where the player spent time: tours, hunt and the zoo for the follower and the optimiser; tours twice and the zoo for the careful player; the zoo, tours and hunt for the neglect player and the first-timer. On seed 2 the first-timer is offered the zoo (32% of the count), two tour zones (29% and 15%), the roam zone (14%) and the hunt zone (10%), and walks the zoo, the second tour zone and the roam zone and back.

**Distance, and how the night stays 15 to 25 minutes.** The player walks; there is no vehicle at night. The all-in pace is 1.4 m/s for a skilled player and 1.33 for a first-timer, a job costs 240 m inside its zone, and a leg is the straight line between zone centres times 1.15 [research: island.md]. A zone of 360 by 240 m puts two zones' centres 240 to 430 m apart. With the airstrip and the door in the same zone, the walk is a loop of three to five legs. Measured: skilled 17.2 to 18.5 minutes (median by player; 90th percentile 23.4 at most); first-timer 17.6 to 19.3 (90th percentile 24.5 at most).

**The level** is the built zones, the wild zones touching them and the strip to the town: 5 to 5.8 of today's 600-cell sites (median by player). The generator, the band's search and the walk graph must grow to it (section 19, step 2).

**The town is the other way out.** From the door it is 2.5 km across land nobody built on (median). No job is needed. When the player heads for it, half the island's free pairs come to stand on the road, seen first on its ridges [his: "they will do things to make it hard for you to escape"]. Measured: a first-timer takes 22.5 to 23.6 minutes and loses 2.9 to 7.4 men and 21 to 76 nights of 100; a skilled player loses none. The night ends at the town's gate, with the shapes that followed standing at the edge of its lights. The morning costs a month with no flights and $5M a job undone (section 9).

**Guest shelters and escapes.** A shelter is lit and shut; its guests are seen at the windows and live. An escape is a boat or a jeep stand by the zone's edge; at night it is empty, and the guests who reached it live. Neither is on the player's way: guests are where the resorts are. Packs that are feeding on guests stay at the resorts and are not met on the walk, so losing guests never makes the night easier.

## 12. The animals at night

None of this is shown in words. No line, card, log or name tells the player why the animals act as they do [his: "there will never be an explanation or loredump the game doesn't need it"]. Each rule below is something the player sees.

**The wild ones** [his: "wild dinosaurs are where your interchangeable enemies are drawn from"] are the open zones' packs at the cut, two to a pair. Measured at the cut: 11 to 23 wild raptors (median by player) and 6 in the zoo's pens. A repair zone's pairs stand half near its job [guess]; the rest stay in their zone. On the legs between zones, the player meets packs at the island's density.

**The exhibit animals** [his: "Exhibit dinosaurs are individual and are also the ones who are mostly coordinating things"] are every pen's animals and the stable's, each with its name and paint. The three with the most count lead. The first is 05's big one, whatever its size. The other two patrol between their pens and the jobs. A plant-eater leader walks with a posse: a pair of wild raptors that keeps to it [his: "you can always give them a posse"]. Measured: the leader is one of the zoo's animals on 20 of 20 seeds for every player, most often a diplodocus (9 to 20 seeds of 20), with a posse on 15 to 20 seeds. The two that patrol are a stegosaurus and a dilophosaurus for the follower, the neglect player and the first-timer, and a velociraptor with a stegosaurus or a triceratops for the optimiser and the careful player.

**A pen at night is in one of three states**, and each reads from outside:
- **Out** (breached from inside): the earth dug under the wall, the gate bent outward, the pen empty, and tracks going out. Its animal goes in and out of it. Every leader is out, and so is any pen not held or a den.
- **Den** (breached from outside): the fence bent inward, a carcass, and raptors lying in it, feeding or at rest. Feeding animals are busy: the player can pass them in view. The first time the player sees one, the character says "Something got in there." (4 words) [his: "your character will comment on it the first time they see it"]. A den is prey in the less-tended half, with a raptor pack within one zone.
- **Held**: the animal inside, pacing. It stays. A pen holds in a zone rated 7 or more, unless its animal leads.

Measured, held / den / out: careful 3 / 0 / 3; the others 0 / 2 or 3 / 6 or 7. A player who keeps security at 3 to 5 meets no held pen; a careful one meets no den.

**A hit, and what it does** (06 7a item 4, bettered). A raptor that comes stands in view and then leaps [05 rule 2]. A hit in the leap's last moment, near, kills. A hit before it, farther off, wounds. Any hit turns the pair: both break off, and the hurt one limps. A pair that turned keeps its distance from then on, in view, watching from farther off. A pair killed to the last is replaced on that ground by a pair from the wild that has not learned. The first time the player kills both of a pair, the character says "Maybe I should leave one alive." [his]. The racks hold 0.6 rounds a raptor met, at least 7 on the night [sim].

Against 05's one hit, one raptor, with the count of rounds (sim, three fights on each player's route; first-timer median):
- **One hit, one raptor at rule 12's rounds** (1.6 a raptor, at least 14; 18 to 29 on the night): 1.1 to 2.2 men lost, 4.6 to 7 rounds left, 4 to 13 nights lost of 100, and a bad tail of 13 to 75 at the 90th percentile.
- **A hit turns the pair, same rounds**: 0.1 to 0.2 men, 8.3 to 9.7 rounds left, 0 nights lost of 100 (median). It is too easy: the night has no shortage.
- **A hit turns the pair, racks at 0.6 a raptor** (8 to 11 rounds on the night): 0.6 to 1.5 men, 0 to 0.9 rounds left, 1 to 7 nights lost, a tail of 9 to 39.

So the turn rule with the racks cut makes the better fight with few rounds. It uses under half the rounds of the kill rule. The first-timer ends with 0 to 3 rounds on every player's island, as 05 wants; its men lost, 0.6 to 1.5, sit at or just under 05's 1 to 2; and its bad tail is shorter. A skilled player ends with 4.7 to 7.4 rounds and loses no man.

**Each clever thing is shown before it costs** [his: "if the player doesn't see it it doesn't matter"]:
- A pair that tails the player is eyes on a ridge that keep pace, for at least 4 s before it comes [guess].
- A pair that learned is the limping one, watching from farther off.
- The guard on the town road is shapes on its ridges, seen from the road's start.
- A den shows its carcass from the fence.
- A herd that bolts (below) is the warning that a pack is coming from where the herd ran.
- An ambush hisses before the leap [05 rule 4's hiss].

**The plant-eaters** [his: "just because they are herbivores does not mean that they are not in on it"] are the island's eyes. A herd that sees the player bolts toward the nearest pack, and that pack comes back the way the herd ran, 10 s later [guess]. Large ones hold their ground and charge, are stunned and never killed [05 rule 9]. A plant-eater that leads brings its posse.

**05's rule 4 becomes "people together"** [06 7a item 7]. The night's other people are a man of the detail at a station and guests in a shelter. A player who stands within 10 m of another person outside a lit station for 8 s [guess] brings every pack in earshot. At 4 s every animal in sight rises and hisses: the warning is shown first. 05's hiss for lingering in one animal's sight stays as that animal's warning: it rises, shadows and hisses, and settles when the player backs off. It no longer breaks the truce.

**05's twelve rules on the island:**
- **Stand:** 1 the rifle at the door (the control room's); 3 a man for a raptor; 5 noise; 6 jobs; 7 K of M (M − 1 under five zones); 9 large animals hold their ground; 10 stations; 11 the siren (at the plane).
- **Change:** 2 one hit, one raptor (a near hit kills, a far hit wounds, every hit turns the pair); 4 the truce (people together, above); 8 the big one (the animal the day counted most, with two that patrol and a posse for a plant-eater); 12 the band (jobs by the day's count, the island's own animals where they stand, racks at 0.6 a raptor).
- **Go:** none whole. Rule 12's "three tenths of the way to a middle" goes, because the walk goes to the zones.

## 13. What each built thing is at night

| Built by day | In the dark |
|---|---|
| The first zone: airstrip, control room, the zoo's pens | The door, the rifle and six rounds; the plane on the strip, its K sockets; the zoo's pens in their states; the leader's pen holds a job |
| A zone's small zoo | Its pens in their states; a job at its most-tended pen when the zone is offered |
| Tours, the track | The track is the lit way through the herd; the jeep shed holds a part; the zone's pairs, half near the job |
| Roam | Lit guest paths; plant-eaters used to people, which bolt toward the nearest pack when they see the player |
| Hunt, the lodge | The lodge's rack and its fuel; animals that have been shot at |
| Stable | Its animals in their stalls, in a pen's three states; its workshop holds a part |
| Security station | Lit, nothing attacks inside; its rack at 0.6 rounds a raptor; a man waits there if the cut cut him off [05 rules 3, 10] |
| Fence, moat | Part of the zone's rating: at 7 or more its pens hold |
| Armoury | The heavy gun and a shell a visit [05 rule 10] |
| Guest shelter | Lit and shut, faces at the windows; standing at its door with them draws every pack in earshot |
| Guest escape | An empty boat or jeep stand; its guests live |
| Resort | Lit ground; power for a socket; the guests not sheltered, and the packs feeding there |
| A field of plants | Tall cover, slow ground |
| A herd of large plant-eaters | Holds its ground; stunned, never killed [05 rule 9] |
| Herds left to breed | The count at the cut, whatever it came to |
| The security rating | Pens hold at 7 or more; guests live at 8% a point and more with a shelter or escape |
| Wild land | Not built on: the town road crosses it, and the guard's pairs stand on its ridges |
| The town | The far way out, 2.5 km, no job; its lights on the horizon |
| The threat meter | Reads as it always did |

**The night adds nothing** [06 decision 8]. Every animal met was on the island at the cut.

## 14. The floor

The floor is 06's: the Ice Age is never asked until a raptor safari of 6 or more has run 3 months or the hunter has had his raptor (rule 14). So every player who reaches the Ice Age owns a pack for reasons of the day. Raptors on the island at the cut, wild plus penned (median): follower 23 + 6, optimiser 18 + 6, careful 16 + 6, neglect 11 + 6, first-timer 20 + 6. Parks with 20 to 34: 16, 20, 20, 8 and 17 of 20.

A player who opens no safari and never feeds the hunter meets the bell (20 months after the lease, or 22 with the bridge) with the zoo's six penned raptors: a thin night, which the night does not fill. The neglect player shows the thin case on a smaller scale. It puts raptors in with the first dozen prey, its safaris eat the prey down to the cover and sit at about 5 raptors each, and 8 of 20 parks hold 20 or more. Its night still runs 18 minutes, its first-timer still runs dry under the turn rule (0 rounds left), and the proxy finds it inside 5 of 9 targets.

## 15. How it is taught

The order is section 2's: zone, letter, airstrip, control room, resort and beds, pens, the next letter, the four settings, track, prey first, the sign, the rating, station, the bridge, the underwriters, the hunt zone and keep, the stable, runway, Ice Age.

Lines met only by some players:
- The crash: "They ate every gallimimus, then starved. Watch the arrows on the sign." (12 words), after a pack halves.
- The field: "Plant a field and the land feeds more. It grows in two months." (13), when prey first falls with the pack held.
- Roam: "Free to roam: guests walk among the plant-eaters. Give them a stable and they'll ride." (15), at the first roam setting.
- Shelters and escapes: "Guests like a way out. A shelter or an escape adds a point." (13), at the first zone under 3 that already has a station.
- Over 7: "Guests can see too many guns here. They come for dinosaurs." (11), the first time a zone goes over 7.
- The gate: "Pens this close to town get day visitors. They need no bed." (12), at the first pen within 2 zones of the town.
- The restaurant: "Dinosaur on the menu. It serves six a month from above your keep." (13), at a keep's first sale.
- The hunter (section 8).

The longest lines are the owner's own, 39 and 21 words, and the rating's line in his words, 24. Every other is 18 or under. The night has two lines, both his: "Something got in there." at the first den and "Maybe I should leave one alive." at the first pair killed whole.

Words this design shows, and where each is first said: **zone** (the first click, its line); **Locked, Tours, Roam, Hunt** (the chip, with its line); **security rating** (his word; the chip, with the advisor's line); **track**, **security station**, **fence**, **moat**, **shelter**, **escape**, **stable**, **armoury**, **runway**, **resort**, **beds**, **field**, **sign** (each in its line at first use, or on its button where it is a plain word); **keep** (the only coined word, at the first keep). The sim's own words (count, draw, N, stake, den, leader, posse, held) never reach the screen.

## 16. Kept, reworked, deleted; new art

- Kept: the Act's sections as checks at the zoo; the advisor's line and the letters' parties; the bridge; the Ice Age's parts and N; the cut by part and at the bell; the morning after; R149's own animals along the way; the threat meter; the size marks; names and paint for animals; 05's rules as section 12 lists them.
- Reworked: rounds 4 to 6 become the island's three letters (the Ministry's licence becomes the lease, which ends the zoo; the Tourist Board stays, asking beds; the underwriters stay, asking beds). The Ice Age moves from a staked square to the high zone. 05's shelter door becomes the plane's door. The band's choice of jobs becomes the day's count. `FbGround` becomes the zone's herd and pack. Test entries: scripted islands at the cut replace the three late test parks.
- Deleted: the parcels and their columns (`ROUNDS[].maxX`, `BRIDGE.columns`); the headline's scene ask (scenes are the zoo's towers per 06); the open park after the bell; `addedRaptors05` and `LATE_PARK`'s added grounds; `freeGrounds`' placement on a site; the night on one 600-cell site; my first draft's control room's ring and the lease's conditions on the island.
- New art (from the art job): the island from above with zone edges (dashed wild, solid ours); wild ground for grass, forest, scrub, beach and high land (steppe exists); the town's houses and its lights at night; the airstrip, the runway and a plane with sockets; a resort; a jeep, its track and its shed; the hunt zone's lodge; a stable with stalls and a workshop; a guest shelter; a guest escape (a boat or jeep stand); a fence and a moat on a zone's edge; the sign with three counts and arrows; the rating chip, 0 to 10; a field of plants; gallimimus herds; the setting chip's four icons; the huntable tag; a restaurant; the hunter; a pen dug out from inside, a pen broken in with a carcass, a held pen; a limping raptor.

## 17. 06's decisions marked mine, one by one

Section 9's twelve:
1. The zoo is 04's first three rounds, and the Act lives there: **stands** (the island takes the zoo's end as input).
2. The threat meter stays all game and never warns: **stands**.
3. Two towers sharing one animal lose nothing: **stands** (the zoo's; towers in a small zoo follow it).
4. Staying at the zoo after the lease earns the island's starting money: **stands**, with numbers: about $12M a month, against a month of the last two letters' time (section 7).
5. The island's number is resort beds filled a month: **stands**: 30, 95 and 200.
6. The attack at the click that allocates the Ice Age zone: **stands**, with N from the ratings (rule 14).
7. The airstrip's repairs are 05's jobs in built zones, picked by time spent: **stands**, with one job a zone, the leading animal's zone always in, and more jobs while the walk is short (section 11).
8. The night adds nothing, even on a thin park: **stands** (section 14).
9. A hit that does not kill turns the animal and its pack: **stands, bettered**: distance decides wound or kill, and the racks fall to 0.6 a raptor, because at rule 12's rounds the turn rule leaves a first-timer 8 to 10 rounds and nothing to fear.
10. The truce is drawn by people standing together: **stands**, with 10 m and 8 s, and the hiss kept as one animal's warning.
11. The radio and the operation are not built now: **stands**.
12. Rivals are text: **stands**, egg prices up 2% a month.

Section 7's four items: the airstrip wrecked, its lacks mended in built zones: **stands**. The tour: **stands**. The town: **stands**, its cost measured (section 11); the ending is a picture and carries no text. A zone at night is its day setting: **stands** (section 13). Item 6, distance: settled by small zones and a loop from the first zone. The vehicles at night are not needed.

06's guesses: 8 by 6 zones **stands**. A zone the size of the zoo's first site: **overturned**, a quarter of it, so a leg is a walk. A month about a minute: **stands loosely**: a first-timer's island month averages 2.5 minutes. One airstrip **stands** (the runway is its upgrade). The sign of three counts with an arrow each **stands**, the arrow a forecast.

Section 7a's nine rules of thumb (his side's turning of the lore):
1. Two kinds of enemy: **stands**, with numbers (section 12).
2. Attention becomes importance: **bettered**: the count is defined, the top three pens lead, and the leader's pen always holds a job, because "you will have to enter their cage" then happens on every night.
3. Three states: **bettered** with the rule for which pen gets which, because the first sim made every zoo plant-eater a den and no island showed the other two.
4. They do not want a fight: **bettered** as decision 9 above.
5. Seen or it did not happen: **stands**, with a tell for each thing (section 12).
6. Staff are the target and guests are food: **bettered**: packs feeding on guests stay at the resorts, because if eaten guests cleared the player's way, low security would pay at night against his "high security ... survive mostly".
7. People together draw all: **stands** (decision 10).
8. Plant-eaters are in on it: **bettered**: a herd bolts toward the nearest pack and the pack comes the way it ran, because "wreck, block and hold ground" gave the player nothing to read as being in on it.
9. Nothing is explained: **stands**; the night's only words are his two lines.

## 18. My decisions, for the owner to overturn

1. A zone is a quarter of the zoo's site, 360 by 240 m at night, so the night walks.
2. The airstrip and the control room stand in the first zone, so the night is a loop.
3. One herd and one pack a zone; the keep is the one number the player sets on a herd.
4. The assistant's "Tours pay best" at the first setting.
5. Pens draw three quarters of the same animal loose; day visitors from the town pay at pens within two zones of it.
6. Asks of 30, 95 and 200 beds: the council counted from the landing, the others from the lease.
7. The Ice Age asked only after a raptor safari or the hunter's raptor.
8. The hunter's ladder ends at the T. rex; a safari player meets the T. rex through the underwriters.
9. The first zone is never high land or beach, and a grass zone touches it.
10. The rating's parts and the share of guests at each rating (rule 10).
11. One job a zone in the six zones the day counted most, the leader's always among them, more jobs while the walk is under 15 minutes.
12. The three pens the day counted most lead; the others are held, a den or out by rating and count.
13. A near hit kills and a far hit wounds; every hit turns the pair; racks at 0.6 a raptor.
14. People together: 10 m and 8 s, outside a lit station.
15. Plant-eater herds bolt toward the nearest pack.
16. Half the island's free pairs guard the town road; the morning after the town costs a month and $5M a job.
17. Guests alive: 8% a rating point, 25% for a shelter, 25% for an escape, at most 95%.

## 19. Build order

Each step ends in a check that can fail and a game playable from its first screen to its last.

1. **The island's core as data**: zones, prices, the herd's step, guests, the rating, letters, the count of attention, in `src/core/island/`, from this sim's rules. Check: `tools/island-table.ts` prints this table's day rows and fails outside the targets. Game: the six rounds, unchanged.
2. **A night level from an island**: the generator, the band's search and the walk graph take the built zones, their wild ring and the town strip, 5 to 6 of today's sites. Check: on 20 scripted islands at the cut, every animal placed is one the island owns, every job and the town are reachable, and the band meets the proxy's targets on the real levels. Game: unchanged; the test door gains "an island at the cut".
3. **The night's rules on the island**: jobs by the count, the leader and its posse, the pens' states, a hit that turns, racks at 0.6, people together, the herds that bolt, the town road. Check: the scripted player's minutes, men and rounds on the real levels within a fifth of section 20's rows. Game: an island at the cut plays to the plane or the town.
4. **The island screen, locked only**: the map, taking zones, the airstrip, the control room, resorts, the crates as pens, the council's letter, the bridge, the month to move. Check: a scripted follower meets the council by month 4 through the screen's own clicks on 15 of 20 seeds; the words check passes. Game: the six rounds; a test entry starts on the island with money.
5. **Open land**: settings, the track, herds, the sign, fields, the rating chip and what raises it, the stable, the keep, the Tourist Board. Check: the three herd cases reproduce section 6 to the head; section 10's ladder reproduces; the storyboard's stranger test (section 21) with one stranger. Game: as step 4.
6. **Hunts, the hunter, the restaurant, the T. rex, the underwriters, the Ice Age zone and the cut.** Check: all five scripted players to the cut through the screen, each row of section 20; the surprise checks of today. **Here the island replaces rounds 4 to 6.** The day before, a player meets the six rounds as live, the Ice Age on the site, the cut and the night on the old site. The day after, the same zoo, the move's clock and the choice of month, then the island to the cut and the night over it.
7. **The morning on the island and building on after it**; the open park deleted. Check: the morning's lines on the island's first morning frame, after the plane and after the town.
8. **The art pieces** replace the placeholders. Check: the art job's own.

The night comes before the island's screens because it is the riskiest part (a level 5 to 6 times today's) and because prebuilt islands at the cut, the owner's standing request, let it be played first.

## 20. The simulation

`sim.mjs` plays the rules above from the landing to the cut for five scripted players on 20 seeds, then plays the night over the island with `research/night/island.mjs` (the tour, the fights, the town) and `research/night/proxy.mjs` (05's targets on the route). The players:
- the follower does what the assistant says, reads the sign, and builds security to 3 (a station, a fence, a shelter);
- the optimiser makes 6 clicks a month, puts safaris first, sets keeps at once, builds to 3, and tries every move month;
- the careful player makes 3 a month, waits for money, moves at month 12, and builds to 7 (stations, a fence, a shelter, an escape, a moat);
- the neglect player never sets a keep or plants, and puts raptors in with the prey;
- the first-timer makes 3 a month, lobbies on odd seeds, misses "prey first" on odd seeds, builds only a station, and reads the sign only after a crash.

Each starts from its own park at the end of round 3 (`research/parks/`); the neglect player and the first-timer start from the follower's. Minutes are a model [guess, against research]: 0.3 a month, 0.35 a click, 1.2 a new thing, plus the research's lost minutes (3 on a crash, 2 on the keep and the stakes, 1.5 on the first station). The table as printed, follower / optimiser / careful / neglect / first-timer:

```
herd: prey first, then raptors, held by the sign                                            pack 10-12 from month 8, prey never under 20             met: 49/12 53/12 58/12 62/12 66/12
herd: raptors first                                                                         pack under half its start in 2 months                    met: 0/6 0/3 10/1 13/1 17/1
herd: a pack left alone                                                                     peak 2x the held pack, then 6 or fewer within 12 months  met: peak 43 at month 10, low 5
move: month of the clock moved on; money at the landing $M, median                          a choice from the lease (4 or 7) to 12                   7; 95 / 12; 181 / 12; 166 / 7; 95 / 4; 69
land: first two zones far from town (4+ zones off)                                          18/20 or more                                            20/20 / 20/20 / 20/20 / 20/20 / 20/20
land: earned a month at months 3, 6, 12, median $M                                          rises from the cheap land                                5, 8, 41 / 5, 10, 76 / 6, 9, 23 / 5, 16, 34 / 4, 7, 30
land: nearest zone to town owned at the cut, median zones off                               nearer than the first two                                5 / 5 / 4 / 4.5 / 5.5
settings: zone-months locked/tours/roam/hunt, %                                             each 5% or more for the optimiser                        43/43/4/10 ; 34/37/13/15 ; 49/39/0/12 ; 35/42/12/11 ; 44/43/5/8
income, median %: tours/roam/locked/hunt/kitchen/sales/quest                                tours largest, 35-70%                                    54/0/28/11/0/5/0 ; 44/8/25/21/0/2/0 ; 49/0/31/14/0/4/0 ; 65/8/26/0/0/0/0 ; 62/1/36/0/0/0/0
security: rating of zones with animals at the cut, median [10th-90th]                       the player's aim: 3 (7 careful)                          4 [1-5] / 4 [3-5] / 7 [2-8] / 4 [2-5] / 4 [1-5]
security: one safari, ratings with the most guests; the most $ less security                inside 3-7 (section 3b)                                  guests 4-6; money 4-6; under 3: 35% of the guests
letters met first time (council/Tourist Board/underwriters*), of seeds                      follower 60-80% each (04 s.9)                            19-15-20 / 20-0-20 / 20-0-20 / 19-20-16 / 19-7-20
cut: month from the landing, median [range]; by part/bell                                   months 12-24; by part 15/20+                             17 [14-19] 20/0 / 15 [14-16] 20/0 / 15 [15-15] 20/0 / 15 [12-22] 16/4 / 18 [16-19] 20/0
animals at the cut: raptors wild + exhibit, median                                          20-34 on the island                                      23+6 / 18+6 / 16+6 / 11+6 / 20+6
parks with 20-34 raptors                                                                    18/20 (neglect: say what happens)                        16/20 / 20/20 / 20/20 / 8/20 / 17/20
leaders: commonest leader (seeds); a zoo animal; with a posse; commonest two who patrol     the most-tended animals lead                             diplo 9; 20; 16; stego+dilop / diplo 20; 20; 20; veloc+stego / diplo 20; 20; 20; veloc+trice / diplo 9; 20; 16; stego+dilop / diplo 9; 20; 15; stego+dilop
exhibits at night: held / den / out, median                                                 all three seen                                           0/2/6 / 0/2/6 / 3/0/3 / 0/2/7 / 0/3/6
tour: zones built; K of M; % of the day's attention in the zones the skilled route repairs  M the most-tended zones                                  4; 3 of 4; 80 / 5; 3 of 5; 69 / 3; 3 of 4; 84 / 5; 3 of 5; 68 / 5; 3 of 5; 74
tour: settings of the skilled route's repairs, commonest                                    follows the time spent                                   thz:7 / thz:9 / ttz:8 / zth:9 / zth:9
night minutes, skilled, median [10th-90th]                                                  15-25                                                    18.5 [17.4-22.4] / 17.5 [16.8-23.4] / 17.2 [15.8-20.1] / 18 [16.8-22.9] / 18.1 [17.3-22.2]
night minutes, first-timer, median [10th-90th]                                              15-25                                                    19.3 [17.9-22.9] / 18.2 [17.2-23.8] / 17.6 [16.2-24.5] / 18.5 [17.7-23.4] / 18.6 [17.8-23.3]
night: pairs met by the first-timer; rounds on the night, rule 12 / at 0.6 a raptor         report                                                   9; 29/11 / 9; 18/11 / 8; 24/10 / 7; 22/8 / 9; 24/11
fight, 05 one hit one raptor: ft shots/left/men/lost [90th]; sk shots/left/men              ft 0-3 left, 1-2 men, 20 lost; sk 4 or fewer left, 0-1   21/7/1.2/5 [21]; 9/8.3/0 / 18/4.6/1.3/5 [75]; 9/7.4/0 / 16/7/2.2/13 [34]; 7/9.2/0 / 16/6/1.1/4 [13]; 7/12/0 / 18/5.3/1.9/10 [56]; 7/9.7/0
fight, 7a item 4: a hit turns the pack: ft shots/left/men/lost [90th]; sk shots/left/men    ft 0-3 left, 1-2 men, 20 lost; sk 4 or fewer left, 0-1   11/9.5/0.2/0 [0]; 5/10.1/0 / 10/8.3/0.2/0 [39]; 4/9.7/0 / 10/9.7/0.1/0 [1]; 4/10.6/0 / 9/9.5/0.1/0 [0]; 3/12/0 / 11/9.3/0.2/0 [1]; 4/11.3/0
fight, turn, racks at 0.6 a raptor: ft shots/left/men/lost [90th]; sk shots/left/men        ft 0-3 left, 1-2 men, 20 lost; sk 4 or fewer left, 0-1   11/0/0.8/2 [12]; 5/7.4/0 / 10/0.1/0.7/2 [39]; 4/7.1/0 / 8/0.9/1.5/7 [12]; 4/6.3/0 / 8/0/0.6/1 [9]; 3/4.7/0 / 10/0/1/3 [32]; 4/5.7/0
proxy (05's targets on the route): ft lost of 100 / sk lost; ft men; met                    ft 20 or fewer, sk 5; ft 1-2                             1/0; 0.4; 5/9 / 1/0; 0.4; 5/9 / 0/0; 0.3; 5/9 / 0/0; 0.2; 5/9 / 0/0; 0.3; 5/9
town (turn, 6 rounds, the road guarded): km; ft min/men/lost; sk men/lost                   longer or deadlier than the tour                         2.5; 23.6/7.4/76; 0/0 / 2.5; 22.8/4.2/39; 0/0 / 2.5; 23.1/3.5/30; 0/0 / 2.5; 22.5/2.9/21; 0/0 / 2.5; 23.2/5.5/56; 0/0
town: what the morning costs, $M (a month unflown + repairs)                                more than a month's takings                              77 / 90 / 65 / 59 / 50
guests alive at night, median %                                                             most where security is high                              32 / 45 / 70 / 34 / 28
night level, in today's 600-cell sites, median                                              report (the generator)                                   5.6 / 5.3 / 5 / 5.8 / 5.3
length: first-timer minutes to the cut (zoo 24 + move + island)                             60-100                                                   72 [69.4-80.4] / 80.8 [76.1-84] / 73.9 [73.5-75.7] / 67.4 [64.2-72.2] / 67.8 [63-73.1]
sag: island stretches of 3+ months with no click, of seeds                                  none longer than 3 months                                0 (longest 0) / 0 (longest 0) / 0 (longest 0) / 4 (longest 4) / 0 (longest 0)
* the underwriters: met, or still open when the Ice Age cut came. Route letters: z the main zoo, t tours, r roam, h hunt, l locked.
```

**Read against what the round must show.**
- The herd: all three cases met.
- The economy: far land bootstraps (20 of 20; money a month rises from $4M to $6M at month 3 to $23M to $76M at month 12). Each setting is best on one row of section 7. Tours are the largest income for every player (44 to 65%) and never the only one. The rating: 3 to 7 is truly the best band (section 10).
- The tour: the jobs go where the day's count was, 68 to 84% of it on the skilled route; the settings follow; the night runs 17 to 19 minutes (median), every 90th percentile under 25.
- The animals at the cut: 17 to 29 raptors (median); a zoo animal leads on every seed; all three pen states appear, held only on the careful player's islands.
- The two fights: the turn rule with racks at 0.6 is the better fight with few rounds (section 12).
- The town: longer than the tour for everyone, deadlier for the first-timer, and $50M to $90M in the morning.
- The day: a first-timer's whole first half runs 63 to 84 minutes. The neglect player alone sags (4 seeds of 4 months).

**Misses, said plainly.**
- A skilled player ends the night with 4.7 to 7.4 rounds; 05 wants 4 or fewer. Fewer rounds would cost the first-timer more than 2 men. Under the turn rule a skilled player fires 3 to 5 shots a night; measured players fired 6 to 12.
- The follower has 16 of 20 parks in 20 to 34 raptors (target 18), with four parks over 34; the neglect player has 8 of 20 (section 14).
- The proxy meets 5 of 9 targets on every player. It measures one walk on 05's park, and its men target is the one the turn rule meets instead.
- The level is 5 to 5.8 of today's sites; this is the build's largest new piece (section 19).

**What the simulation made me change**, the first draft's first and then this amendment's:
1. The zone: 06's zone the size of the zoo's site gives a night of 5,400 cells; a quarter of the site keeps it walkable.
2. The room $0.1M to $0.2M: cash never rose above the arrival.
3. The raptor's kill $2.5M to $4M: hunting was best nowhere.
4. A hunt zone keeps its own keep: hunt zones held 0 raptors at the cut.
5. Two fields with the first herd: the follower's safari stuck at the low balance, a pack of 6 to 8.
6. Pens at 0.75 of the same loose: pens were most of the money. His: "having people fly out to see a dino zoo is going to get old."
7. The gate $0.03M to $0.3M and forest's view 0.5 to 0.4: locked and hunt were best nowhere.
8. The Tourist Board 100 to 95: the follower met it first time on 8 of 20.
9. A grass zone touching the landing: some seeds had no grass within reach of the first zone.
10. One job a zone: with jobs spread over six places and repeats allowed, the skilled route stayed in two zones and toured nothing.
11. More jobs while the walk is under 15 minutes, fewer over 25: with K = M − 2 on three or four built zones the careful player's night ran 10.1 minutes (2.9 to 18).
12. The station's rack before the zone's pairs, and the door's pair first: under one hit, one raptor the zoo's six penned raptors next to the door ran the first-timer dry (3.6 men, 30 nights lost of 100).
13. Dens only for the less-tended prey with a pack near: every zoo plant-eater had become a den, and no island showed the other states.
14. Letters: dated on the calendar, they were free (the follower met all 20-20-20) and the island sagged 8 to 10 months; dated all from the lease, a player forced to move at 12 could never meet the council. So the council counts from the landing and the others from the lease.
15. A stuck letter brings the assistant's next idea: the follower sat at 29 of 30 on one seed for the whole council letter.
16. The riding fee $0.2M to $0.25M: the stable's upkeep had cost roam its best row (10.5 against 10.7 toured).
17. Half the free pairs guard the town road: unguarded, the town was safer than the tour (first-timer 0.1 to 0.5 men).
18. Racks at 0.6 rounds a raptor under the turn rule: at 0.8 the first-timer ended with 2.4 to 3.1 rounds and 0.1 to 0.3 men; at 1.6, with 8.3 to 9.7 rounds.
19. The optimiser picks its move month by cash plus six months of earning; by cash alone it always waited, and by letters alone it never did.

## 21. The zone, frame by frame

A stranger, no instructions, at month 5 with the Tourist Board's letter open. Words on screen counted, the assistant's line apart (section 2).

1. **The map.** Our two zones solid-edged; wild zones dashed, each with a terrain picture. Top bar: "$71M", "Month 5", "Tourist Board: 34 of 95 guests in beds by month 12" (14 words in all). Hover on a wild zone: "Grass $4M" (2). Can go wrong: clicks the town. Refusal on the cursor: "TOO DEAR" (2). Clicks a zone not touching ours: "NOT NEXT TO OURS" (4).
2. **Taking it.** Click: the edge turns solid, money drops by $4M with the usual coin sound, and a chip appears on the zone: a padlock and "Locked" (1). Beside it the rating chip: "Security 4" (2). The line (18) has said what a zone is.
3. **The chip.** Click it: four icons with their words, "Locked Tours Roam Hunt" (4), the price "$1M" (1). The assistant's line on the settings (18). Can go wrong: picks Hunt first. Nothing breaks; the zone's guests read 0 until it holds animals to hunt.
4. **Tours.** The track tool lights on the bar: "Track $3M" (2). The line (9). Drag across: a dirt line with a jeep on it. The rating chip turns to 2 as the setting changes. Can go wrong: leaves without a track. The zone's corner shows "0 guests" (2), and the line repeats once at the next month.
5. **Stocking.** The animal bar: each kind with its count and price, "Gallimimus 12 $12M" (3), "Velociraptor 6 $12M" (3), and the zoo's crates by name. Drop the gallimimus: they scatter. The sign rises: "Plants 80", "Prey 12 ↑6", "Hunters 0" (7, counting the numbers). The lines on prey first (15), the sign (16) and the rating (24).
6. **Raptors too soon.** The stranger who drops raptors now sees the prey arrow turn down at once, the rating chip fall to 0 and its guests' count fall with it, and the hunters' arrow turn down two months later. The station's button shows "+3"; the crash line comes when the pack halves (12).
7. **Changing the setting later.** The chip again: Tours to Hunt costs $1M; the track stays; the rating chip drops by one (a hunt zone's base is lower), unless it was already 0; hunters arrive the next month and the hunters' count drops to the keep. A keep appears on a click of the hunters' count: "Keep 12 − +" (2 and two signs).

Words a stranger reads to take, set and stock a zone: 14 + 2 + 1 + 2 + 4 + 1 + 2 + 3 + 3 + 7 = 39 on screen, and six assistant lines of 18, 18, 9, 15, 16 and 24 words that can be ignored. Where they could go wrong: raptors before prey (the sign shows it within a month, and the rating at once), no track (0 guests), hunt with nothing to hunt. Each shows as a count on the zone.

## Doubts

- The share of guests at each rating is a guess written to match his "most comfortable between 3 and 7". The sim shows only that the band also wins in money once security's cost is paid; whether players feel the drop at 8 is untested.
- The night level is 5 to 5.8 of today's sites. The generator, the band's search and the walk graph all take one site today. This is the biggest new build.
- `island.mjs`'s pace and pack densities are fitted on invented islands and four strangers' walks. Packs met on the legs between zones are a guess there and here.
- A skilled player keeps 4.7 to 7.4 rounds and fires 3 to 5 shots a night. The night may feel too quiet for a skilled player.
- The town costs a skilled player no man and no lost night. For a skilled player it is a money choice; only the first-timer feels the guard.
- Held pens appear only on the careful player's islands. A player who keeps the band 3 to 7 never sees one.
- A zoo animal leads on every seed. The island's own animals never lead in the first half, because the zoo's stars start the count. That may be right ("your sort of first island is your main zoo", his), or it may starve the island's zones of their own named animals.
- Waiting to month 12 is the money-best move for the optimiser; the Tourist Board's date is the only cost, and the bridge softens it.
- The proxy is calibrated to 05's park; on an island walk of 1.5 to 2.5 km its answer is untested.
- The minutes are a model built on four strangers' accounts; the island has never been played.
- No scripted player meets the hunter: the quest is designed and never simulated past its first step.
- Money piles late: the optimiser holds $308M at the cut (median, moving at month 12) with nothing in the first half to spend it on but the town's neighbours.
- The sim's first-timer ignores the keep's line until a crash. Stranger G "acted on the man's sentences", so a real first-timer may set the keep; the sim shows the worse case.

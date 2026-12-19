# Seat A: 06 with numbers

Seat A, round 5, 2026-12-19. This draft starts from 06 as written. It takes 06 section 5, section 7 and the eleven decisions as given, puts a number on every guess, and changes only what `sim.mjs` forced. Run it from this folder with `node sim.mjs` (about 0.2 s; `--seeds 40` for more, `--show follower 3` for one game month by month). Labels: **[his]** the owner's words; **[06]** a number or line 06 wrote; **[built]** the game as built (`research/data/numbers.json`); **[research]** a research file; **[guess]** mine; **[sim]** a guess the simulation set against a target, listed in section 17.

## 1. The idea in one sentence

The island is 06 with numbers: wild zones bought cheap far from the one town and set locked, tours, roam or hunt, herds that grow by one line of arithmetic a month, and resort beds filled a month asked for by three letters, so that a raptor safari is the best money on the island and every park holds 20 to 34 raptors inside its control room's ring when the Ice Age zone is marked out.

## 2. The island's first hour, for a first-timer

The first-timer arrives at minute 28 (the zoo's three rounds took 24 [research: stranger N, day.md s.6] and the move 4). The rows below are seed 2 of `sim.mjs` section 4, a first-timer who keeps a zoo's habits: does what the last line said, misses "prey first" on odd seeds and reads the sign only after a crash it saw (day.md s.6). Words are counted as printed; the owner's lines are his, word for word.

| Island min | Month | On screen, and what the hand does | The assistant's line | Words |
|---|---|---|---|---|
| 0 | 0 | The island from above: 8 by 6 squares of wild land, the town's roofs at the east edge, the zoo's crates on a beach in the west. Top bar: money, the month, the letter's one line. | "now that you have a remote space, you can expand to the dinosaur megazoo of your dreams--unfortuantely, it simply isn't going to draw in the same crowd. So you're going to need to go upscale. And that means... resorts." [his] | 39 |
| 0.5 | 0 | Each wild square shows its price on hover. The hand clicks the square under the crates. Its edge turns from dashed to solid. | "Each square of land is a zone. Click one to make it ours. Far from town it's cheap." | 18 |
| 1 | 0 | The letter's line fills: "Island council: 0 of 30 guests in beds by month 4" (11 words). | "The island council wants 30 guests a month sleeping here by month 4." | 13 |
| 2 | 1 | The build bar shows the airstrip. The hand lays it in our zone. | "Guests fly in. The airstrip goes first, on flat land." | 10 |
| 3 | 1 | The control room. When placed, a ring is drawn round its zone and the eight beside it. | "The lease wants a control room. Raptors may only run loose inside its ring." | 14 |
| 4 | 1 | The resort, 40 beds. | "Guests need beds. A resort sleeps 40, and guests stay near what they came to see." | 16 |
| 7 | 2 | The crates open into the bar as pens, the zoo's own animals with their names. The hand pens them in the first zone. Beds fill: 6, then 29 by month 4. | "The zoo's animals are still in their crates. Pen them here for now." | 13 |
| 11 | 4-5 | Month 4: 29 of 30. The council gives two more months and $10M [built: the bridge]. Month 5: 34, met. | "Close. They'll give us two more months." | 7 |
| 12 | 5 | The next letter. Wild zones beside ours now show their land: grass, forest, scrub, beach, high land. | "The Tourist Board wants 95 guests by month 12. Pens won't do it. Let's open some land." | 17 |
| 12.5 | 6 | The hand clicks a second zone, then its setting chip: Locked, Tours, Roam, Hunt. | "A zone can be locked, toured by jeep, free to roam, or free to hunt. Tours pay best." | 18 |
| 13 | 6 | Tours is chosen; the track tool lights. The hand drags a track across. | "Jeeps need a track. Drag it across the zone." | 9 |
| 16 | 7 | The animal bar: a dozen gallimimus, $12M. Dropped on the zone, they scatter. The sign rises at the zone's corner: Plants 80, Prey 12 ↑6, Hunters 0. | "Prey first. A dozen gallimimus on grass will double in a few months. Then raptors." | 15 |
| 16.5 | 7 | (the sign, same moment) | "This sign counts what the land feeds, the prey and the hunters. Arrows show next month." | 16 |
| 19 | 10 | Prey at 24: six raptors in the bar. The zone's edge turns striped red until a security station stands; its guests read 0. | "Raptors on a tour need a security station in their zone. The lease says so." | 15 |
| 23 | 12 | 92 of 95: two more months. Month 14: 122, met. | "Close. They'll give us two more months." | 7 |
| 27 | 15 | The underwriters' letter. | "The underwriters want 200 guests by month 20. Guests on the drive keep asking for a T. rex." | 18 |
| 27.5 | 15 | A third zone set to hunt, beside the safari. | "Hunters pay to shoot what we have too many of. Set a zone to hunt beside the safari." | 18 |
| 28 | 15 | The hand clicks the hunt zone's hunters' count and a keep appears: "Keep 8". In the safari the pack is past 12 and the prey arrow points down; this first-timer leaves the safari without a keep (section 17). | "Too many raptors eat out their prey, then starve. Set a keep: I'll sell the young above it." | 18 |
| 31.5 | 16 | The T. rex is refused until an armoury stands inside the ring. | "A T. rex needs an armoury inside the control room's ring. The lease wants it." | 15 |
| 35 | 18 | Beds reach the airstrip's 150 seats: the runway. Then the Ice Age. The high land glows faintly white. | "The Ice Age. Mammoths land in six months. Mark out their ground on the high land." | 16 |
| 38 | 19 | The hand marks the high zone, part by part, as the built Ice Age's stakes [built: iceAge.ts]. | (the built lines for parts) | |
| 45 | 20 | The click on part 5 (N = 3 + 2 for this park's security) cuts to the night. | none | |

Who asks for what number by when: the island council 30 beds filled a month by month 4; the Tourist Board 95 by month 12; the underwriters 200 by month 20 (rule 9). One letter at a time, on the top bar, in one line.

## 3. Numbered rules

1. **The island** is 8 by 6 zones [06]. A zone is 15 by 10 cells [sim], a quarter of the zoo's 30 by 20 site, 360 by 240 m at the night's 24 m a cell [built]. The landing is in column 2, three quarters of the way from the town in column 8 [his: "3/4 of the way across the island"].
2. **Taking a zone** costs $4M plus $1.5M for each person bought out [guess]. People by distance in zones from the town: 400 in the town, 30 next to it, 10 two off, 3 three off, none beyond [guess]. So far land is $4M, three off $8.5M, two off $19M, next to the town $49M, the town $604M (his cheevo). Only a zone touching one of ours can be taken.
3. **Terrain** sets what a zone's plants feed (in small heads), its cover (prey the hunters cannot reach) and its view (a sightseer's share) [guess]: grass 80 / 4 / 1.0; forest 48 / 12 / 0.4 [sim]; scrub 32 / 6 / 0.7; beach 16 / 0 / 0.8; high land 24 / 8 / 1.2. A field of plants adds 16, costs $2M, ripens in 2 months, two a zone [guess].
4. **A zone holds** one herd of plant-eaters, one pack of hunters and any number of pens [guess]. Its setting is locked, tours, roam or hunt [his]. Changing a setting costs $1M [guess].
5. **The month's step** (section 6) runs in every zone not locked.
6. **Guests.** Sightseers a month from a zone = view x far-draw x (each kind's draw x its head, counting at most 12 of a kind) [guess]. Draw a head: gallimimus 1, stegosaurus 3, triceratops 3, diplodocus 6, dilophosaurus 3, velociraptor 5, T. rex 25 [guess; raptors high because "people pay a *lot* for safaris", his]. Far-draw by zones from the town: 1.2, 1.2, 1.1, 1.0, 0.9, then 0.8 [guess]. Penned animals draw 0.75 of the same loose [sim], times the pen's stars as at the zoo [built]. A zone with a resort and 3 or more pens draws 1.25 times [06, guess on the size].
7. **Beds and seats.** A resort is $12M, upkeep $0.6M, 40 beds [guess]. Guests sleep only in a resort in their zone or next to it. The airstrip ($15M) lands 150 a month, the runway (+$20M) 400 [guess]. A guest pays $0.2M for the room [sim], plus $0.3M on tours, $0.1M on roam (+$0.2M riding when 4 or more large plant-eaters roam) [sim], $0.03M at pens [guess]. Pens within 2 zones of the town also draw the town's day visitors, who need no bed and pay $0.3M at the gate [sim].
8. **The keep.** Each zone's pack may have a keep. Above it, each month, the young go to a hunt zone inside the ring with room, then to the restaurant (6 a month, $0.8M small, $2M large) [guess], then are sold at half the egg price [built: MOVE.sellShare 0.5]. Egg prices: gallimimus $1M, raptor $2M, dilophosaurus $2.5M, stegosaurus $4M, triceratops $5M, diplodocus $8M, T. rex $30M, rising 2% a month [06: rivals are text; 2% a guess].
9. **The letters.** The island council 30 by month 4; the Tourist Board 95 by month 12 [sim]; the underwriters 200 by month 20 [guess]. Short at the date: two more months and $10M once [built: BRIDGE, days read as months]. Missed after that: the next letter opens anyway.
10. **The lease** (the Act of 04 s.6 as 06 s.5.9 has it). s.4: one control room; hunters may run loose only inside its ring, its zone and the eight beside it [guess]. s.7: a zone with loose hunters on tours or hunt needs a security station ($8M, $0.4M a month [built]); one on a shared border serves both. s.11: a T. rex needs an armoury ($11M) inside the ring. s.14: the airstrip at least 500 m from the control room (it is the staff's shelter) [sim]. A zone in breach draws nobody.
11. **The hunter** comes 3 months into the Tourist Board's letter if no zone is set to tours [guess]. He wants a raptor, then a dilophosaurus, a triceratops, a T. rex, and pays $8M, $12M, $20M, $50M on top of the kill [guess].
12. **Hunting.** A hunt zone's guests shoot its pack down to its keep, at most 6 a month plus 2 a step of the hunter's quest [guess]. A kill pays: gallimimus $0.5M, raptor $4M [sim], dilophosaurus $5M, stegosaurus $8M, triceratops $10M, T. rex $60M [guess].
13. **The Ice Age** is asked 3 months into the underwriters' letter, once a raptor safari of 6 or more has run 3 months or the hunter has had his raptor [06 s.7's floor; numbers guess]. Its zone goes on high land, marked out in 7 parts, at most 3 a month [built: ICE_AGE.parts, ADVISOR.partsADay]. The click on part N is the cut, N = 3 [built: ICE_AGE.wait] plus one for each security held: a station inside every zone with loose hunters, two armouries, the pens kept, every hunters' zone fenced ($4M). Else the cut is at the last letter's bell.
14. **The night** is the control room's ring. Every raptor in the ring is out along the way [R149]. The level is the 2 by 2 block of zones holding the control room's zone with the most raptors: 600 cells, today's site [built: SITE].

## 4. Land

Land is the bootstrap. The first two zones are far from town on every seed and every player (20 of 20, sim). The zoo brings $69M to $117M (median by player, sim) [research: parks/*.json at the end of round 3, plus 7 months of its takings, or 4 months less $10M of lobbying; a day's takings read as a month, guess]. Far land at $4M a zone leaves most of that for building. By month 12 the island earns $32M to $75M a month; at month 3 it earns $3M to $6M. The march toward the town is slow in the first half: the nearest zone owned at the cut is 2.5 to 5 zones from the town (median). The town's neighbours ($49M) and the town ($604M) are the second half's, after the morning (section 9).

Terrain, and what each is for: grass feeds most and shows best, the safari's land. Forest hides prey and hides animals from sightseers, the hunters' land. Scrub is a poorer safari. Beach feeds little and shows well, the land for pens and resorts. High land is where the mammoths go; two zones in the island's middle columns are high land.

## 5. A zone

A zone must be ours (rule 2). To earn it needs a resort in it or next to it, and guests need the airstrip. Its four settings [his, "completely locked down, vehicle tours only, free to roam, free to hunt"]:

| Setting | Who comes | What they pay a month | What it does to the herd | Best (sim section 3) |
|---|---|---|---|---|
| Locked | Sightseers at pens; the town's day visitors within 2 zones of it | room + $0.03M; $0.3M a day visitor | No step: pens do not breed | The zoo's pens two zones from the town: $17.4M against $13.3M toured |
| Tours | Sightseers in jeeps on a track ($3M) | room + $0.3M | Steps; the keep sells the young | Grass with raptors and gallimimus: $33.6M, the most of any row |
| Roam | Sightseers on foot; riders | room + $0.1M, +$0.2M riding | Steps; hunters draw half and may roam only in the ring | Triceratops on grass outside the ring: $11.3M against $10.7M toured |
| Hunt | Hunters, who book beds first | room + the kill | Shot down to the keep | Forest with raptors: $9.1M against $7.3M toured |

**Single animals** [his, "can toggle individual dinos on/off"]: in a hunt zone each named animal has a tag, huntable or not. A single animal bought for the hunter (a dilophosaurus, a triceratops, a T. rex) is huntable when tagged. The tag is the only per-animal control.

**The small zoo and the resort beside it** [his, "maybe, like, a small zoo that's themed to go with the area"]: three pens or more and a resort in one zone draw 1.25 times [06]. The zoo's towers work in it as at the zoo. The zoo's animals arrive as crates and are penned in the first zone (rule 4); they never breed.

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

**The sign** [06: three counts and an arrow on each] stands at the zone's corner: Plants C, Prey P, Hunters R. Each arrow is next month's change by the same arithmetic, keep applied. A forecast, because a count's own last change warns too late [research: known.md]. A player who reads it sets a keep when the hunters' arrow points up and the prey's down, plants a field when the prey keeps falling below half of C, and lowers the keep by 2 if it still falls. The follower and the careful player play by these three rules; the optimiser sets its keeps at once.

**Plants**: a field adds 16 to what the land feeds, two a zone. **Hunts, the restaurant and sales** each take heads above the keep, in that order (rule 8). Sales and the restaurant are 0 to 3% of the money in the sim: they keep counts down more than they pay. Hunting is 16 to 22% for the three players whose hunt zones hold raptors.

## 7. Money and the objective

What pays, median share of all money from the landing to the cut (sim): tours 48 to 65% for every player; pens 23 to 31%; hunting 16 to 22% for those who hunt; roam 0 to 8%; sales 0 to 3%. Per zone, the steady month of each setting on each land (sim section 3, one zone, its upkeep, three resorts paid; one resort by the town):

```
grass, raptors + gallimimus            locked    1.4   tours * 33.6   roam   -     hunt   21.7
forest, raptors + gallimimus           locked    1.4   tours    7.3   roam   -     hunt *  9.1
scrub, raptors + gallimimus            locked    1.4   tours *  8.1   roam   -     hunt    4.9
grass outside the ring, triceratops    locked   -1.5   tours   10.7   roam * 11.3   hunt   -3.5
two zones from the town, the zoo's pens locked * 17.4   tours   13.3   roam   13.9   hunt   -2.3
```

Upkeep a month [guess]: a zone $0.3M, the airstrip $1M, a resort $0.6M, a station $0.4M [built], an armoury $0.4M, a track $0.2M, a restaurant $0.3M, a pen $0.1M.

**The objective** is one number by a date from one named party [06 decision 5]: resort beds filled a month, the island's guests being "upscale" [his]. Three letters (rule 9). The follower meets the council first time on 19 of 20 seeds and the Tourist Board on 13 of 20 (04 s.9's 60 to 80%). The underwriters' letter is met or still open when the Ice Age cut comes on 15 to 20 of 20: the cut ends the half inside it.

**A player who is behind** gets two more months and $10M once, the bridge as built. The cheapest ways up are the ones the assistant names: more beds when beds are full, a runway when seats are, a second safari when beds stand empty. The neglecting player, who never sets a keep, still meets the first two letters (19 and 19 of 20) on pens and young packs; its safaris then eat their prey down.

## 8. The hunter's quest

He comes if the player has not set a zone to tours 3 months into the Tourist Board's letter. He says his line [his, word for word]: "man, I sure would pay a lot of money to mount one of these big ol' T-Rex heads on my lodge." (21 words). The assistant: "He'll start smaller. Set a zone to hunt and give him a raptor." (13). Each step needs a hunt zone in the ring: a raptor from its pack, then a single dilophosaurus, triceratops and T. rex, each bought and tagged huntable; the T. rex needs an armoury (rule 10). He pays $8M, $12M, $20M, $50M on top of each kill, and each step adds 2 hunters a month (his friends). A player who offers safaris never meets him; the underwriters' guests ask for a T. rex on the drive instead, so both paths meet the tyrannosaur. In the sim no scripted player meets the hunter on 20 seeds: the assistant's "Tours pay best" sends every one of them to tours within three months of the Tourist Board's letter. The quest is kept for a player who ignores that line, and the Ice Age's gate accepts his raptor (rule 13).

## 9. Where the first half's later parts land

**The Dinosaur Parks Act** arrives as the lease's conditions, measured per zone on the island (rule 10). s.4's ring is new: the control room's zone and its eight neighbours are the only land where hunters may run loose. It is what keeps the night's animals in one place. s.14's shelter becomes the airstrip itself. s.9 (moats) goes; fencing a hunters' zone is a security for N instead.

**The Ice Age and the cut.** As built, moved onto a zone: the letter, then seven parts marked one beside another, the cut at part N = 3 to 7, nothing on screen showing N. The cut came by part on 15 to 20 of 20 seeds, at month 14 to 19 (median by player), and at the bell on the rest. No player can predict the part: N rises with security the player built for other reasons.

**The morning after** is as built (mending, the lost named at their stations, the bell moved two months on), on the island. After it the player goes on building the same island: the letters are done, the mammoths land on the high zone, the town's neighbours and the town itself are the goals left. The open park after the bell is deleted; the island is the open park.

## 10. What each built thing is at night

The night is the control room's ring: every raptor in it comes out along the way [R149], on a level of the 2 by 2 zones around the control room that hold the most raptors (600 cells, the generator's one size).

| Built by day | In the dark |
|---|---|
| Locked zone, pens | Pens and fences, as 05. The zoo's penned raptors are out with the rest (R149: along the way) |
| Tours zone, the track | The track is the lit way through the herd; its pack stands along it |
| Roam zone | Guests' paths are lit; plant-eaters there are used to people. Hunters roam only inside the ring |
| Hunt zone | The animals have been shot at; a pack held at its keep |
| Security station | A station of 05, its man of the detail; inside a hunters' zone it is a short walk (a security for N) |
| Armoury | The rifles' racks of 05 (06's hunting lodge); two of them are a security for N |
| Resort and small zoo | Lit ground, as 05's park |
| A field of plants | Tall cover, slow ground |
| The airstrip | The way out, at least 500 m from the control room |
| Control room | The door: the rifle and six rounds [05 amended] |
| A herd of large plant-eaters | Stunned, never killed [05 amended] |
| Herds left to breed | The count at the cut, whatever it came to |
| The threat meter | Reads as it always did |
| Zones outside the ring | Not on the night's level; their animals stay where they are |

**The night adds nothing** [06 decision 9]. Over the band's count, the farthest packs sleep; under it, nothing comes.

## 11. The floor

The floor is 06's: the Ice Age is never asked until a raptor safari of 6 or more has run 3 months or the hunter has had his raptor (rule 13), and loose raptors must stay inside the ring (rule 10). So every player who reaches the Ice Age owns a pack where the night is. Raptors in the ring at the cut, median [10th-90th]: follower 30 [26-39], optimiser 24 [24-24], careful 22 [22-22], neglect 18.5 [16-26], first-timer 23.5 [19-30]. A player who opens no safari and never feeds the hunter meets the bell (month 20, or 22 with the bridge, rule 9) with the zoo's six penned raptors: a thin night, which the night does not fill. The neglect player shows the thin case on a smaller scale: it puts raptors in with the first dozen prey, its safaris eat the prey down to the cover and sit at 5 raptors each, and 6 of 20 parks hold 20 or more. The proxy still finds its night inside 5 of 9 targets. The first-timer never sets a keep in 20 seeds (section 17), so its first safari has also eaten its prey down by the cut; the cut comes while its pack is still falling, at 15 to 31.

## 12. How it is taught

The order is section 2's: zone, letter, airstrip, control room and ring, resort and beds, pens, the bridge, the four settings, track, prey first, the sign, station, the underwriters, the hunt zone, keep, armoury and T. rex, runway, Ice Age. The field's line comes when it first matters (below). Lines met only by some players: the crash ("They ate every gallimimus, then starved. Watch the arrows on the sign.", 12 words, after a pack halves); the field ("Plant a field and the land feeds more. It grows in two months.", 13, when prey first falls with the pack held); roam ("Free to roam: guests walk among the plant-eaters. Four or more big ones, and they'll ride them.", 17, at the first roam setting); the gate ("Pens this close to town get day visitors. They need no bed.", 12, at the first pen within 2 zones of the town); the restaurant ("Dinosaur on the menu. It serves six a month from above your keep.", 13, at a keep's first sale); the hunter (section 8). The longest lines are the owner's own, 39 and 21 words; every other is 18 or under.

Words this design shows, and where each is first said: **zone** (the first click, its line); **ring** (the control room's placement, its line; the built game's "control room's ring" passes words.md); **Locked, Tours, Roam, Hunt** (the chip, with its line); **track**, **security station**, **armoury**, **runway**, **resort**, **beds**, **field**, **sign** (each in its line at first use); **keep** (the only coined word, at the first keep). The prey and hunter counts on the sign use the plain words. The sim's own words (watch, draw, N, stake) never reach the screen.

## 13. Kept, reworked, deleted; new art

- Kept: the Act's sections as checks; the advisor's line and the letters' parties; the bridge; the Ice Age's parts and N; the cut by part and at the bell; the morning after; the band (R149); the threat meter; the size marks; names for animals.
- Reworked: rounds 4 to 6 become the island's three letters (the Ministry's licence becomes the lease; the Tourist Board stays, asking beds; the underwriters stay, asking beds). The Ice Age moves from a staked square to the high zone. s.14's shelter becomes the airstrip. `FbGround` becomes the zone's herd and pack. Test entries: scripted islands at the cut replace the three late test parks.
- Deleted: the parcels and their columns (`ROUNDS[].maxX`, `BRIDGE.columns`); the headline's scene ask (scenes are the zoo's towers per 06); s.9 moats; the open park after the bell; `addedRaptors05` and `LATE_PARK`'s added grounds; `freeGrounds`' placement on a site.
- New art (from the art job): the island from above with zone edges (dashed wild, solid ours); wild ground for grass, forest, scrub, beach, high land (steppe exists); the town's houses; the airstrip and the runway; a resort; a jeep and its track; the sign with three counts and arrows; a field of plants; gallimimus herds; the setting chip's four icons; the huntable tag; a restaurant; the hunter; the striped edge of a zone in breach.

## 14. 06's decisions marked mine

1. The zoo is 04's first three rounds: **stands** (not this round's; the island takes its end as input).
2. The threat meter stays all game and never warns: **stands**.
3. Two towers sharing one animal lose nothing: **stands** (the zoo's; towers in a small zoo follow it).
4. The move at the lease with the zoo's money and animals: **stands**, with numbers: arrival $95M for the follower.
5. The island's number is resort beds filled a month: **stands**: 30, 95, 200.
6. The Act as the lease's conditions per zone: **stands, reworked**: s.4 gains the ring; s.14's shelter folds into the airstrip.
7. The attack at the click that allocates the Ice Age zone: **stands**, read as 04 s.8 reads it: the zone is marked in parts, the cut at part N.
8. The night is the control room's zone and its neighbours, ending at the airstrip: **overturned in part**. The raptors come from that zone and its eight neighbours; the level is the 2 by 2 block, because the whole reading is 2,520 to 5,400 cells and the generator takes 600 (sim section 5).
9. The night adds nothing, even on a thin park: **stands**; the neglect player's night is thin (section 11).
10. Tame-and-ride is a use of roam: **stands**, as the riding fee.
11. Rivals are text; egg prices rise by the calendar: **stands**, 2% a month.

06's guesses: 8 by 6 zones **stands**. A zone the size of the zoo's first site **overturned**: a quarter of it. A month about a minute: **stands loosely**; a first-timer's month averages 2.2 minutes, 0.3 when nothing is done. One airstrip **stands** (the runway is its upgrade). The sign of three counts with an arrow each **stands**, the arrow a forecast.

## 15. My decisions, for the owner to overturn

1. A zone is a quarter of the zoo's site, so the night's level is today's 600 cells.
2. Hunters may run loose only inside the control room's ring.
3. One herd and one pack a zone.
4. The keep is the one number the player sets on a herd.
5. The assistant's "Tours pay best" at the first setting.
6. Pens draw three quarters of the same animal loose.
7. Day visitors from the town pay at pens within two zones of it.
8. Asks of 30, 95 and 200 beds by months 4, 12 and 20.
9. The Ice Age asked only after a raptor safari or the hunter's raptor.
10. The hunter's ladder ends at the T. rex; a safari player meets the T. rex through the underwriters.
11. The first zone is never high land or beach, and a grass zone touches it.

## 16. Build order

Each step ends in a check that can fail and a game playable from its first screen to its last.

1. **The island's core as data**: zones, prices, the herd's step, guests, letters, the lease, in `src/core/island/`, from this sim's rules. Check: `tools/island-table.ts` prints this table's rows and fails outside the targets. Game: the six rounds, unchanged.
2. **The night on an island's piece**: the night reads a 2 by 2 block and the ring's raptors; `addedRaptors05` goes for island parks. Check: the band on 20 scripted islands at the cut meets the proxy's targets with real levels, and a test that the night places no raptor the park does not own. Game: unchanged; the test door gains "an island at the cut".
3. **The island screen, locked only**: the map, taking zones, the airstrip, the control room and its ring, resorts, the crates as pens, the council's letter, the bridge. Check: a scripted follower meets the council by month 4 through the screen's own clicks on 15 of 20 seeds; the words check passes. Game: the six rounds; a test entry starts on the island with money.
4. **Open land**: settings, the track, herds, the sign, fields, stations, the keep, the Tourist Board. Check: the three herd cases reproduce section 6 to the head; the storyboard's stranger test (section 18) with one stranger. Game: as step 3.
5. **Hunts, the hunter, the restaurant, the T. rex, the underwriters, the Ice Age zone and the cut.** Check: all five scripted players to the cut through the screen, each row of section 17; the surprise checks of today. **Here the island replaces rounds 4 to 6.** The day before, a player meets the six rounds as live (rounds 1 to 3 as the zoo's job has left them), the Ice Age on the site, the cut and the night on the old site. The day after, the same zoo, the move's clock and lease, then the island to the cut and the night on its piece.
6. **The morning on the island and building on after it**; the open park deleted. Check: the morning's lines on the island's first morning frame; mending as built.
7. **The art pieces** replace the placeholders. Check: the art job's own.

## 17. The simulation

`sim.mjs` plays the rules above from the landing to the cut for five scripted players on 20 seeds: the follower (does what the assistant says, reads the sign), the optimiser (6 clicks a month, safaris first, keeps at once), the careful (3 a month, waits for money, fences and two armouries), the neglect (never sets a keep or plants, raptors with the prey), and the first-timer (3 a month, lobbies on odd seeds, misses "prey first" on odd seeds, reads the sign only after a crash). Each starts from its own park at the end of round 3 (`research/parks/`); the neglect player and the first-timer start from the follower's. The night is `research/night/proxy.mjs` on the ring's raptors. Minutes are a model [guess, against research]: 0.3 a month, 0.35 a click, 1.2 a new thing, plus the research's lost minutes (3 on a crash, 2 on the keep and the stakes, 1.5 on the first station). The table, follower / optimiser / careful / neglect / first-timer (row names shortened and two ranges dropped to fit; `node sim.mjs` prints it whole):

```
herd: prey first, then raptors, held by the sign      pack 10-12 from month 8, prey never under 20   met: 49/12 53/12 58/12 62/12 66/12
herd: raptors first                                   pack under half its start in 2 months          met: 0/6 0/3 10/1 13/1 17/1
herd: a pack left alone                               peak 2x the held pack, then 6 or fewer in 12   met: peak 43 at month 10, low 5
land: first two zones far from town (4+ zones off)    18/20 or more                                  20/20 / 20/20 / 20/20 / 20/20 / 20/20
land: arrival $M; earned a month at months 3, 6, 12   rises from the cheap land                      95; 5, 9, 42 / 117; 5, 10, 75 / 104; 6, 10, 49 / 95; 5, 17, 34 / 69; 3, 5, 32
land: nearest zone to town owned at the cut           nearer than the first two                      2.5 / 5 / 5 / 4 / 5
settings: zone-months locked/tours/roam/hunt, %       each 5% or more for the optimiser              40/38/10/12 ; 37/36/11/16 ; 44/39/3/13 ; 34/38/16/12 ; 44/39/6/11
income %: tours/roam/locked/hunt/kitchen/sales/quest  tours largest, 35-70%                          54/3/23/16/0/2/0 ; 48/8/24/20/0/1/0 ; 49/0/30/17/0/3/0 ; 65/6/27/0/0/0/0 ; 63/0/31/0/0/0/0
letters met first time (council/Tourist Board/und.*)  follower 60-80% each (04 s.9)                  19-13-20 / 20-20-20 / 20-18-20 / 19-19-15 / 11-8-20
cut: month, median [range]                            months 12-24                                   17.5 [14-20] / 14 [13-14] / 15 [15-20] / 15.5 [12-22] / 19 [15-20]
cut: by part / by bell                                by part on 15/20 or more                       17/3 / 20/0 / 20/0 / 15/5 / 20/0
raptors at night (the ring), median [10th-90th]       20-34 (need.md: 10-17 pairs)                   30 [26-39] / 24 [24-24] / 22 [22-22] / 18.5 [16-26] / 23.5 [19-30]
parks with 20-34 raptors at night                     18/20 (neglect: say what happens)              16/20 / 20/20 / 20/20 / 6/20 / 17/20
raptors on the island / in the 2x2 piece walked       report                                         30/26 / 24/24 / 22/22 / 18.5/15.5 / 23.5/20
night: first-timer first nights lost of 100           20 or fewer                                    1 / 1 / 1 / 1 / 1
night: skilled first nights lost of 100               5 or fewer                                     0 / 0 / 0 / 0 / 0
night: men lost, first-timer / skilled                ft 1-2, sk 0-1 (05 s.8 amended)                0.6/0 / 0.5/0 / 0.4/0 / 0.4/0 / 0.5/0
night: proxy targets met, median of judged            6 of 9 (research islands: 5-6)                 6/9 / 6/9 / 6/9 / 5/9 / 6/9
length: first-timer minutes to the cut                60-100                                         71.7 / 71.8 / 71 / 66.35 / 68.1 [66-73.8]
sag: island stretches of 3+ months with no click      none longer than 3 months                      1 (longest 3) / 0 / 0 / 2 (longest 3) / 0
* the underwriters: met, or still open when the Ice Age cut came
```

**Read against the round's five things.** (1) The herd: all three cases met. (2) The economy: far land bootstraps (20 of 20, money a month rising tenfold from month 3 to 12); each setting is best on one row of section 7; tours are the largest income for every player (48 to 65%) and never the only one (pens 23 to 31%, hunting 16 to 22%). (3) The parks at the cut: the optimiser and careful are 20 of 20 in 20 to 34; the follower 16 of 20 (four seeds at 38 and 39: two held safaris of 12, a hunt zone of 8 and the zoo's 6); the first-timer 17 of 20 (three at 15 to 19: it never sets a keep, its first safari eats its prey down, and the cut comes while the pack falls); the neglect player 6 of 20. The proxy meets the first-night targets everywhere. Men lost by a first-timer stay at 0.4 to 0.6, below 05's 1 to 2: the research says no piece of island meets that target (night/README.md), and this one does not either. (4) A first-timer's whole first half runs 66 to 74 minutes: 24 at the zoo, 3 to 4 in the move, about 40 on the island. The island does not sag by the sim's measure (no 3 months without a click); its slowest stretch is months 7 to 11 (1, 1, 0, 2 and 1 clicks on seed 2), waiting for the prey to double before the raptors. (5) The zone storyboard is section 18; the sim cannot show it.

**What the simulation made me change**, in the order it did:
1. The zone: 06's zone the size of the zoo's site gives a night of 5,400 cells; read as the seed parcel, 2,520. A quarter of the site makes the night's 2 by 2 block exactly 600 (sim section 5).
2. The night's count: the first run held 8 to 14 raptors in the 2 by 2 block (one safari). The zoo's raptors now stay penned in the first zone, the underwriters' letter brings a hunt zone, and the night counts the whole ring (R149 brings them along the way), the level still 2 by 2.
3. The room $0.1M to $0.2M: cash never rose above the arrival.
4. The raptor's kill $2.5M to $4M: hunting was best nowhere.
5. A hunt zone keeps its own keep: hunt zones held 0 raptors at the cut.
6. Two fields with the first herd: the follower's safari stuck at the low balance, a pack of 6 to 8.
7. Pens at 0.75 of the same loose: pens were most of the money. His: "having people fly out to see a dino zoo is going to get old."
8. The riding fee $0.1M to $0.2M, the gate $0.03M to $0.3M, forest's view 0.5 to 0.4: roam, locked and hunt were best nowhere.
9. The Tourist Board 100 to 95: the follower met it first time on 8 of 20.
10. The shelter folded into the airstrip, and the Ice Age's parts named beyond the month's clicks: the careful player never reached part N.
11. A grass zone touching the landing: some seeds had no grass within reach of the first zone.

## 18. The zone, frame by frame

A stranger, no instructions, at month 5 with the Tourist Board's letter open. Words on screen counted, the assistant's line apart (section 2).

1. **The map.** Our two zones solid-edged; wild zones dashed, each with a terrain picture. Top bar: "$71M", "Month 5", "Tourist Board: 34 of 95 guests in beds by month 12" (14 words in all). Hover on a wild zone: "Grass $4M" (2). Can go wrong: clicks the town. Refusal on the cursor: "TOO DEAR" (2). Clicks a zone not touching ours: "NOT NEXT TO OURS" (4).
2. **Taking it.** Click: the edge turns solid, money drops by $4M with the usual coin sound, a chip appears on the zone: a padlock and "Locked" (1). The line (18) has said what a zone is.
3. **The chip.** Click it: four icons with their words, "Locked Tours Roam Hunt" (4), the price "$1M" (1). The assistant's line on the settings (18). Can go wrong: picks Hunt first. Nothing breaks; the zone's guests read 0 until it holds animals to hunt.
4. **Tours.** The track tool lights on the bar: "Track $3M" (2). The line (9). Drag across: a dirt line with a jeep on it. Can go wrong: leaves without a track. The zone's corner shows "0 guests" (2) and the line repeats once at the next month.
5. **Stocking.** The animal bar: each kind with its count and price, "Gallimimus 12 $12M" (3), "Velociraptor 6 $12M" (3), and the zoo's crates by name. Drop the gallimimus: they scatter. The sign rises: "Plants 80", "Prey 12 ↑6", "Hunters 0" (7, counting the numbers). The lines on prey first (15) and on the sign (16).
6. **Raptors too soon.** The stranger who drops raptors now sees the prey arrow turn down at once, and the hunters' arrow down two months later. The zone's edge stripes red until a station stands: "Needs a security station" (4). The crash line comes when the pack halves (12).
7. **Changing the setting later.** The chip again: Tours to Hunt costs $1M; the track stays; hunters arrive the next month and the hunters' count drops to the keep. A keep appears on a click of the hunters' count: "Keep 12 − +" (2 and two signs).

Words a stranger reads to take, set and stock a zone: 14 + 2 + 1 + 4 + 1 + 2 + 3 + 3 + 7 = 37 on screen, and five assistant lines of 18, 18, 9, 15 and 16 words that can be ignored. Where they could go wrong: raptors before prey (the sign shows it within a month), no track (0 guests), hunt with nothing to hunt. Each shows as a count on the zone.

## Doubts

- The proxy is calibrated to 17 packs in reach; four follower parks put 19 or 20 pairs in reach, and its answer there is untested.
- The minutes are a model built on four strangers' accounts; the island has never been played.
- R149 is read as the whole ring coming along the way. If the band takes only the 2 by 2 block's raptors, the medians fall by 0 to 4 (follower 26, first-timer 20, neglect 15.5).
- The first-timer loses 0.5 men; 05 wants 1 to 2. No piece of island in the research meets that, and this one does not.
- No scripted player meets the hunter: the quest is designed and never simulated past its first step.
- Locked is best only by the town, and no scripted player builds pens there in the first half; the matrix shows it, the games do not.
- Money piles late: the follower holds $136M to $265M at the cut, with nothing in the first half to spend it on but the town's neighbours.
- The sim's first-timer ignores the keep's line (it reads the sign only after a pack of 8 or more halves in a month, and none does). Stranger G "acted on the man's sentences", so a real first-timer may set the keep; the sim shows the worse case.
- The level generator, the band's search and the walk graph still take one 600-cell site; the 2 by 2 block is chosen to need nothing else from them.

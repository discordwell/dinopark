# Seat E: the ground, and nothing else new

Written 2026-12-19 by seat E of design round 4. It answers 06 from subtraction. The owner's verdict on the first
builder was "it does just feel like a pile of stuff", and he said "There's way too much text." twice. So this design
adds one thing to the first half: a ground the player drags out, raptors on it, and one way guests use it. Everything
else he named is carried by a number, a letter line, or left out, and section 9 says what that costs.

Labels: *measured* (by `node sim.mjs` in this folder unless named), *research* (`../../research/`), *guess*.

## 1. The idea in one sentence

**After round 3 the pens stop being enough, so the player drags out one open ground beside the path, stocks it
with raptors at an egg price that rises every day, and lets them breed; the raptors the guests drove past by day
are the raptors at night.**

The owner asked for "a Raptor Safari where there are large open spaces". The ground is that, and only that.

## 2. What the player does in rounds 4, 5 and 6

Every round keeps 04's order and its letter's party. What the round asks and what arrives:

| Round | Party | Asks (guests) | Days | Grant | Land opens to column | New |
|---|---|---|---|---|---|---|
| 4 The licence | The Ministry | 1,800 *guess* | 3 *research* | $60M *guess* | 23 *guess* | the Act (as built); the ground; the licence of 30 raptors |
| 5 The headline | The Tourist Board | 2,300 *guess* | 2 *research* | $45M *research* | 25 *guess* | the tyrannosaur (as built); scenes are gone |
| 6 IPO | The underwriters | 2,550 *guess* | 3 *research* | $45M *research* | 29 *research* | the largest parcel; the Ice Age with the cut (as built) |

Today the three rounds ask 1,100, 1,330 and 1,500 and open to columns 21, 23 and 29 (*research*: builder.md
section 1). The site stays 30 by 20: the night reads the same constant (*research*: builder.md section 5.7).

### Round 4, the licence

- **Gesture.** Press the new tile in the palette (raptors on open grass) and drag a rectangle on the new land.
  Release. Click the "+" on the ground's sign, once per raptor. Stand the Act's three buildings as today.
- **The one decision.** How big to drag it. Each cell costs $0.25M now (*guess*) and holds half a raptor. A big
  ground costs little more and gives the raptors room to breed into. A small one leaves cash for eggs today.
- **Cost.** On follower-1 the sim's first-timer drags 8 by 5 cells ($10M and its path) and buys 11 raptors at
  $2.7M rising to $4.3M (*measured*: the sim's timeline). Over rounds 4 to 6 the follower buys 22 [18-26] raptors
  for $92M [66-124] (*measured*).
- **How the screen shows it mattered.** Each "+" shows +N guests on the ghost, as a pen does, and the day's guest
  number passes the ask's line. A shuttle runs down the drive to the halt and back. The morning after two raptors
  share the ground, a nest appears; each later morning a "+1" rises from it.
- **A first-timer's first two minutes.** The Ministry's letter opens with its one line, "Operate under the Dinosaur
  Parks Act.", a card with a raptor and "30", and a second line: "Nobody flies this far to see a cage." The four new
  columns brighten. The palette's new tile pulses once. They try the tile, because it is the only new thing. Section 13
  goes frame by frame. By minute two they have a ground with four or five raptors and see the Act's red line, which
  works as today: the park counts 0 guests until the control room, the stations and the shelter stand.

### Round 5, the headline

- **Gesture.** Place the tyrannosaur's pen as today. Then either click "+" or end the day and let the nest work.
  When the ground is full, drag its far fence to stretch it.
- **The one decision.** Buy now or breed. The egg price has risen $0.25M for every day since the licence and $0.1M
  for every raptor bought (*guess*), so an egg costs about $4.8M here (*measured*: the timeline). Breeding is free
  and gives one raptor a day for every five on the ground. The round lasts two days.
- **Cost.** The tyrannosaur with its fence and armoury is $45M (*measured*: the timeline, from 04's prices).
  Stretching costs $0.25M a cell.
- **How the screen shows it mattered.** The "+1" over the nest each morning against the price on "+", which is
  higher every morning. A player who waited sees the count climb without paying; a player who waited too long
  sees the deadline pass a few guests short and the near miss of 04 take $3M.
- **A first-timer's first two minutes.** The Tourist Board's letter says "Give the papers a headline." The
  tyrannosaur is in the palette. The advisor says "Underwhelmed?" on the first one, as today. In the first
  morning they see "+1" over the nest and, on the sign, a count one higher than they paid for.

### Round 6, IPO

- **Gesture.** The "+" greys out when the park keeps 30 raptors. Fill the largest parcel with other pens, as in
  rounds 1 to 3. Stake the Ice Age's parts as today. A second ground can be dragged only when the first is boxed in.
- **The one decision.** What to add when raptors are capped: which pens, and where, against the novelty cut on a
  second or third pen of a kind (*research*: `NOVELTY` 1, .5, .25). The cut comes inside this round, unannounced.
- **Cost.** Pens at today's prices; Ice Age parts at $0.5M (*research*).
- **How the screen shows it mattered.** The greyed "+" beside the licence card's "30". A second pen of one kind
  shows half the +N of the first on its ghost. Then the cut.
- **A first-timer's first two minutes.** The underwriters' letter says "Fill the park for the float." and carries
  the owner's line "you've gone from fourth to first!" (section 8). The new parcel brightens. They click "+",
  it is grey, and they turn to the pens they already know.

## 3. Rules

Rules 1 to 6 are the ones a player uses. Rules 7 to 12 are numbers and the night.

1. **The ground.** Drag a rectangle 3 to 5 cells across and 3 to 12 long on free land (*guess*). Its fence, one gate
   at the end nearest a guest path, a drive down its middle from the gate to a halt at the far end, and the path
   from the gate to the nearest guest path lay themselves, as a pen's path does (04 rule 2). $0.25M a cell
   (*guess*). A ground that cannot reach a path within 14 cells shows red, as a pen does (*guess*).
2. **Stretch.** Drag the far fence to lengthen the ground, up to 12 cells. The halt moves to the new end. $0.25M a
   cell (*guess*). A park has two grounds at most, and the second can be laid only when the first cannot be
   stretched (*guess*, from the sim: section 10).
3. **Stock.** The "+" on the ground's sign buys one velociraptor. Grounds hold velociraptors only. A ground holds
   one raptor for every two cells (*guess*).
4. **The egg price.** $2.5M, plus $0.1M for every raptor the park has bought, plus $0.25M for every day since the
   licence (*guess*). The "+" shows it. It never falls.
5. **Breeding.** A ground with two or more raptors and room gains one raptor a day for every five it holds, at
   least one (*guess*). A full ground stops. There is no hatchery: the ground is the nest.
6. **The licence.** From round 4 a park may keep 30 raptors, in pens and on grounds together (*guess*, from the
   sim: section 10). At 30 the "+" greys, breeding stops, and the palette's raptor pen greys.
7. **Guests.** A raptor on a ground draws 50 guests a day at three stars (*guess*; a raptor pen's 240 over 6 is 40,
   *research*), times 04's star share (0, .4, .7, 1, *research*). Seen: always, since the drive is a guest path.
   Kept: a keeper yard within 7 cells of the gate (*guess*). Unspoilt: no works within 2 cells of the halt
   (*research*: `STARS.unspoiltCells`). Grounds have no novelty cut (*guess*).
8. **The Act reads the drive** as a public area: s.7 wants a station within 10 cells of it (*research*: radius).
9. **Bills.** A ground pays a raptor pen's breakout bill behind wire (*research*: menace 0.06 a day).
10. **The asks, grants and parcels** are the table in section 2.
11. **At night every ground's halt is one of the night's jobs**, and the walk goes in and out along the drive
    (*guess*; section 4). This picks jobs under 05 rule 12; it adds no animal.
12. **Scenes are deleted** (section 9).

## 4. What each built thing is at night

| Built thing | By day | At night |
|---|---|---|
| A ground's raptors | 50 guests each; the count on the sign | Every one is awake and out, in pairs along the drive, all within 24 m of it (*measured*: the sim places them so). A ground cannot have a moat. |
| The drive | The shuttle's road from the gate to the halt | The walk's way into the ground and out |
| The halt | Where the shuttle stops; Unspoilt is read here | A job place, chosen every night (rule 11). On 60 of 60 parks the night's walk reached every halt (*measured*) |
| The gate | Where the path meets the ground | Open; where the walk enters |
| The nest | Where young hatch | Nothing. No animal is added |
| The licence card | Caps raptors at 30 | Nothing |
| Raptor pens | 04's pens | As today: out at the back gate, or held behind a moat |
| The tyrannosaur, the stations | As built | As 05: stunned and not killed; the racks as 05 rule 12 |

The night's kills come off the grounds: the first-timer kills 8 [7-8] (*measured*: the proxy). On the morning after
the survivors breed back by rule 5, so the choice to go on building has something to rebuild.

## 5. Why a zoo gets old, as the player meets it

Nothing decays. The player meets three things, in this order:

1. **The novelty cut**, as built (*research*: `NOVELTY`). In rounds 1 to 3 a second pen of a kind already shows half
   the +N of the first on its ghost. Players have read that number since round 1. Stranger G: "I never acted on a
   sign. I acted on the man's sentences and the +N on the ghost."
2. **The licence's ask is out of reach of pens.** Round 4 asks 1,800. Built with pens alone, round 4 was met on 0 of
   60 parks; the best reached 1,761 (*measured*). The player sees pens' +N fall short and the ground's +N add up.
3. **One letter line**, in the Ministry's letter: "Nobody flies this far to see a cage." (8 words, my wording of the
   owner's "having people fly out to see a dino zoo is going to get old").

What they can do about it is the ground. The pens stay and keep earning.

## 6. Eggs and breeding

**What an egg costs, and why it rises.** Rule 4. It starts at $2.5M, under a raptor pen's $14M for 6 ($2.3M a
head, *research*). It rises by $0.1M for every raptor the player has bought and $0.25M for every day since the
licence. The owner's reason: "dinosaur eggs are expensive and you're not the only dinosuar park around!" The rival
parks are in the price: it climbs every day whether or not the player buys. No line explains it; the number on "+"
does. On follower-1 it reaches $6.1M by the IPO (*measured*: the timeline).

**What a hatchery is.** There is none to build. A ground with a pair and room is a hatchery: rule 5. A nest
appears on the ground when it first holds two; the lab keeps its compy hatchery as art only.

**Why buy on one seed and breed on another.** I played the follower twice on all 60 parks: once buying to the ask,
once buying only what breeding would not bring by the deadline (*measured*). Score: rounds met on time first, cash
at the cut second. Buying won on 20 parks, and on 19 of those it met a deadline breeding missed. Breeding won on
40: on 5 it met more rounds, on 35 the same rounds, and across the 40 it kept a median $54M more at the cut. No
single fact of the park predicts it: the two sets start round 4 with the same cash ($75M and $74M median) and
guests (1,091 and 1,107). It turns on the land and the days, which is what a player reads: buy when breeding
would arrive after the deadline, breed when it arrives before.

## 7. The floor

**How every player comes to own a night's worth by the cut.** The brief puts the night's need at about 22 to 27
raptors; need.md puts it at 22 to 34 within 48 m of the walk, and under 17 the first-timer loses fewer than 3 of
100 first nights (*research*). The day leads there for its own reasons:

1. Round 4 cannot be met with pens (0 of 60, *measured*). The ground is the cheapest way to the ask.
2. Breeding fills the room the player dragged, for nothing, over rounds 5 and 6.
3. Rounds 5 and 6 ask more, and the "+" is the button the player already knows.
4. The licence stops it at 30, so the most the night can meet is 30.

At the cut (*measured*): the follower owns 30 [27-30] raptors with 26 [20-30] in reach; the optimiser 30 [28-30]
with 24 [18-32]; the careful player 30 [30-30] with 24 [18-24]. The careful player holds its pen raptors behind
moats, which keeps 04's order: the careful park is a little better off.

**What happens to a player who does not.** The one who builds pens only misses rounds 4, 5 and 6 on every follower
park and reaches the cut owning 12 raptors [12-18], 8 [2-21] in reach (*measured*). The night adds nothing (06
decision 7, kept): it is short and thin, and the first-timer loses 1 of 100 first nights [1-9] (*measured*: the
proxy). The bridge of 04 gives such a player two more days and land, and the ground is there to drag on it.

## 8. Fourth to first

06 reports the owner called it "just a minor bit of flavor". It is a number and one line. From round 4 each letter
carries a rank badge: 4th, 3rd, then 1st (*guess*). The IPO letter carries his line as he wrote it: "you've gone
from fourth to first!" The rival parks appear nowhere else except in the egg price.

## 9. Kept, reworked, deleted

**Kept as built**, one line each:
- Rounds 1 to 3: pens, the path, keepers, the three stars, the novelty cut, the near miss and the bridge.
- Round 4's Act: control room, stations within 10 cells, shelter, counted 0 while breached, the owner's s.7 sentence.
- Round 5's tyrannosaur with s.9 and s.11 and the armoury.
- Round 6's Ice Age project, its wait, the cut inside it, and the morning after.
- The advisor's three lines where they are. Naming: a ground and each raptor on it can be named, as pens are.

**Reworked:**
- Rounds 4 to 6: asks, round 4's grant, parcels (section 2).
- The palette gains one tile in round 4. It shows animals, as first-half-check line 214 requires.
- A pen's sign gains, on grounds only, a count and a "+" with a price.
- Letters: the Ministry's licence card and one line; the Tourist Board's new line; rank badges; the IPO's line.
- The Ice Age's "every hunter behind a moat" reads pens only, since a ground cannot have a moat.
- 05 rule 12's job choice takes every ground's halt (rule 11).

**Deleted:**
- Scenes: `scenesOf`, `sceneCount` and the bonus in rules.ts; `SceneProgress` in hand.ts; `sceneClick` in
  players.ts; `CutScene` and `scenesIn` in cut.ts; `SCENE_NAME`, the advisor's scene line, the tourism letter and
  its note in fbWords.ts; `SCENE_TAG` and `sceneBanners` in fbScene.ts; fbScreen.ts lines 414-416; the banner art
  scene.ts (122 lines); `prop.sign.scene`; six constants. About 170 source lines and their tests (*research*).
  What it costs: the Tourist Board's letter "A scene draws 25% more guests." and a fourth star. What it saves:
  about 25 of stranger I's 144 minutes, "~25 min in round 5 not knowing what a scene is" (*research*).

**Left out, and what it costs.** The owner wrote "They want to, like, tame and ride dinos. They want to shoot them
(raptors are great for this)." This design gives guests one way to use the ground: they ride the shuttle down the
drive to the halt. There is no riding of animals, no taming and no hunt. The cost is real: two of the three things
he says guests want are absent by day. My reasons: each needs its own gesture, words and art, which is the pile of
stuff again; the hunt's natural words fail the spoiler check ('shoot', 'rifle', *research*: builder.md section
7); and the night already gives the player the shooting, in the dark, as a surprise. If he wants them, a ride or a
hunt can later be a second use of the same ground with no new ground.

**New art pieces:** the palette tile (raptors on open grass); a nest with eggs and a hatchling clip for
`animal.velociraptor`; the halt (a shuttle stop at the end of `ground.drive`); the sign's count and "+"; the
licence card; the rank badge. Reused from the kit (*research*: builder.md section 6): `ground.park` with
`plant.meadow`, `fence.wire`, `gate.pen`, `ground.drive`, `vehicle.shuttle`, `animal.velociraptor` pack clips,
`prop.crate` for a delivered egg.

## 10. The simulation

`node sim.mjs` from this folder, about 20 s, one process. It reads the 60 end-of-round-3 parks and rounds.json, plays
rounds 4 to 6 by the rules above with five players on 20 seeds each, and calls the research's `nightOf` at the cut.
The follower does what the advisor and the screen point at; the optimiser picks guests per dollar and buys only
what breeding will not bring; the careful player covers the walk to 6 cells, moats its hunters and keeps $4M back;
pens-only never drags a ground; the first-timer is the follower with a 1-in-10 slip on each click ($1M and a
minute). The final table, as printed:

```
thing the round must show       who            seat E                                                                target                    met
1 floor at the cut              follower       owned 30 [27-30] (pens 6, grounds 24); in reach 26 [20-30]            22+ owned, 17+ in reach   yes
1 floor at the cut              optimiser      owned 30 [28-30] (pens 6, grounds 23); in reach 24 [18-32]            22+ owned, 17+ in reach   yes
1 floor at the cut              careful        owned 30 [30-30] (pens 6, grounds 24); in reach 24 [18-24]            22+ owned, 17+ in reach   yes
1 floor at the cut              firstTimer     owned 30 [27-30] (pens 6, grounds 24); in reach 26 [20-30]            22+ owned, 17+ in reach   yes
2 rounds 4/5/6 met first, %     follower       80 / 70 / 70                                                          60-80 each                yes
2 rounds 4/5/6 met first, %     optimiser      85 / 90 / 70                                                          85-95 each                NO
2 rounds 4/5/6 met first, %     careful        0 / 50 / 35                                                           none (04)                 -
2 rounds 4/5/6 met first, %     firstTimer     80 / 65 / 65                                                          none (04)                 -
2 round 4 met with pens alone   pensOnly       0 of 60 parks (best 1761 of 1800)                                     0                         yes
3 buy or breed wins             follower x 60  buy 20, breed 40, tie 0                                               neither all               yes
4 first half, first-timer, min  firstTimer     113 [100-128] at stranger I's pace; 24 [21-29] at the drafts'         04: 15-25; today 144 (I)  -
5 night (proxy)                 follower       met 10 [9-10] of 12; ft lost 11 [5-16]; sk lost 0 [0-0]; walk 1583 m  ft 3-20, sk <=5; 10/12    yes
5 night (proxy)                 optimiser      met 10 [9-10] of 12; ft lost 10 [4-18]; sk lost 0 [0-0]; walk 1658 m  ft 3-20, sk <=5; 10/12    yes
5 night (proxy)                 careful        met 10 [9-10] of 12; ft lost 8 [4-8]; sk lost 0 [0-0]; walk 1868 m    ft 3-20, sk <=5; 10/12    yes
5 night (proxy)                 firstTimer     met 10 [9-10] of 12; ft lost 11 [5-16]; sk lost 0 [0-0]; walk 1583 m  ft 3-20, sk <=5; 10/12    yes
night targets missed, of 80 parks: first-timer loses 1 or 2 men (median) 80; no quiet stretch over 90 s 80; kills: skilled 6, first-timer 3 4; walk 1,500 to 2,100 m (R99) 1
```

**Read against the six things.**
1. The floor: met on every scripted park, owned and in reach. The parks say where raptors live: pens 6, grounds 24.
2. The follower: 80, 70, 70, inside 60 to 80. Pens alone: round 4 met on 0 of 60.
3. Buy or breed: neither wins every seed (section 6). It leans to breeding 40 to 20.
4. The first half for a first-timer: 113 minutes [100-128] at stranger I's pace against today's 144, mostly the
   scenes' 25 minutes gone. At the drafts' pace (30 s a click) it is 24 [21-29], inside 04's 15 to 25. Both are
   models; the stranger in section 13 is the real test.
5. The night: 10 of 12 of 05's targets on the median park, lost first nights 4 to 18 of 100 for the first-timer
   and 0 for the skilled player. Two targets fail on every park: the first-timer's median of 1 or 2 men and the
   quiet stretch under 90 s. need.md sections 6 and 8 show no park of any shape meets them, so no day design can.
   Kills fall short on 4 of 80 parks, and 1 walk runs out of the band.
6. The drag: section 13. A sim cannot show it.

**What the sim made me change.**
1. *Every ground's halt became a night job* (rule 11). Before, the night's walk rarely passed a ground, and most
   ground raptors slept out of reach. After, 60 of 60 parks walk to every halt.
2. *Round 4's grant went from $40M to $60M.* At $40M, with everything else final, the follower and the optimiser
   meet round 4 on time 40% (*measured*: `E_GRANT4=40 node sim.mjs`). The Act and a stocked ground do not fit in it.
3. *The asks went up* to 1,800, 2,300 and 2,550, so that pens alone cannot meet round 4.
4. *Raptors on a ground draw 50 guests, up from 40.* At 40 the follower missed most rounds.
5. *Grounds per park, then the licence.* One ground left parks with 12 to 17 in reach (a full small ground, or the
   careful player's moats). Unlimited grounds reached 40 to 42 in reach and up to 24 first nights lost of 100.
   Two grounds with the boxed-in rule still reached 44. A cap on raptors closed both tails, and 30 was the value
   where the follower stays in its band and the night stays under 20 lost. With it came the licence card.
6. *The floor's test.* I first tested 22 in reach on every park. The careful player's moated raptors are owned and
   held; I now test 22 owned and 17 in reach, need.md's line for a night with any bite.

**What it does not pass.** The optimiser meets the IPO 70% on time against 04's 85 to 95: under the licence the IPO
is met with other pens, where it has no edge. The careful player meets the licence on time on 0 of 20 parks: it
meets late or by the bridge on 15 and misses 5 (*measured*), where today it meets 74% on time (*research*). 04 sets
the careful player no target; it is in my doubts.

## 11. 06 section 7, decision by decision

1. **Zoo first, one experience a round in rounds 4 to 6.** Zoo first stands. One experience a round is overturned:
   one experience arrives in round 4, and rounds 5 and 6 deepen it (buy or breed, the licence) beside 04's
   tyrannosaur and Ice Age. A new thing each round is how a game becomes a pile of stuff.
2. **The ride and the hunt arrive together.** Overturned: both are left out (section 9, with the cost).
3. **Scenes go.** Stands. Stranger I lost about 25 minutes to them.
4. **Tame animals are harmless at night.** Overturned with taming: nothing is tamed, so every raptor is the night's.
5. **The lodge's racks are the night's rounds.** Overturned: there is no lodge. The rounds stay 05's.
6. **Rivals are a letter, an egg price and a pen that draws less.** The egg price stands, rising by the day. The
   letter is cut to a rank badge and the owner's one line. The pen that draws less goes: the novelty cut already
   does that, and a second rule for it is more to read.
7. **The night adds nothing, even on a thin park.** Stands. The owner fixed it, and the floor makes it rare.

## 12. My decisions, for the owner to overturn

1. One new thing: the ground. Velociraptors only on it.
2. No ride, no taming, no hunt by day.
3. No hatchery building: a pair on a ground with room breeds.
4. The licence: 30 raptors a park, shown as a card and a greyed "+".
5. Two grounds at most, the second only when the first is boxed in.
6. Every ground's halt is a night job; a ground cannot have a moat.
7. Asks 1,800, 2,300, 2,550; round 4's grant $60M; parcels re-cut to columns 23, 25, 29.
8. "Nobody flies this far to see a cage." in the Ministry's letter; "Give the papers a headline." for the Tourist
   Board; the owner's fourth-to-first line in the IPO letter.
9. Breeding needs no keeper yard. A yard gives the Kept star only.

## 13. The drag, frame by frame

A stranger in round 4, after the Ministry's letter closes. Words on screen are counted per frame; a number counts
as a word.

| # | On screen | Words | Where they could go wrong |
|---|---|---|---|
| 1 | The new columns brighten. In the palette, after the animals they know, a tile of raptors on open grass pulses once, with "Raptor Safari" and "$0.25M" under it. | 3 | They read "$0.25M" as the whole price. The ghost in frame 3 corrects it. |
| 2 | They press the tile. A 3 by 3 ghost of grass with a fence and a gate follows the cursor: green where it fits, red where it does not. | 0 | They expect to click once. A click lays the 3 by 3, which works and can be stretched. |
| 3 | They drag. The ghost stretches from where they pressed. Over it: "$7.5M" and a raptor glyph with "15", the room. Past 5 across or 12 long it stops growing. | 2 | They drag over a path or pen: the ghost goes red, as a pen's does. They drag away from all paths: red, as a pen with no path. |
| 4 | They release. The fence, the gate at the end nearest the path, the drive down the middle and the halt at the far end draw themselves; a path runs to the gate. The sign at the gate reads "Raptor Safari", a glyph and "0/15", and a "+" with "$2.5M" that pulses once. | 4 | They look for a gate to place. It is placed. They miss the "+": the empty ground shows +0 and the day's number does not move. |
| 5 | They hover "+": the ghost shows "+20" guests (one raptor, one star until a yard reaches the gate). They click: a crate drops at the gate, a raptor runs out along the drive. The sign reads "1/15" and the "+" reads "$2.6M". | 3 | They buy one and stop. One raptor never breeds; nothing on screen says why until frame 6. |
| 6 | They click "+" again. Two raptors. A nest appears by the halt. | 0 | None found. |
| 7 | The sign shows a bowl, as a pen without a keeper yard does today. They place a yard; the sign's stars rise and the "+" ghost grows. | 0 | They put the yard beside the halt: the third star goes, as a pen's front does today. |
| 8 | They end the day. Next morning "+1" rises from the nest and the sign reads one more. | 1 | None found. |

The drag uses 13 words in all, 9 of them numbers. The only new names are "Raptor Safari", the owner's. Three
places can lose a stranger: a ground too small (frame 3, fixed by stretching), a lone raptor (frame 5), and a yard
too close (frame 7). The second is the worst, since nothing says that breeding needs two. The nest's first
appearance at two is the only cue, and a stranger test must check it.

## 14. Doubts

- The licence is a rule a player must notice. A greyed "+" beside a card reading "30" may read as a fault.
- The first-timer's minutes are a model on top of one stranger's pace. Only a stranger can measure them.
- Rule 11 picks the night's jobs differently from 05 rule 12 today. It adds no animal and keeps one band, but the
  night's owners may read it as a change to the night.
- Leaving out the ride, the taming and the hunt goes against three of the owner's sentences about what guests want.
- Every rule value is a guess tuned on one sim against one proxy. The follower's round 4 sits at the band's top, 80.

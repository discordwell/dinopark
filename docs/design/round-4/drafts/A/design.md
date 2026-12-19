# Seat A. 06 with numbers: the park raises the night's animals

Written 2026-12-19 by seat A of design round 4, as 06's advocate: its rules and its seven decisions
taken as given, a number put on every guess, and only what the simulation forced changed. The
simulation is [`sim.mjs`](sim.mjs) beside this file (`node sim.mjs`, about 5 s; `node sim.mjs
--ablate` takes each change back one at a time, about 40 s). Labels: *measured* (by what),
*research* (which file), *guess* (mine), *sim* (a guess the simulation moved; the old value given).

The owner, the words this answers:

> They want dinosaur experiences. They want to, like, tame and ride dinos. They want to shoot them
> (raptors are great for this). You may find yourself wanting to start a breeding operation as
> dinosaur eggs are expensive and you're not the only dinosuar park around!

## 1. What the simulation made me change

The rule of 06 that breaks first is decision 2. The rest held once priced, with these changes. Each
is taken back alone in the `--ablate` table of section 9 (*measured*).

1. **One new ground a round.** With the ride and the hunt both in round 5 the careful player takes
   the ride, its reward under 06's decision 4, and skips the hunt: 4 of its 20 parks fall under the
   floor and it meets round 5 on time on 0 of 20 seeds. Now the safari comes in round 4, the hunt and
   the hatchery in round 5 (06 had the hatchery in round 6), the ride in round 6.
2. **The asks rise** to 1400, 1925 and 2000. At 04's 1100, 1330 and 1500 the optimiser and the careful
   player stop at a safari and pens, and 12 and 11 of 20 parks fall under the floor. The best park of
   pens alone counts 1361 in round 4.
3. **The licence pays $15M more** ($55M). Without it the follower meets round 4 on time 40%.
4. **Round 5 runs three days.** With two the follower meets it on time 45%.
5. **Eggs start at $1.5M and rise 3% with each egg the player buys.** My first guess, $2.5M and 1%,
   left 5 careful parks under the floor and the follower at 55%, 50% and 75%.
6. **The site grows to 38 columns** (06 rule 7, sized). On today's parcels the follower meets round 4
   on time 20%; on the same 30 columns cut wider, 45%.
7. **A ground's way through is a stretch of the night's walk.** 06 says the track "is the lit way
   through". Read so, the pack sleeps 12 to 36 m off the walk. Read the other way, 0 of 20 parks reach
   the floor, whatever they own (need.md section 2 says the same of its row `late-30`).
8. **The hand carries the station.** A ground's track is public under s.7. When it would lie outside
   every station's cover, the ghost adds a station's $8M, and a drop that cannot be covered shows red.
   Without this, sim parks sat at 0 counted for whole rounds, as stranger I's pen previewed at "+24"
   "shut the park to 0 / 1330 once placed" (frame 205, `docs/play/first-half-i/README.md`).

Two of 05's targets cannot be shown by any day: the first-timer's median of 1 or 2 men, and no quiet
stretch over 90 s. Section 9 says why.

## 2. The idea in one sentence

**A pen shows a few animals to guests who stand outside; an experience puts guests in among many,
and every animal you add for the day is one you meet at night.** (06's sentence, kept as written.)

## 3. Rules

1. **A zoo gets old.** From round 4 every pen draws three quarters of what it drew the round before:
   x0.75, x0.56, x0.42 in rounds 4, 5 and 6 (*guess*, 06's "a quarter less"). It falls with the
   round for every pen alike, so rebuilding a pen buys nothing. Pens alone meet round 4 on 0 of 20
   seeds, even late; their median count falls 1254, 1089, 916 over rounds 4 to 6 while they keep
   building (*measured*: the pens-only player).
2. **The asks.** Rounds 4, 5 and 6 ask 1400, 1925 and 2000 guests a day, in 3 days each (*sim*: were
   1100, 1330 and 1500 in 3, 2 and 3 days). Grants $55M, $45M, $45M (*sim*: the licence's
   was $40M). Near miss, bridge and the cut stay 04's.
3. **A ground** is a strip 4 cells wide and 4 to 10 long, dragged from the guest path (*guess*). Its
   fence, gate, way through and link to the path lay themselves, as a pen's do. Land is $0.25M a
   cell (*guess*). Guests on the way through see 2 cells either side, so every cell is seen.
4. **Its crowding point** is one raptor for 2 cells or one plant-eater for 4 (*guess*; 2 cells a
   raptor is the roomy pairs of need.md table D). The ground's sign shows heads over the point.
5. **Guests a day for each animal** on a ground at three stars: safari 40, hunt 60, a tame ride
   animal 50, an untamed one 12 (*guess*). 04's stars apply (x.4, .7 or 1 for one, two or three),
   and 04's novelty by the nth ground of a use (1, .5, .25).
6. **Round 4, the safari.** The track costs $2M (*guess*). A safari of 8 holds 16 raptors.
7. **Round 5, the hunt.** A lodge stands at the gate by itself, $8M and $0.4M a day, and is a
   station under s.7 (*guess*). The hunt takes one raptor a day for every 5 on the ground, at least
   one (*guess*). It may be certified as the armoury for $4M plus $1M a weapon, half a station's $8M
   (*guess*): the cheap way to meet s.11.
8. **Eggs.** A raptor egg is $1.5M as round 4 opens, a plant-eater's $4M (*sim*: was $2.5M and $5M).
   As rounds 5 and 6 open, rivals' bids raise both by 10% to 60%, by seed (*guess*). Every egg the
   player buys raises the price 3% (*sim*: was 1%). An egg bought is an animal on the ground that day
   (*guess*). The buying card shows the price and who else is buying.
9. **Round 5, the hatchery.** $12M and $0.4M a day, on a ground with a keeper yard in reach (*sim*:
   was $10M, in round 6). While two adults are kept it adds 2 a day up to the crowding point. The rest
   sell at half the egg price (04's sale share).
10. **Round 6, the ride.** A stable stands at the gate, $6M and $0.4M a day (*guess*). A plant-eater
    kept 2 days with a keeper yard in reach is tame and carries guests (*guess*, 06's "some days").
11. **The site grows** to 38 by 20 cells. Round 4 opens columns 20 to 25, round 5 26 to 31, round
    6 32 to 37 (*sim*: was 30 columns, maxX 21, 23, 29).
12. **The night adds nothing.** A ground's way through is a stretch of the walk (05's rule 12 as
    seat A reads 06 section 4). Over the band's count the farthest packs sleep; under it, nothing.
13. **Fourth to first** is one line in the IPO letter. No rank is kept.

## 4. What the hands do

One new tile and one decision a round, and one gesture for all three: drag a strip from the path,
fill it from the buying card. Times in the first two minutes are *guess*.

**Round 4, the licence: the safari.** Gesture: a drag of 4 to 10 cells, then the card. Decision:
where and how long. A longer strip holds more raptors and costs more eggs; a strip by the works loses
its unspoilt star. Cost at the hand's first length: 32 cells $8M, the track $2M, 16 eggs $30M, each
3% dearer than the last. Afterwards: jeeps on the track, sixteen raptors on the ground, the safari's
gate sign above every pen's, each pen's sign with a small down arrow.
First two minutes: the rival's poster (5 s) and the Ministry's letter (10 s). The Safari tile pulses.
They click it, and a strip 8 long follows the cursor from the nearest gate with three stars, 16
raptors and its price (20 s). They drop it; one time in three somewhere poor, with one or two stars
(the sim's first-timer). The card opens on the drop with the count set to 16 or to what the cash
buys. Buy (20 s). The first morning shows the jeeps. About 2 minutes.

**Round 5, the headline: the hunt and the hatchery.** Gesture: the same drag, a lodge standing at
the gate by itself, then a click that puts a hatchery on a ground. Decision: buy or breed. Each
morning the hunt's sign shows fewer raptors (2 fewer on a ground of 10). A raptor egg now costs a
median $3.1M as round 5 opens for the follower (*measured*, sim). Restock by egg each morning, or pay
$12M once for a hatchery that adds 2 a day while a pair is kept. Cost: a hunt of 5 holds 10: $5M
land, $8M lodge, about $36M eggs. Afterwards: the hunt's count falls overnight and climbs back by the
hatchery's 2, the hatchery's board ticks up, the card names the rival beside the price.
First two minutes: the Tourist Board's letter (5 s), the Hunt tile pulses, the drag they learnt in
round 4 (30 s), the card, Buy. The next morning the count is two short and the egg on its sign
pulses. Three times in ten the first-timer misses it for a morning (*guess*). The Hatchery tile pulses
once the hunt ground stands.

**Round 6, the IPO: the ride, then the Ice Age project.** Gesture: the same drag for plant-eaters,
a stable at the gate. Decision: when. A ride animal draws 12 a day untamed and 50 once kept 2 days,
so a ride dropped late pays little before the bell, and it competes with more raptors and the stake.
Cost: a ride of 6 holds 6: $6M land, $6M stable, about $49M eggs at the median $7.5M a plant-eater
egg (*measured*, sim). It is the dearest guest in the game and the safest at night. Afterwards: tame
animals wear saddles and carry guests along the way through. Then 04's Ice Age project, unchanged,
with the cut inside it.
First two minutes: the underwriters' letter, now saying the park is first (10 s), the Ride tile,
the drag, the card. Two mornings later the saddles appear.

## 5. Why a zoo gets old, as the player meets it

At the end of round 3 a rival's poster comes with the verdict: "Saurian Gardens opens. Guests have
seen pens." (7 words). From round 4 every pen's gate sign carries a small down arrow beside its
guests, each round after. Nothing done to a pen stops it. Grounds draw the guests pens no longer do;
pens keep their animals, their keepers and their night. A pens-only park ends round 6 at a median
916 guests against 2000 asked.

## 6. Eggs and breeding

An egg is $1.5M at the licence (rule 8). Rivals' bids raise it as rounds 5 and 6 open, and the card
names the rival buying. The player's own buying adds 3% an egg, so a park that restocks a hunt every
morning pays more each time. Median raptor egg for the follower: $3.1M as round 5 opens, $6.7M as
round 6 opens, $6.9M at the cut; it spends $126M on eggs over rounds 4 to 6 (*measured*, sim). A
hatchery ($12M, on a kept ground with a pair) turns the ground's own animals into 2 more a day.

Buy or breed, played both ways on every seed from round 5 and scored by rounds met on time, then
money (*measured*, sim): breeding wins on 15, 10 and 12 seeds of 20 for the follower, optimiser and
careful player. For the optimiser and the careful player breeding wins where eggs rose more (median
100% and 89% over rounds 5 and 6, against 74% and 76% where buying wins). For the follower the rise
does not decide it (89% against 120%), and the sim does not isolate what does.

## 7. What each part is at night

| Built by day | In the dark | Median at the cut (follower, *measured*) |
|---|---|---|
| A pen | As 04 and 05: its animal, out or held by its fence | 6 raptors out of pens |
| A safari ground | Open ground with the park's largest pack. The track is the lit way through and a stretch of the walk | 16 raptors, all in reach |
| A hunt ground | The raptors the hunt left. Its lodge at the gate is a station with racks, in the middle of the raptors | 10 raptors, all in reach |
| A lodge certified as the armoury | The heavy gun is there too | |
| A ride ground | Tame plant-eaters. They do not attack. Whether one can carry the player is not proposed here | 0 hostile |
| A stable | A dark building. A refuge with nothing in it | |
| A hatchery | The count nobody watched. Its board shows how many the pack came to | |

## 8. The floor

The floor is 22 raptors in reach of the walk at the cut, the ceiling 40 (*research*: need.md
section 2; under 22 the skilled player kills fewer than 6). 06 guessed 20 owned, but a pack the walk
never passes is never met. Every scripted player reaches the floor for reasons of the day: round 4
cannot be met without a safari, and round 5 not on time without the hunt, so even the careful player
hunts. Where they live at the cut (median, pens/safari/hunt): follower 6/16/10, optimiser 4/18/14,
careful 0/20/14 (its pens are moated and held), first-timer 8/16/10.

A player who does not reach it gets a thinner night, and nothing is added. One first-timer park of
20 falls short (*measured*, sim, seed 1): its first drop was a one-star safari, it missed round 4,
the halved grant left no money for a hunt, and it built pens. 18 in reach. The pens-only player
holds a median 4.

## 9. The simulation

Five players, twenty seeds, from the research's parks at the end of round 3. The follower drags the
hand's first length, then takes the next move with the largest gain. The optimiser sizes grounds to
the gap and ranks by guests per dollar. The careful player keeps $4M back, moats its hunters and
certifies two armouries. The pens-only player builds pens and yards. The first-timer is the follower
who drops its first ground at random one time in three, forgets a morning's restock three times in
ten and loses the strangers' spells of time. The night is `proxy.mjs`.

```
thing to show                                      target         follower     optimiser    careful      pens only    first-timer
1 raptors out at night at the cut, median [range]  >= 22          34 [30-48]   36 [33-40]   34 [28-37]   16 [8-22]    34 [30-40]
1 parks at or over the floor in reach              20 of 20       20 of 20     20 of 20     20 of 20     0 of 20      19 of 20
1 where they live: pens/safari/hunt (median)       said           6/16/10      4/18/14      0/20/14      16/0/0       8/16/10
1 parks over the ceiling in reach                  0 (<= 40)      0            0            0            0            0
2 round 4 met by its first deadline (ask 1400)     fol 60-80%     70%          95%          40%          0%           60%
2 round 5 met by its first deadline (ask 1925)     fol 60-80%     65%          85%          60%          0%           50%
2 round 6 met by its first deadline (ask 2000)     fol 60-80%     80%          95%          90%          0%           80%
2 round 4 met at all with pens alone               0                                                     0 of 20
3 breeding wins (rounds 5-6), seeds of 20          neither all    15           10           12
3 egg rise r5-r6 where breeding / buying wins      said           89% / 120%   100% / 74%   89% / 76%
3 hatcheries built                                 some, not all  18           19           17           0            19
4 first-timer minutes, rounds 4-6, lost spells     said                                                               13.9 [9-22]
4 first-timer minutes, whole half, no lost spells  15-25 (04)                                                         14.5 [12-19]
4 the same with lost spells                        said                                                               20.2 [14-28]
5 raptors in reach (proxy)                         22-34          30           34           34           4            30
5 skilled: first nights lost of 100                <= 5           0.3          0.1          0.0          0.0          0.3
5 first-timer: first nights lost of 100            <= 20          14.0         15.8         15.8         0.8          14.5
5 men lost skilled / first-timer (mean)            0-1 / 1-2      0.1/1.1      0.1/1.3      0.1/1.3      0.0/0.2      0.1/1.1
5 men lost skilled / first-timer (median)          0-1 / 1-2      0/0          0/0          0/0          0/0          0/0
5 kills skilled / first-timer                      >= 6 / >= 3    6/8          6/9          6/9          3/4          6/8
5 rounds in the night (median)                     rule 12        54           54           54           26           54
5 longest quiet stretch, s                         <= 90          176          171          171          287          178
5 proxy targets met (median)                       all judged     10/12        10/12        10/12        8/12         10/12
```

1. **The floor: shown.** 20 of 20 for each scripted player, 19 of 20 for the first-timer, none over 40.
2. **The rounds: shown.** The follower meets rounds 4 to 6 on time 70%, 65% and 80%; 04 asks 60 to 80.
   Round 6 sits on the edge. Pens alone meet round 4 on 0 of 20 seeds, even late.
3. **Buy or breed: shown.** Neither wins on every seed for any player.
4. **Length: shown, on the click model's guesses.** Rounds 1 to 3 from the follower's files take 6.2
   minutes by the same seconds. The whole half is 14.5 minutes without lost spells, half a minute under
   04's 15 to 25, and 20.2 with the spells the strangers lost. Today's rounds 4 to 6 with scenes take
   8.8 by the same seconds, before the 25 minutes stranger I lost on scenes alone (builder.md).
5. **The night: shown, but for two targets no park can meet.** In reach 30 to 34, lost nights 0.3
   skilled and 14 to 16 first-timer, kills 6 and 8 to 9. On every park the first-timer's median men is
   0 (target 1 or 2; the mean, 1.1 to 1.3, is inside) and the longest quiet stretch about 175 s (target
   90). need.md says no row of its grid meets either at any count from 10 to 52, so no number of
   raptors can buy them; they are 05's to settle. Over 80 parks the first-timer's lost nights pass 20
   on 4 and the kills miss on 1 (the sim's `proxy targets missed` line).
6. **The drag: section 13**, in words. No stranger has played it.

A first-timer's rounds 4 to 6 as printed (seed 3; 19.0 minutes, whole half 25.2), days joined:

```
r4 day 5: drags a safari ground 4x8 (16 raptors), 3 stars
r4 day 6: restocks safari +4   r4 day 7: restocks safari +5   r4 day 8: pen: gallimimus
r5 day 9: drags a hunt ground 5x4 (10 heads), 3 stars; pen: gallimimus
r5 day 10: builds a hatchery on the hunt ground; pen: gallimimus   r5 day 11: restocks hunt +1
r5 day 12: pen: velociraptor   r6 day 13: drags a ride ground 4x6 (6 heads), 2 stars; yard
r6 day 14: pen: velociraptor
outcomes r4 late (1443), r5 late (1944), r6 first (2043); the cut by part on day 15: 38 raptors out
(pens 12, safari 16, hunt 10), 26 in reach, 61 rounds
```

`node sim.mjs --ablate` takes one change back at a time (floor: parks at the floor for follower,
optimiser, careful, first-timer; then each player's share met on time, rounds 4/5/6):

```
change                                                     floor        follower r4/5/6  optimiser    careful      breed wins  ft lost  in reach
seat A as written                                          20/20/20/19  70/65/80         95/85/95     40/60/90     15/10/12    14.5     30
06's order: ride and hunt in round 5, hatchery in round 6  20/20/16/19  70/60/60         95/90/95     40/0/55      17/18/12    16.6     32
today's asks 1100/1330/1500                                20/12/11/19  90/100/100       100/100/100  100/100/85   7/20/9      12.9     28
no extra $15M in round 4                                   20/20/16/20  40/60/70         60/80/95     5/15/55      19/10/16    14.9     30
round 5 two days                                           20/20/20/20  70/45/85         95/60/95     40/40/80     13/10/10    14.9     30
eggs $2.5M, own bid 1%                                     20/20/15/20  55/50/75         65/85/100    10/20/55     17/12/19    14.9     32
hatchery $20M                                              20/20/20/19  70/60/50         95/90/80     40/60/80     7/4/6       14.5     29
today's parcels, 30 columns                                15/18/16/14  20/5/35          75/45/70     35/40/45     18/15/12    14.0     30
the same 30 columns re-cut                                 19/20/19/19  45/40/65         90/65/80     30/50/80     20/13/15    14.9     32
rule 12 unamended: pack spread over the ground             0/0/0/0      70/65/80         95/85/95     40/60/90     15/10/12    0.5      10
```

## 10. 06 section 7, decision by decision

1. **Rounds 1 to 3 stay a zoo; the experiences are rounds 4 to 6, one each.** Stands, and the
   simulation made "one each" literal: one new ground a round.
2. **The ride and the hunt arrive together.** Overturned (section 1, item 1).
3. **Scenes go.** Stands.
4. **Tame animals are harmless at night.** Stands, now in round 6, where it costs no raptors.
5. **The lodge's racks are the night's rounds; the lodge may be the armoury.** Stands, at $4M + $3M.
6. **Rivals are a letter, an egg price and a pen that draws less.** Stands: a poster, a rise of 10%
   to 60% a round on the card, x0.75 a round on every pen.
7. **The night adds nothing.** Stands. Every scripted park reaches the floor through the rounds.

## 11. Decisions that are mine, for the owner to overturn

1. A ground is a strip 4 cells wide, dragged by its length. One gesture covers safari, hunt and ride.
2. The way through runs down the strip's middle and is a stretch of the night's walk.
3. The pens' decline follows the round and is the same for every pen.
4. The hand offers a first length: safari 8, hunt 5, ride 6.
5. The lodge is a station under s.7, so a hunt can carry its own cover.
6. The hatchery needs a keeper yard in reach. Breeding is a keeper's job, as Kept is.
7. The Ice Age's moat kind counts pens only, so a park with grounds can still earn it.
8. Eggs arrive as animals the same day. The buying card is the only new screen.
9. The rival is named Saurian Gardens, an invented name.
10. The site grows to 38 columns, the night's map with it.

## 12. Kept, reworked, deleted

Kept: rounds 1 to 3, pens, species, fences, the hand, stars, sirens, the Act, the advisor and its
three lines word for word, near miss and bridge, the Ice Age project, the cut, the morning after.

Reworked:
- `ROUNDS`: asks 1400, 1925, 2000; round 5 three days; the licence's grant $55M; maxX per rule 11.
- `FB_SITE` and `SITE` (scale.ts) to 38 by 20. `SITE` is read by 26 files, the night's map among them
  (*research*: builder.md section 5 item 7). The largest cost here.
- Letters: the Tourist Board's "A scene draws 25% more guests." becomes "Guests will pay to hunt."
  The underwriters' gains "The others closed or fell behind. You've gone from fourth to first!"
- lane/core's `grounds.ts` takes a ride use and these prices; the palette gains Safari, Hunt, Ride
  and Hatchery tiles and a buying card whose price moves.
- 05 rule 12 loses its adding hands (as 06 asks), and a ground's way through joins the walk.

Deleted: scenes, about 170 source lines and their tests (the list in builder.md section 5 item 5),
with `SCENE_BONUS`, `STAR_ROUND.scenes` (first-half-check finds the headline by it and must change),
`LETTER_NOTE.tourism`, the banner art (`brochure/scene.ts`, 122 lines) and `prop.sign.scene`. The
night's added raptors, once rounds 4 to 6 stand.

New art: a raptor egg and a plant-eater egg; the buying card; an open safari truck on a track; a
hunt lodge with a hide, seen from above with no weapon drawn larger than a guest; a stable and saddles
for gallimimus, stegosaurus and triceratops; a hatchery with its board; the rival's poster; a down
arrow for the gate sign; the ground's strip floor. The mammoth is on art/mammoth already. The day's
words avoid every `SPOILERS` entry ("shoot", "rifle", "ride out" and "with you" among them).

## 13. The drag, frame by frame

A stranger's first ground, round 4, day 1. Words on screen counted in brackets; numbers and icons
are not counted.

1. **The poster and the letter.** The rival's poster over the verdict card [7] (section 5); one click
   closes it. The Ministry: "Operate under the Dinosaur Parks Act." [7], and s.7 as 04 has it [12].
2. **The tile.** A new tile at the head of the palette, a raptor on grass, labelled "Safari" [1],
   pulsing. Every pen on the map has a small down arrow on its sign. Going wrong: they place pens as
   in rounds 1 to 3. The gauge then stays short, and the advisor's arrow points at the tile.
3. **The ghost.** Clicking the tile puts a strip 4 wide and 8 long on the cursor, its near end on
   the closest path cell, fence, gate and track drawn faint. Beside it: three star icons, a raptor
   icon with 16, "raptors" [1], "guests" [1] with 640, and the price $10M. Going wrong: the strip lies
   across works or a pen. It goes red, and the nearest place it fits glows, as 04's hand does.
4. **The drag.** Pressing on a cell fixes the gate end; dragging along the path stretches it 4 to 10
   cells. The numbers change as it grows: 2 raptors and $1M of land a cell of length. Where it would
   leave the track outside every station's reach, a red ring and a station ghost appear and the price
   gains $8M. Going wrong: a drag across the path's direction makes a strip 4 long; it still works.
5. **The drop.** Release lays the fence, gate, track and link, and opens the buying card.
6. **The card.** An egg, "Raptor egg" [2], $1.5M, a count set to 16 or to what the cash buys, a
   total, and "Buy" [1]. Going wrong: they close it. The ground's sign reads 0/16 with a pulsing egg
   that reopens the card, and the ground draws nothing.
7. **The ground.** Buy drops the eggs onto the ground and they hatch. The sign reads 16/16. The next
   morning jeeps run the track and the gate sign's guests stand above every pen's.

Words new to the drag: 6 ("Safari", "raptors", "guests", "Raptor egg", "Buy"). With the poster,
the letter and s.7 the round shows 32, the count the sim's clock uses. No sentence tells the player
what to do. The weak frames are 3 and 6. A strip that will not go where it is tried is the sim's
round-4 lost spell (one time in three, 3 minutes, *guess* from stranger L's keeper yard that would not
fit, 4 minutes). A card closed unbought leaves an empty ground with a pulsing egg; the sim does not
model it.

## 14. Doubts

- Two of 05's targets fail on every park and need.md says no day can meet them.
- The floor rests on the reading that a ground's way through is part of the night's walk. Without it
  no park reaches the floor.
- The land is a grid approximation of 04's placing, links and cover; the players' heuristics are
  mine; twenty seeds. The follower's round 6, at 80%, sits on the band's edge.
- Guests a head, egg prices, the hunt's take and the hatchery's rate are guesses tuned against each
  other. Other settings may pass as well.
- The first-timer's minutes are a click model of guesses, checked against no person.
- Growing the site changes the night's map, which is read in 26 files.
- The careful player meets round 4 on time 40%, under the follower's band.
- The art job must show guests hunting from above with nothing that hints at a first-person game.

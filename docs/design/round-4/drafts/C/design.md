# Seat C. The drive, the hunt and the ride, in the advisor's order

Written 2026-12-19 by seat C of design round 4, blind to the other seats. It answers
`/home/user/coordinator/jobs/experiences/brief.md` in 06's shape and replaces 04's rounds 4 to 6. Every number
carries its source: *measured* (by `sim.mjs` beside this file, unless named), *research* (with its file), or
*guess*. The simulation section (10) says what the sim made me change.

The owner, whole:

> we need the hostile dinosaur pool to draw from the pool of dinosaurs in your park. We may need to think about having attractions that have more dinos (e.g. a Raptor Safari where there are large open spaces. Like maybe you start with narrow zoo-like attractions with a few dinosaurs in cages to get the hang of the game but this is going to get old and having people fly out to see a dino zoo is going to get old. They want dinosaur experiences. They want to, like, tame and ride dinos. They want to shoot them (raptors are great for this). You may find yourself wanting to start a breeding operation as dinosaur eggs are expensive and you're not the only dinosuar park around!

> at some point the game should mention that you're now the top dinosuar-based attraction in the world; the others have either closed because of accidents or fallen behind because they were too boring.
> you've gone from fourth to first!

## 1. The problem this answers

The night needs 22 to 34 raptors awake within 48 m of the walk, in pairs about 4 cells of ground apart
(*research*: `research/night/need.md`). The scripted parks own 6 raptor heads at the end of round 3 (*research*:
`research/parks/`). The day has to lead every player to own the rest, near a walk, for reasons of the day.

The advisor already says the order, in one of his three lines: "Personally I recommend giving people what they
expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!"
Raptors scare: first from a car on a track, then through a hunting party. A diplodocus eats from a hand: that is
the ride. This design follows his sentence.

## 2. The idea in one sentence

**A ground is a pen dragged long, with a lit track down its middle: guests come in at its front gate to drive, hunt
or ride among the animals, keepers feed them from its back gate, and every animal on it stands beside the way you
will walk at night.**

## 3. Rules

1. **A zoo gets old.** From round 4's letter every pen draws 65 % of what it drew; 60 % in round 5, 50 % in round 6
   (*guess*, tuned: at 70 % one pens-only park met round 4 through the bridge). Each gate sign shows a yawn.
2. **A ground.** A strip 5 cells across with its track down the middle, dragged out from a front gate. A raptor
   ground is 9 to 11 cells long, a plant-eater ground 6 to 11 (*guess*, tuned). It costs $0.5M a cell of length
   plus its ways (*guess*, tuned from $0.8M). Its fence, gate, track, path and lane lay themselves. The hand shows
   red where no station, standing or placeable, would reach the track (s.7), or no building fits at the front gate.
3. **Room, and one raptor ground.** A cell of length holds 2.5 raptors (*research*: need.md, a pair to about 4
   cells of ground), 2 gallimimus, 1 stegosaurus or triceratops, or 0.5 diplodocus (*guess*). So a raptor ground
   holds 22 to 27. A park has one raptor ground (*guess*: it keeps the night at 34 or under).
4. **Guests on a ground** are its heads times a draw a head (raptor 24, gallimimus 8, stegosaurus 16, triceratops
   18, diplodocus 30; *guess*), times 04's star share and novelty (*research*: `data/rounds.json`). Its stars are
   04's: seen (the gate on the path), kept (the back gate in lane reach of a keeper yard), unspoilt (no works within
   2 cells of the front gate). Every animal stands within 2 cells, 48 m at night, of the track.
5. **Eggs.** The egg card sells eggs; one dropped on a ground hatches there next morning. A raptor egg costs $1.5M
   at round 4's opening; gallimimus $0.6M, stegosaurus $1.2M, triceratops $1.5M, diplodocus $3.0M (*guess*). Each
   morning the rivals move every price by the seed's trend, −2 % to +8 % a day, ±3 % (*guess*). Each egg you buy
   adds 0.5 % for good (*guess*). Round 4's letter brings a crate of 12 raptor eggs (*guess*).
6. **The hatchery** ($10M, $0.4M a day; *guess*) stands at a ground's back gate. It lays 1 egg a day into the
   ground while there is room. An egg with no room sells at half the price. A ground with a hatchery cannot be
   dragged longer.
7. **The hunt** (round 5). A lodge ($8M, $0.4M a day; *guess*) at a raptor ground's front gate. Its board takes 1,
   2 or 3 parties a day. A party needs 4 raptors on the ground, brings 120 guests at 3 stars, and pays $1M for
   one raptor, taken only from the heads over 22 (*guess*). The lodge is a station. It can be certified as the
   armoury for $4M (*guess*; a station costs $8M, *research*).
8. **The ride** (round 6). A stable ($8M, $0.4M a day; *guess*) at a plant-eater ground's front gate. An animal
   there is tame after 1 day (gallimimus), 2 (stegosaurus, triceratops) or 3 (diplodocus), and then draws 24, 45,
   50 or 110 guests (*guess*). Raptors are never tame.
9. **When a day falls short with the raptor ground full**, the advisor names the next thing: drag its far gate
   out, up to 11; at 11, a ground of plant-eaters (rounds 4 and 5). In round 5 that waits for the tyrannosaur.
10. **The themed viewing tower** (today's scene, kept as the owner put it). From round 2 a pen's front, or a
    ground's, can be raised to a tower ($4M, *guess*) where 3 kinds sharing a mark have fronts within 3 cells. Each
    pen or ground of that mark in its view draws 25 % more (*research*: `SCENE_BONUS`, `STARS.sceneCells`,
    `SCENE_SPECIES`). A second tower over the same sights with the same mark adds nothing. The marks are cretaceous,
    jurassic, hunter, grazer, large and colossal (R145: no small).
11. **The rounds' numbers.** Asks 1100, 1625, 1950 (round 4 kept; 5 and 6 *guess*, tuned from 1330 and 1500).
    Grants 50, 45, 45 ($M; round 4 *guess*, was 40). Days 3, 2, 3 (kept). The site grows east to 40 columns:
    round 4 opens to column 29, round 5 to 33, round 6 to 39 (*guess*, tuned).
12. **The night** keeps 05 as amended. One change to rule 12's choice of places: a raptor ground's far gate is
    always a job, and the walk to it goes down the lit track. The band passes over a place that would take the
    walk past 2,100 m while another will do (R99's range).

## 3a. How each thing is taught

Each line comes once, at the moment named, in the advisor's chat. It can be ignored. No word is shown before it.

| Thing | The moment | The line | Words |
|---|---|---|---|
| Tower (round 2) | the first pen placed with its front within 3 cells of another's | the owner's own, as written in his notes and 06 section 3a | 67 |
| A zoo gets old | the first pen placed in round 4, or round 4's first day's end, whichever is first | "Folks have seen pens now. The other parks let them in among the animals." | 14 |
| Ground | the first ground let go | "Eggs hatch overnight. The longer the ground, the more it holds." | 11 |
| Egg price | the first morning a price rises | "Eggs went up. The other parks are buying too." | 9 |
| Short and full | a day short with the raptor ground full | "It's full. Drag the far gate out and it holds more." | 11 |
| Second ground | the same, at 11 long | "It can't go longer. Plant-eaters draw crowds too." | 8 |
| Hunt | the first party's day ends | "Hunting parties pay well. Each one takes a raptor." | 9 |
| Lodge as armoury | the tyrannosaur placed with a lodge standing | "The lodge can be certified as the armoury. It costs half." | 11 |
| Ride | the first animal tame (a saddle appears on it) | "That one eats from your hand now. Guests will pay to ride it." | 13 |
| Hatchery | an egg first costs a quarter more than at round 4 | "Eggs cost a quarter more than they did. A hatchery lays our own." | 13 |

## 4. The hands, round by round

**Round 4, the licence: the drive.** *Gesture*: pick the crate on the palette, press beside the path, drag away.
*Decision*: where and how long. Long holds more raptors and costs land the Ice Age wants later; a back gate near a
yard keeps the kept star; works near the front gate spoil it. *Cost*: $6.6M to $8.3M with its path and lane on 8
of the follower's first 10 seeds, $11M and $18M on 2 far spots (*measured*), then eggs at $1.5M. *The screen*:
nests fill as eggs drop; next morning raptors walk the ground and a small bus runs the track; the gate sign's
number climbs while the old pens' signs yawn.
*First two minutes*: the Ministry's letter, with a rival's poster and a crate drawn on it (20 s). The Act's three
buildings as today (about 60 s, *guess*). The crate tile pulses once; the stranger picks it and drags (section 11).

**Round 5, the headline: the hunt.** *Gesture*: pick the lodge, drop it on the raptor ground's front gate (it
snaps there); click the board's tokens for 1 to 3 parties. *Decision*: parties against heads. Each party adds
guests and $1M and takes a raptor over 22, which an egg or the hatchery must replace. *Cost*: $8M, $4M more to
certify it when the tyrannosaur arrives. *The screen*: at the day's end a khaki party walks back along the track
behind its guide; the head count drops by the parties; the sign adds the hunters. The player never aims, and no
view leaves the isometric park. *First two minutes*: the Tourist Board's letter, "Give the papers a headline."
(5 words). The lodge and the tyrannosaur are new in the palette; the lodge outline glows over the raptor ground's
front gate when picked. Most players place it, then the tyrannosaur, then hear the armoury line.

**Round 6, the IPO: the ride.** *Gesture*: the round 4 drag again, for plant-eaters, then the stable on the new
ground's front gate, the round 5 gesture again. *Decision*: which animal. A gallimimus is tame after a day and
draws 24; a diplodocus takes 3 days, the whole round, and draws 110. *Cost*: $6M to $24M for the ground, most
of it the path and lane out to the new columns (*measured*: follower seeds 1 to 10), $8M the stable, eggs $0.6M
to $3.0M. *The screen*: a saddle appears on each animal as it turns tame; guests sit on its back and walk the
track. *First two minutes*: the underwriters' letter as today. The ground tile carries a
plant-eater's egg; the drag is known. The Ice Age project opens as in 04 section 8, and the cut stays inside it.

## 5. Why a zoo gets old

The player meets it at round 4's letter. The Ministry's letter carries a second picture: a rival's poster, a bus
among raptors. From that letter every pen's gate sign carries a small yawn, and the pens draw 65 % of before
(rule 1). The count at the first day's end shows it: 694 of 1100 from pens on the follower's seed 1 park
(*measured*). What the player can do is the crate beside the yawn. The pens-only player never meets round 4: its
best days by the three deadlines are 811, 986 and 999 (medians, *measured*) against asks of 1100, 1625 and 1950.
A pen keeps its use. It counts toward a tower, the tyrannosaur lives in one, and its gate sign still adds to the
count.

## 6. Eggs and breeding

An egg costs what the rivals make it cost. The card shows each kind's egg, its price, and an arrow since
yesterday; when the rivals pushed it, their poster's colour sits beside the arrow. On some seeds the rivals'
trend is near flat; on others prices triple by the cut (*measured*: raptor eggs ×0.8 to ×3.2 at the cut).

A hatchery is $10M at the back gate. It pays when eggs are dear and days are many. The hunt is what makes it
matter: each party takes a raptor, and one egg a day replaces one. Buying wins where prices stay low; breeding
wins where they climb and parties run every day. Played both ways on all 20 seeds, breeding beat buying on 7 of
the follower's seeds and buying on 12; on the optimiser's, 3 and 14, with 3 ties (*measured*). Neither wins every
seed. The hatchery's board shows how many it has laid. That count matters at night (section 8).

## 7. The floor

Every player who meets round 4 comes to own 22 or more raptors, for the day's own reasons. Round 4's ask cannot be met by pens alone
(rule 1), and the only thing round 4 adds is a raptor ground. Its hand will not let go under 9 cells, which is 22
raptors full. The letter's crate gives 12 of them; the gate sign climbs with each egg, so players fill it. The hunt
takes only over 22. One ground a park, at most 11 long, keeps the night at 34 or under.

*Measured*: at the cut the follower owns 31 [28 to 39] raptors, 25 of them on its ground; the optimiser 33, the
careful player 31. In reach of the walk: 30 [24 to 34], 31 [27 to 33], 25 [23 to 27]. No scripted park is under
22. Each park's log says where they live, for example follower 1: "25 on the raptor ground (columns 22-26, rows
9-18); 6 in a raptor pen at 7,5 (out at night)" (`node sim.mjs --parks`).

A player who builds only pens misses rounds 4, 5 and 6 and owns 12 raptors, 6 in reach (*measured*). Their night is
short and thin, and the night adds nothing (06 decision 7, kept). The order holds: such a park has not met a round.

## 8. What each part is at night

| Built by day | In the dark |
|---|---|
| A raptor ground | Open ground with the park's pack on it, in pairs, 1.5 cells either side of the track (36 m). Its far gate is always a job |
| The lit track | The lit way through the pack. The walk goes down it to the far gate |
| A plant-eater ground | Large animals, stunned and not killed (05 as amended). Untamed ones roam |
| A stable | Its tame herd is calm: they do not attack. They stand in the way |
| A hunting lodge | A station: lit, a refuge, a rack (05 rule 12: rounds 1.6 a raptor awake, racks hold 12). Certified, it holds the heavy gun and a double share |
| A hatchery | "The count nobody watched" (06). Its board shows how many it laid. Eggs on the ground at the cut stay eggs |
| The crate and the egg card | Nothing. The night adds no animal and hatches none |
| A themed viewing tower | A dark landmark, seen from far. Not in the proxy |

## 9. Fourth to first

It goes on round 5's met card. Round 5 is the headline, so the card is a newspaper front page: the park on it,
the headline "From fourth to first" (4 words), and one line, "The top dinosaur attraction in the world. Its rivals
closed or fell behind." (13 words). The rivals' posters from round 4's letter are pinned beside it, stamped
"Closed" (1 word). If round 5 is missed, the same line goes in the IPO's letter. Nothing keeps a rank on screen.

## 10. The simulation

`node sim.mjs` in this folder, about 20 s, one process. It plays rules 1 to 12 on the end-of-round-3 parks of the
three scripted players, seeds 1 to 20, with the pens-only player and a first-timer on the follower's parks. The
first-timer is the follower with the strangers' slips (a short drag, a forgotten yard, half the eggs, every permit,
a slow ride, a late stable, a skipped tower, a misplaced click) and the time model in its header. Its night is
`research/night/proxy.mjs` on each park at the cut. The table, as printed:

```
20 seeds, median [range]                     follower            optimiser           careful             pens only         first-timer           target
r4 met at the first deadline, %              75                  90                  60                  0                 60                    follower 60-80, opt. 85-95, pens only 0
r5 met at the first deadline, %              65                  85                  0                   0                 80                    follower 60-80
r6 met at the first deadline, %              70                  60                  55                  0                 50                    follower 60-80
best day by r4 / r5 / r6 deadline            1122 / 1650 / 2078  1289 / 1850 / 2087  1107 / 1474 / 1971  811 / 986 / 999   1119 / 1729 / 1844    asks 1100 / 1625 / 1950
rounds 4-6 with a breach day                 1/60                2/60                1/60                5/60              2/60
r4 met by pens alone, %                      0                   0                   0                   0                 0                     0
raptors owned at the cut                     31 [28-39]          33 [28-33]          31 [29-33]          12 [12-12]        31 [28-37]
  of them on open ground                     25 [22-28]          27 [22-27]          25 [23-27]          0 [0-0]           25 [22-28]
raptors in reach of the walk                 30 [24-34]          31 [27-33]          25 [23-27]          6 [2-12]          30 [24-34]            22-34 (need.md)
parks under 22 in reach                      0/20                0/20                0/20                20/20             0/20                  follower, opt., careful 0
walk runs down the raptor track              20/20               20/20               20/20               0/20              20/20
walk, m                                      1739 [1592-1988]    1810 [1519-2055]    1701 [1524-2049]    1910 [1743-2070]  1808 [1592-2063]      1500-2100
night: skilled lost /100                     0 [0-0]             0 [0-0]             0 [0-0]             0 [0-0]           0 [0-0]               5 or fewer
night: first-timer lost /100                 17 [9-22]           18 [14-20]          11 [8-14]           1 [1-2]           17 [9-20]             3 to 20
night: ft men, median (mean)                 0 (1.1)             0 (1.2)             0 (0.9)             0 (0.2)           0 (1.1)               1 or 2
night: skilled kills                         6 [6-6]             6 [6-6]             6 [6-6]             3 [2-4]           6 [6-6]               6 or more
night: rounds in the park                    50 [42-62]          53 [45-53]          40 [37-43]          19 [19-19]        50 [45-59]            1.6 a raptor awake
night: quiet stretch, s (longest)            193 [187-229]       187 [185-201]       220 [201-238]       293 [281-300]     197 [183-223]         90 or less
night: proxy targets met                     10 [9-10]/12        10 [10-10]/12       10 [10-10]/12       8 [8-8]/12        10 [9-10]/12
cut on R6 day (part/bell)                    1 (19/1)            1 (18/2)            2 (20/0)            1 (15/5)          1 (19/1)              unpredictable
towers at the cut (parks with one)           5 (5/20)            4 (4/20)            14 (10/20)          19 (11/20)        5 (5/20)
hatchery built, parks                        9/20                0/20                18/20               0/20              8/20
eggs bought / bred / hunted                  39 / 0 / 12         43 / 0 / 12         31 / 7 / 15         0 / 0 / 0         37 / 0 / 10
egg price at the cut, x                      1.2 [0.9-2.1]       1.3 [0.8-3.1]       1.2 [0.9-3.2]       1.2 [0.7-2.8]     1.3 [0.9-2.2]
breed beats buy / buy beats breed / tie      7 / 12 / 1          3 / 14 / 3                                                                      neither on every seed
first-timer minutes r1-3 / r4-6 / all                                                                                      30 / 28 / 59 [49-67]  all 15-25 (04)
  today's r4-6, same model (stranger I: 70)                                                                                41 [22-52]
```

Against the six things:

1. **The floor**: shown. No follower, optimiser or careful park is under 22 in reach; each logs where its raptors
   live.
2. **Rounds 4 to 6**: shown. The follower meets them 75, 65 and 70 % of the time at the first deadline. Pens alone
   meet round 4 on no seed, also with the bridge. The careful player misses round 5's first deadline on every seed:
   it waits for $15M over the tyrannosaur's price, meets the round late or by the bridge on 17 seeds, and misses it
   on 3. The optimiser meets round 6 less often than the follower
   (60 %): it stakes three Ice Age parts a day and spends on them.
3. **Eggs against breeding**: shown (section 6).
4. **The first half's length**: measured, and 04's 15 to 25 minutes is not met. Under a model built from the
   strangers' own times, rounds 1 to 3 alone take 30 minutes. Rounds 4 to 6 take 28, and all six 59 (49 to 67 for
   8 first-timers in 10). Today's rounds 4 to 6 take 41 under the same model, and took stranger I 70. The towers
   are in: 45 s to learn in round 2, and built where a first-timer finds a spot. The model's every second is a
   guess.
5. **The night**: 10 of 05's 12 targets on every scripted park. Two are missed on every park, as need.md says they
   must be on any row: the first-timer's median men (0, where 1 or 2 is asked; it is 0 below about 38 in reach) and
   the 90 s quiet stretch. One follower park loses 22 first nights of 100, 2 over.
6. **The drag**: section 11.

**What the sim made me change**, in the order it did:
1. Round 4's grant from 40 to 50 with the crate of 12. A grant of 65 let pens-only parks meet round 4 on 3 seeds.
2. Raptor room from 2 to 2.5 a cell, need.md's spacing. At 2, grounds held too few.
3. The site from 30 to 40 columns. Narrower parcels left 6-long grounds and no room for the Ice Age (bell cuts on
   about 10 of 20 parks fell to 1 to 3).
4. A raptor ground's far gate always a job (rule 12). Without it the band seldom walked the ground: in reach 14.
5. Stations first in the Act, and the hand's red for a track no station can reach. Grounds breached s.7 for days.
6. Only velociraptors count as raptors, as the data has them. A dilophosaurus second ground had put 52 in reach.
7. One raptor ground, and the second ground of plant-eaters (rule 9). A ground length cap of 11 (from 12): the
   optimiser stood at 36 in reach.
8. A raptor ground's least length from 6 to 9: one follower park had 19 in reach.
9. The lodge keeps 22: a careful park was hunted down to 21 by the cut.
10. Ground price from $0.8M to $0.5M a cell: the follower met round 4 at 50 %, now 75 %.
11. Pens draw 65 % in round 4 (from 70 %) and round 4's ask back to today's 1100 (from 1150): one pens-only park
    met round 4 through the bridge.
12. Asks for rounds 5 and 6 from 1550 and 1900 to 1625 and 1950: the follower met them 90 and 85 %.
13. A ground needs room for its building at the front: an optimiser ground never got its stable.
14. The band's walk kept under 2,100 m: six follower walks ran over.

## 11. The drag, frame by frame

A stranger at round 4's opening, the Act's buildings placed. Words on screen are counted; the HUD's count, cash
and day button are today's and not counted.

1. **The crate.** The palette has a new tile: a crate of eggs with "12" on it. It pulses once. Words: 1.
2. **Picked up.** The hand carries a gate with a strip outline behind it, 5 cells across and 9 long. Twelve nests
   are drawn in it, the rest empty. Under the hand: "12/22" and "$4.5M". The outline is red over water, ridge,
   pens, a spot no station reaches, or ground with no room for a building at the gate. Words: 2.
3. **Pressed.** The press sets the gate. The gate turns to face the nearest path. Moving away stretches the strip a
   cell at a time; the numbers become "12/25", "$5.0M", then "12/27", "$5.5M". Past 11 the strip stops. Pulled back
   under 9 it turns red. Words: 2.
4. **Let go.** Fence, gate, lamps along the track, path and lane lay themselves with today's laying sound. The 12
   eggs sit in nests. The gate sign shows "0" and the guest icon. The advisor: "Eggs hatch overnight. The longer
   the ground, the more it holds." Words: 1 + 11.
5. **Stocking.** The egg card shows a raptor egg and "$1.5M". A click drops one into a nest; the sign under the
   hand reads "13/25". Words: 2.
6. **Next morning.** Hatchlings walk the ground. A small bus runs the track. The sign reads "336". Words: 1.

Total: 9 numbers and 11 words, all after the drag is done. Where a stranger can go wrong: dragging along the path
(the gate turns to it, the strip still goes the other way); dragging into a corner (red, so they move); leaving
the nests empty (the nests show it, and the sign stays low); a back gate far
from a keeper yard (two stars, as a pen); works by the front gate (as a pen).

## 12. Kept, reworked, deleted, and the new art

Kept: rounds 1 to 3; the Act and its sections in rounds 4 and 5; the tyrannosaur in round 5 with its line
"Underwhelmed? That’s apex predators for you."; 04's stars and novelty; stations, the armoury and certifying; the
Ice Age and the cut inside it (04 section 8); the morning after; naming (any animal on a ground can be clicked and
named, as in a pen); the advisor's three lines where they are.

Reworked:
- ROUNDS 4 to 6: asks, grant, parcels (rule 11). The site to 40 columns (`SITE` is read by 26 files).
- Scenes become the tower (rule 10): `scenesOf` and the bonus stay, keyed to built towers; `prop.sign.scene`
  becomes the tower; the gold "Hunters 2 of 3" line becomes the mark's icon with three pips; they arrive in round 2.
  first-half-check line 387 is re-keyed from `STAR_ROUND.scenes`.
- Round 5's letter: "Give the papers a headline." in place of "A scene draws 25% more guests."
- `park.herd` (the mammoths' ground) is the ground's model in the core.
- The palette: the crate, the ground hand, the egg card.

Deleted: the word "scene" from every screen (`SCENE_NAME`, the advisor's scene lines at fbWords 96-97);
`LETTER_NOTE.tourism`; the `small` mark (R145). The cost is a few dozen lines (*guess*); the rest of the scene
code stays.

New art, all bright: the ground's fence strip and front and back gates (`ground.drive` exists); lamps along the
track; nests and eggs; the egg crate (`prop.crate` exists); the egg card's eggs and arrows; the hatchery; the
hunting lodge with its party board; a hunting party walking with a guide; the stable with saddles; a saddled
animal with guests on it; the small bus on the track (`vehicle.shuttle` exists); the yawn on a gate sign; the
rivals' posters and the "Closed" stamp; the newspaper front page; the tower, one look per mark (six).

## 13. 06 section 7, decision by decision

1. **Zoo first, one experience a round**: stands. Rounds 4, 5 and 6 add the drive, the hunt and the ride.
2. **The ride and the hunt together**: overturned. They come apart, the hunt in round 5 and the ride in round 6.
   One new gesture a round, and round 6 repeats round 5's (a building on a ground's front gate). The lodge also
   meets the tyrannosaur's s.11 cheaply in the round the tyrannosaur arrives.
3. **Where the tower is taught**: round 2, at the owner's moment, with his line as written. Round 5 already holds
   the tyrannosaur and the hunt. The tower is a zoo thing and belongs with the pens.
4. **Tame animals harmless at night**: stands, narrowed. Only plant-eaters tame. Raptors never do.
5. **The lodge's racks are the night's rounds, and the lodge may be the armoury**: stands. The lodge is a station.
6. **Rivals as a letter, an egg price and a pen that draws less**: stands. First place moves from the IPO's letter
   to round 5's met card, the newspaper the headline round is named for.
7. **The night adds nothing**: stands.

## 14. Decisions that are mine, for the owner to overturn

1. The advisor's line sets the order: drive, hunt, ride.
2. One raptor ground a park, 9 to 11 cells long. This builds the night's floor and ceiling into the drag.
3. The lodge takes only raptors over 22.
4. A raptor ground's far gate is always a job at night.
5. Eggs hatch overnight on the ground they are dropped on. No grown animal is bought for a ground.
6. Round 4's letter brings 12 raptor eggs.
7. The tower comes in round 2.
8. The site grows to 40 columns.
9. Fourth to first is a newspaper front page on round 5's met card.

Doubts. The careful player never meets round 5 at the first deadline. Rounds 2 and 3 now have towers and were not
simulated with them. The first half is 59 minutes under the model, against 04's 15 to 25. Every draw a head, egg
price and tame day is a guess, and the sim's map east of column 30 repeats parcel 6's terrain (a guess).

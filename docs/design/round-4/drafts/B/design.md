# Seat B. The night's park, raised by the day

Written 2026-12-19 by seat B of design round 4, in 06's shape. Seat B starts from the night: what
`../../research/night/need.md` says a park must own, and the fewest rules of the day that make every player
own it for reasons of the day. `sim.mjs` beside this file plays the rules (section 13). Labels: *measured*
(by what), *research* (which file), *guess* (mine), *tuned* (mine, moved by the simulation).

## 1. The problem this answers, from the night backwards

The night needs three things from a park (`need.md` section 2, *research*):
- 22 to 34 raptors awake within 48 m of the night's walk, the door's pair included. Under 17 the
  first-timer loses under 3 nights of 100. Over 40, over 20 are lost.
- The raptors in pairs about 48 m apart: 4 cells of ground a pair, 2 a head (cells of 24 m at night).
- 3 to 5 large animals by the walk, and racks at stations: 1.6 rounds a raptor awake.

Today's parks own 0 to 14 raptors (06 section 1, *research*), in pens about 96 m off the walk (*guess*).
A pen holds too few and stands too far away. The day has to give raptors a home that holds many, keeps
every one near a path, and spaces them in pairs.

## 2. The idea in one sentence

**A ground is a strip no wider than five cells with the guests' track down its middle, so every raptor
the day puts on it to be seen from the track is one the night's walk passes within earshot.**

04's sentence stays true for pens. Three rules of the day make the night's raptors: the asks of rule 9
make the count, rule 2 puts every raptor within 48 m of the walk, and rule 3 spaces them in pairs. The
large animals and the racks come from what parks already build: plant-eater pens and the Act's stations.
Everything else here earns its place by the day.

## 3. Rules

1. **A zoo gets old.** From round 4's letter a rival park is open. Every pen then draws a share of what
   it drew at the end of round 3: 0.7 in round 4, 0.6 in round 5, 0.45 in round 6 (*tuned*). 04's
   novelty stays as it is. The gate sign shows the fall.
2. **A ground.** One drag lays a rectangle 3 to 5 cells wide (the hand stops at 5) and 4 to 14 long on
   free land touching no pen or other ground (*guess*). Its fence, gate, track and link to the path lay
   themselves. The track runs down the middle from the gate (the end nearer the path) to a halt. Price
   $0.25M a cell and $0.2M a cell of track and link (*guess*). It is a public area: s.7 wants a station
   within 10 cells (*research*: `regulation.ts` radius), and 04's stars apply to its gate.
3. **Heads.** A ground holds one raptor for every 2 cells off its track, and its sign shows a ring for each
   (*guess*: 2 cells a head is `need.md`'s 4 cells a pair). Each raptor draws 40 guests a day (*guess*),
   or 0.4 of that with no keeper yard in reach of the gate (*research*: 04's Kept). A raptor pen moved
   onto a ground ($1M, *research*: `MOVE.priceM`) puts its animals on it.
4. **Eggs.** Raptors for a ground come as eggs, bought one click each on the buying card. An egg hatches
   where it is dropped. Round 4's egg costs $2.5M (*guess*). At each later round's letter the price rises
   by the rival's bid: 10 to 80 percent a round, one rival a seed (*guess*). Round 6's egg is $3.0M to
   $8.1M. The card shows the price and the rival's stamp.
5. **Hands on, round 5.** A **lodge** ($8M, upkeep $0.4M, *guess*) stands at a raptor ground's halt.
   Guests hunt there: each day it takes 1 raptor of every 8 on the ground (at least 1) and pays 1.5 times
   the day's egg price for each (*tuned*). It draws no extra guests (*tuned*, section 13). A **stable**
   ($15M, *tuned*) stands at a plant-eater pen: its animals carry guests and the pen stops fading.
6. **The hatchery**, round 5 (*tuned*). $10M, upkeep $0.4M, on a raptor ground (*guess*). Each pair on the
   ground lays an egg every 4 days; an egg hatches 2 days later if a ring is empty, and otherwise sells at
   half the day's egg price (*guess*). The crowding point is the brake; the sale is where the surplus goes.
7. **The lenders.** A park that misses a deadline with no raptor on a ground gets a stocked ground in place
   of the bridge's $10M loan (*research*: `NEAR_MISS`, bridge): 24 raptors (*tuned*) on up to three grounds
   laid where land is free, on any column. Where the land is full their crew takes down up to two of the
   pens that draw least, never a large animal's (*tuned*).
8. **At night the halt is a job place.** The walk then passes every stocked ground's halt and runs its
   track (*guess*; a change to 05 rule 12's jobs, and the night's only change here). It adds no animal.
9. **The rounds' numbers.** Asks 1150 / 1600 / 1650 guests a day (*tuned*; today 1100 / 1330 / 1500,
   *research*: `rounds.json`). Round 4 pays $60M (*tuned*; today $40M). Round 4 opens the land to column 24
   and round 5 to 26 (*tuned*; today 21 and 23, so a ground fits); round 6 to 29 as today.
10. **Scenes are deleted** (06 rule 5). The tyrannosaur stays in round 5.

The night's kills are the park's own raptors. The next morning the grounds nearest the door are short by
what the player shot (*guess*). A player meets rules 1 to 7 on screen. Rules 8 to 10 work out of sight.

## 4. The player's hands, round by round

**Round 4, the licence: the Raptor Safari.**
- Gesture: the Act's three buildings as today; then drag a ground, click eggs onto it, add a keeper yard.
- The one decision: how big a ground and where. A long one far from the path costs more in track. A wide
  one holds more but needs land. A ground beyond a station's reach is a breach.
- Cost: on seeds 1 to 10 the follower's first ground cost $7.5M to $12.2M and held 10 to 12 raptors, and it
  bought 10 to 12 eggs at $2.5M in round 4 (*measured*: `node sim.mjs --log=follower-N`).
- The screen: each egg cracks on a ring and a raptor runs along the strip. The gate sign climbs by 40. The
  next morning a safari car runs the track. The pens' signs keep falling beside it.
- A first-timer's first two minutes: the Ministry's letter, with the rival's poster pinned to it. The park
  counts 0 until the Act's buildings stand, as today, and the advisor names the control room. They place it.
  Every pen sign now shows a smaller number with a red down arrow. A new tile sits first in the palette:
  a green strip with a track and a small car. In the simulation the first-timer reaches it at minute 10.

**Round 5, the headline: hands on.**
- Gesture: one click puts a stable on a plant-eater pen. One click puts a lodge on a ground's halt and one a
  hatchery on a ground. Eggs as before. The tyrannosaur as today.
- The one decision: where round 5's $45M goes. A stable stops one pen's fall. A lodge turns raptors into
  money. A hatchery turns pairs into eggs. More eggs meet the number at once.
- Cost: stable $15M, lodge $8M, hatchery $10M; eggs now $2.75M to $4.5M.
- The screen: a diplodocus walks its pen's front with guests on its back, and that sign's arrow goes. A
  lodge's ground thins by one raptor a day and the cash jumps. The hatchery's nest fills on the ground's sign.
- A first-timer's first two minutes: the Tourist Board's letter, "They want dinosaur experiences." Three
  new tiles. The egg card's price has gone up, the rival's stamp beside it. The strip shows 1600 against
  what the park counts. The advisor names the stable at the plant-eater pen that drew most.

**Round 6, the IPO: the largest parcel.**
- Gesture: nothing new. Drag a ground on the new land, stock it, or let the hatchery stock it. The Ice
  Age project opens as today, and the cut comes inside it.
- The one decision: buy eggs at the dearest price of the game, or wait on the nest.
- Cost: eggs $3.0M to $8.1M by seed (rule 4).
- The screen: the strip fills toward 1650. The pens are at under half their round-3 numbers.
- A first-timer's first two minutes: the underwriters' letter with the fourth-to-first line (section 9).
  The new land lights up. The egg is dearer again. They drag a second or third ground.

## 5. Why a zoo gets old

The player meets it on round 4's letter: a poster of the rival park, pinned to the Ministry's letter. From
that morning every pen's gate sign shows a smaller number with a red down arrow, the same sign that taught
them in rounds 1 to 3 that a number on a sign is guests (genre warning 3: a decline the player cannot read
feels like punishment). The fall is the same for every pen, so nothing about a pen is wrong. Pens alone
cannot meet 1150 at 0.7: no player in the simulation met round 4 with pens alone, on any day (section 13).
What they can do: put raptors on a ground, which never fades, or put a stable on a plant-eater pen, which
stops that pen's fall. Rebuilding a pen does not reset it (genre warning 7): the fall is the round's.

## 6. Eggs and breeding

An egg costs $2.5M in round 4 and rises at each later letter by the rival's bid (rule 4). The bid is the
market's, one rival a seed, and the card shows it as a stamp. The price never falls inside a game; genre
warning 6 says a price that only rises takes an item out of play, and here the game ends first.

A hatchery is a nest on a raptor ground. Its pairs lay; the eggs fill empty rings, and when the rings are
full they sell (rule 6). It asks for no attention on a clock (genre warning 1): nothing waits on the player.

Why buy on one seed and breed on another: a hatchery costs $10M and upkeep, and pays back in eggs at the
price of the day. When the rival bids little, eggs stay cheap and buying wins. When it bids much, a nest's
eggs and its sales beat buying. The simulation (`node sim.mjs --breed`) gives, over the optimiser's and the
careful player's seeds where each built one: with a rival under 35 percent buying won 9 of 12; at 55 percent
and over, breeding won 10 of 14. The money at stake is small (section 13, doubts). A lodge on the hatchery's
ground makes the nest pay faster, because each raptor taken is replaced by a hatched one.

Bred raptors barely reach the night: a median of 0 or 1 bred by the cut (*measured*). Eggs bought make the
night's count. Breeding is a choice of the day.

## 7. What each built thing is at night

| Built by day | In the dark |
|---|---|
| A pen | As 04 and 05: its animals, out or held by the fence. Raptors on wire are out, about 96 m off the walk (*guess*) |
| A raptor ground | Its pairs, 2 cells a head, every one within 48 m of the track. The fence never holds them |
| The ground's track and halt | The lit way through. The halt is a job (rule 8), so the walk runs the track |
| A keeper yard by a gate | As 05 |
| A lodge | A station with racks at the halt, among the most raptors. It may be certified as the armoury (s.11) |
| A stable at a plant-eater pen | That pen's animals, as 05: out by the front, stunned and never killed. One of the walk's large animals |
| A hatchery | The nest. Its board shows the count. No animal is added at the cut |
| The lenders' ground | A raptor ground |
| The tyrannosaur | As 05 |

**The night adds no animal.** The band stays: over its count the farthest packs sleep; under it nothing is
added and the racks follow the raptors there are. A careful park still makes its animals wait (04 section 8).

## 8. The floor

Each ask is met by pens at their fallen share plus 40 guests a raptor. Round 6's ask of 1650, with pens at
0.45 of a round-3 park's 1,040 or more guests (*research*: round 3's ask), leaves about 1,150 a day for the
grounds: about 29 raptors (*guess*, arithmetic). The follower owns a median 29 on grounds at the cut
(*measured*). The cut comes 1 or 2 build days into round 6 (*measured*: `cut.day - rounds[5].openedDay` in
the 60 park files), so round 5's ask of 1600 sets most of the count. Rules 2 and 3 put each within 48 m of
the walk, in pairs.

The ceiling comes from money and the egg's price. The most in reach on any park was 35, a first-timer's.
The most first nights any park lost was 17 of 100, against a limit of 20 (*measured*: section 13).

A player who will not lay a ground misses round 4, and the lenders lay one with 24 raptors (rule 7). The
pens-only player's park owns 26 in reach on 19 seeds of 20. On seed 13 its pens fill the land; the lenders
take down 2 pens and fit 18, and that night still sits inside 05's lost-night limits (3.9 of 100).

## 9. Fourth to first

One line in the underwriters' round-6 letter, under its own. Proposed text (*guess*, 15 words): Two parks
have closed and one fell behind. You have gone from fourth to first. The rival of rule 1 is the one that
fell behind. No rank is kept on screen. The line names no cause, so it gives the night nothing away.

## 10. Kept, reworked, deleted

Kept:
- Rounds 1 to 3, pens, the path, keeper yards and lanes, the three stars and 04's novelty.
- The Act and the owner's s.7 sentence word for word; the tyrannosaur with s.9 and s.11; the armoury.
- The Ice Age project, the cut inside it, the morning after, mending (R136) and the open park (R138).
- The near miss, and the bridge but for the lenders' case (rule 7).
- The advisor's three lines word for word, and naming: a raptor on a ground can be named like a pen.
- The 30 by 20 site (`SITE` is read by 26 files, *research*: builder.md section 5).
- `park.herd`; lane/core's `grounds.ts` as the start of the raptor ground (*lane only*).

Reworked:
- `ROUNDS`: asks, round 4's grant, `maxX` 24 / 26 / 29, and the `adds` lines.
- The letters: round 4 gains the rival's poster; round 5's line becomes the owner's sentence "They want
  dinosaur experiences."; round 6 gains section 9's line.
- A pen's guests: 04's formula times rule 1's share for the round.
- The palette: a ground tile, then lodge, stable and hatchery tiles; the buying card for eggs.
- 05's band: the halt as a job place (rule 8). The cut reads the grounds (`FbPark.grounds`, *lane only*).
- first-half-check: line 214 (the palette shows animals only) and lines 383 and 387 (keyed to
  `STAR_ROUND.scenes`) are rekeyed to the ground tile and to round 5.

Deleted (about 170 source lines and their tests, *research*: builder.md section 5):
- `scenesOf`, `sceneCount` and the scene bonus in rules.ts; `SceneProgress` in hand.ts; `sceneClick` in
  players.ts; `CutScene` and `scenesIn` in cut.ts.
- `SCENE_NAME`, the advisor's scene line, the tourism letter line and `LETTER_NOTE.tourism` in fbWords.ts.
- `sceneBanners` in fbScene.ts; fbScreen.ts lines 414 to 416; the banner art scene.ts (122 lines); the
  constants `SCENE_SPECIES`, `SCENE_BONUS`, `STARS.sceneCells`, `ADVISOR.namesScene`, `ADVISOR.sceneShort`.
- What it costs: the one round-5 idea players had, which stranger I never found ("I never found what it
  was, so in play it was round 1 again. Missed.").

New art: a ground floor that tiles any 3 to 5 by 4 to 14 strip; the track, its halt, and the safari car
with guests; an egg and its crate; the buying card with the rival's stamp; the rival's poster; a lodge; a
stable with a plant-eater carrying guests (gallimimus, stegosaurus, triceratops, diplodocus); a hatchery
nest with its board; a red down arrow for a pen's sign; the lenders' sign on their ground.

## 11. 06 section 7, decision by decision

1. **Zoo first; one experience a round.** Reworked. Rounds 1 to 3 stay a zoo. Round 4 is the safari and
   round 5 brings the ride, the hunt and the hatchery. Round 6 brings nothing new. The cut comes 1 or 2
   build days into round 6 (*measured*), so a round-6 hatchery cannot feed the night, and with it buying
   won on all 20 of the optimiser's seeds (`node sim.mjs --order=06`).
2. **The ride and the hunt arrive together.** Stands: both are round 5's.
3. **Scenes go.** Stands.
4. **Tame animals are harmless at night.** Overturned. The ridden animals are the plant-eaters that make
   the walk's 3 to 5 large animals (`need.md`), and a harmless animal is a new night rule nobody has measured.
5. **The lodge's racks are the night's rounds; a lodge may be the armoury.** Stands. A lodge adds a rack.
   The rounds on the racks still follow the raptors awake, 1.6 each.
6. **Rivals are a letter, an egg price and a pen that draws less.** Stands. The rival's bid is the egg's rise.
7. **The night adds nothing, even on a thin park.** Stands. The answer is in the rounds, as 06 says: the
   lenders' ground (rule 7) leaves no thin park.

## 12. Decisions that are mine, for the owner to overturn

1. A ground is one rectangle at most 5 wide with its track down the middle, every raptor within 48 m.
2. 2 cells a raptor at the crowding point.
3. The halt is a job place at night (rule 8).
4. The hunt pays a fee and draws no more guests than the ground.
5. The ride is a stable at a pen. A ground of plant-eaters took too many clicks.
6. The hatchery comes in round 5 with the ride and the hunt.
7. The lenders' ground in place of the loan, and their crew taking down pens.
8. The night's kills are missing from the grounds the next morning.
9. Round 4 opens 5 columns and pays $20M more; the asks of rule 9.
10. Eggs hatch where they are dropped; the rival's bid is 10 to 80 percent a round.
11. Raptor pens stay on sale from round 3 and fade like any pen.

## 13. The simulation

`node sim.mjs` from this folder (about 1 s) plays the parks of `../../research/parks/` from round 3's end
with `../../research/data/rounds.json`, and `../../research/night/proxy.mjs` at the cut. The pens-only player
takes the follower's park and builds pens; the first-timer is the follower with 3 clicks a build day, a 1 in
4 chance a round of leaving a station's reach for a day, and a 35 percent chance of a 3-wide first ground.
Minutes: one clock set on stranger I's rounds 4 and 6 (1.2 a click, 0.75 a day, minutes to learn each new
thing, 25 for today's scenes). As printed:

```
seat B, order B, 20 seeds; asks 1150/1600/1650, round 4 grant +20, fade 0.7/0.6/0.45, egg +0%, hunt x1 fee 1.5, hatchery round 5, ride round 5, lenders 24, stable $15M
                                         follower    optimiser        careful           pens-only   first-timer   target
1 raptors in reach at the cut            30 [25-33]  31 [26-34]       29 [25-30]        26 [18-26]  30 [25-35]    22-34 (need.md s2)
  on grounds / in pens, median           29 / 6      31 / 2           28 / 0            24 / 8      29 / 8        grounds
  parks at 22 or more in reach           20/20       20/20            20/20             19/20       20/20         all
  large animals by the walk, median      4 [3-4]     3 [3-3]          3 [2-4]           4 [3-4]     4 [3-4]       3-5 (need.md s2)
2 round 4 met by the first deadline %    65          95               60                0           60            flw 60-80; pens 0
2 round 5 met by the first deadline %    75          75               35                5           50            flw 60-80
2 round 6 met by the first deadline %    60          90               70                0           65            flw 60-80
  round 4 met with pens alone, any day   0/20        0/20             0/20              0/20        0/20          0 for all
3 seeds where breeding / buying won                  breed 7, buy 11  breed 10, buy 10                            each wins some
  eggs bought / bred by the cut, median  34 / 1      32 / 0           30 / 0            0 / 0       34 / 0
4 first-timer minutes r4 / r5 / r6                                                                  24 / 15 / 23  today 18 / 34 / 20
  rounds 4-6 in all (min)                                                                           64            <= today 71
5 ft first nights lost /100, med [max]   14 [16]     15 [16]          14 [15]           11 [11]     14 [17]       3-20
  parks in 3-20 (ft) and <=5 (sk)        20/20       20/20            20/20             20/20       20/20         all
  kills sk / ft, median                  6 / 8       6 / 9            6 / 8             6 / 8       6 / 8         >= 6 / >= 3
  men lost ft median (mean)              0 (1.1)     0 (1.2)          0 (1.0)           0 (0.9)     0 (1.1)       1-2: no park can
  rounds, walk m, median                 58, 1728    54, 1776         46, 1704          54, 1728    58, 1704      1.6 an awake; 1500-2100
  proxy targets met, median              10/12       10/12            10/12             10/12       10/12         10/12 at best

first-timer, seed 1 (from follower-1's round 3): r4 bridge 1228/1150, r5 late 1633/1600, r6 first 1665/1650; 30 raptors in reach at the cut
  r4 (28 min): 0' control room; 4' shelter; 5' a station; 7' a station; 8' a station; 9' a station; 10' drags a ground 3 by 12 (room for 12 raptors), $12.2M; 16' a keeper yard by its gate; 17' a station; 18' stocks 3 raptor eggs at $2.5M; 20' stocks 6 raptor eggs at $2.5M; 23' stocks 3 raptor eggs at $2.5M
  r5 (17 min): 28' a new path leaves a station's reach: the park counts 0 today; 32' a stable at Tansy (diplodocus): the ride; 35' drags a ground 3 by 11 (room for 11 raptors), $12.1M; 37' stocks 6 raptor eggs at $4.4M; 40' stocks 1 raptor egg at $4.4M; 41' stocks 3 raptor eggs at $4.4M
  r6 (23 min): 44' a new path leaves a station's reach: the park counts 0 today; 48' stocks 1 raptor egg at $7.9M; 49' a stable at Rook (gallimimus): the ride; 51' drags a ground 3 by 6 (room for 6 raptors), $6.3M; 53' stocks 5 raptor eggs at $7.9M; 54' the cut, at Ice Age part 5; 62' moves Fennel (velociraptor) onto the ground
```

Against the six:
1. **The floor.** Met by 99 parks of 100. The miss is pens-only seed 13 (section 8). Each park says where its
   raptors live: on grounds, a median 24 to 31 a park, and 0 to 8 in pens.
2. **The follower at 60 to 80 percent; no round 4 with pens alone.** Met: 65 / 75 / 60, and 0 of 100 parks.
   The careful player meets round 5 first on 35 percent of seeds, under today's 55 (doubts).
3. **Buy against breed.** Met: each wins on some seeds, for both players who weigh it (section 6).
4. **The first half's length.** 64 minutes for rounds 4 to 6 against today's 71 on the same clock.
5. **The night.** Met on every target a park can meet: first nights lost 11 to 15 of 100 for the first-timer
   (medians), 5 or fewer for the skilled player on every park, kills 6 skilled and 8 or 9 first-timer, the
   walk 1,704 to 1,776 m. Two targets no park can show: the first-timer's median of 1 or 2 men lost (the
   proxy says 0, mean about 1), and no quiet stretch over 90 s. No row of the night's grid meets either
   (`need.md` sections 6 and 8).
6. **The drag.** A storyboard only (section 14).

What the simulation made me change (each flag puts one choice back; the rest as printed above):
- The hunt drew 1.5 times the guests. The more a raptor draws, the fewer an ask needs: the careful player had
  22 in reach on 12 seeds of 20, the optimiser on 18 (`--hunt=1.5`). The hunt now pays a fee and draws 1.0.
- The hatchery moved from round 6 to round 5 (section 11, decision 1).
- Without the lenders the pens-only park had 2 raptors in reach and none of its 20 nights was inside the
  limits (`--lenders=0`). Seed 13 then lacked land, so their crew takes down pens: 15 in reach became 18.
- Without $20M more in round 4 the follower met it first on 20 percent of seeds and the careful player on
  none (`--grant4=0`).
- At round 4's ask of 1100 one pens-only park met round 4 with pens alone (`--ask=1100/1600/1650`). It is 1150.
- At round 6's ask of 1750 the follower met it first on 35 percent (`--ask=1150/1600/1750`). It is 1650.
- A 2 percent rise for each egg bought held the ceiling down and dropped the follower's round 5 to 25 percent
  (`--perEgg=0.02`). Dropped.
- A first ground did not fit in round 4's 2 new columns: round 4 opens 5 and round 5 3 (an earlier version).
- The ride began as a ground of plant-eaters, and the first-timer took 67 minutes for rounds 4 to 6 (an
  earlier version). It became a stable at a pen.
- The stand-in night went in (all broken at the cut, mended at the day's end as at d699c6fa, kills taken).

`node sim.mjs --order=06` puts 06's three choices back at once (the hunt at 1.5, the hatchery in round 6, no
lenders): the careful player at 22 or more on 9 seeds of 20, the pens-only park at 2 in reach.

## 14. The drag, frame by frame

A stranger in round 4, the Act's buildings standing.

1. The palette's first tile is new: a green strip with a striped track and a small open car. The advisor's
   card shows the same picture, as it shows an animal today. Words on screen for the ground: 0.
2. They click the tile. The cursor carries a small strip. Free land where a ground fits glows. Words: 0.
3. They press and drag along the green. The strip grows with the drag. Across, it grows to 5 cells and stops
   with a small bump; it never goes under 3. The track draws down its middle from the end nearer the path,
   with a dotted link to the path. Empty rings appear on it, one for every 2 cells. Beside the cursor: the
   price "$10.1M" and the rings' count "12". Words: 2. Cells that would touch a pen or a ground turn red.
4. They let go. Posts run round the strip, the gate and the halt drop in, the link paves itself, as a pen's
   do. The gate sign shows 12 empty rings and "+0". Words: 1.
5. The buying card opens by itself the first time: an egg in a crate, "$2.5M", and the rival's stamp with
   its name, "Saurian Sands", and a small up arrow. Words: 3.
6. They click the egg. It drops onto the next ring and cracks, and a small raptor runs along the strip. The
   sign reads "+40", the cash falls by $2.5M. Each click does it again. When the rings are full or the cash
   is short, the egg greys. Words: 1, changing.
7. The next morning a safari car runs the track, guests waving, raptors running beside it. Words: 0.

In all, 7 words and numbers. Where they could go wrong:
- They miss the tile after three rounds of a palette of animals. The advisor's card names it with its
  picture, and the tile is first.
- They click without dragging. A click lays the smallest ground, 3 by 4, where they clicked.
- They drag across a pen or the path. The red cells show where; letting go on red lays nothing. One drag
  makes one rectangle, so a boundary cannot come in two pieces (genre warning 4).
- They lay it beyond a station's reach. The park counts 0 and the owner's s.7 sentence shows (12 words), as
  today. The simulation gives the first-timer this slip once a round in four, at 4 minutes each.
- No keeper yard reaches the gate. The Kept star is grey and the ground draws 0.4. The advisor names a yard.
- They never find the card again. Clicking a ring opens it.

## Doubts

- The proxy is good to about a factor of two (`need.md`). Every night figure here inherits that.
- Raptors in pens are put 96 m from the walk (*guess*). If the walk passes pens, in reach rises by up to 8.
- Rule 8 changes 05's jobs. The night's lane has not built or measured it.
- The money in buy against breed is a few $M a game. It is a choice, and a small one.
- The careful player meets round 5 first on 35 percent of seeds, and the optimiser on 75, under today's.
- The band's middle count (the walk's metres over 40, about 43) is above the night's ceiling of 34.
- The kills taken off the grounds are mine; a stranger may never notice them.

# The zoo's parks and the game's numbers, as data

Starting data for the island design round (`docs/design/round-5`, brief in `/home/user/coordinator/jobs/island/brief.md`). Every design's `sim.mjs` starts from the same parks and the same numbers:

- `../parks/<player>-<seed>.json`: 60 parks, each scripted player (follower, optimiser, careful) on seeds 1 to 20. Each file holds the park at the end of round 3 (the zoo's end: what a player carries to the island) and the park at today's cut. No per-cell maps. 968 KB in all, 16 KB at most a file.
- `numbers.json`: every price and rate an island simulation needs from the game as built, each with the name of its constant.
- `load.mjs`: reads one park and `numbers.json` and prints the park's animals, cash and guests.
- `dump.ts`: writes all of the above. It is the only file of this round's research that imports from `src/`.

Rounds are numbered 1 to 6: 1 Seed, 2 Series A, 3 Series B, 4 the licence, 5 the headline, 6 the IPO. The code counts from 0, so `round` in these files is the code's `park.round + 1`. 06 makes the zoo "04's rounds 1 to 3 as built" (section 3 item 1, a line marked his side's), so the end of round 3 stands for the zoo's end.

Rebuild from the worktree root with `node docs/design/round-5/research/data/dump.ts 1-20`. It is one process and took 18 s for all twenty seeds (measured on the shared machine, commit `1669aef4`, rules edition 3). Two seeds took 2 s. The dump prints the tables below. A change to `src/core/frontback` or `src/core/data/frontBack.ts` changes the parks, so rerun it after one.

## Choices this dump made

1. **The end of round 3 is the park as round 3 was decided.** The dump takes `parkAtRound(seed, player, 3)`, the park as round 4 opens before its first click, and reads it under round 3's rules. So no Act section is in force and `counted` is what round 3 counted. `cashM` is the zoo's own money: the cash less round 4's grant, because the grant belongs to the rounds the island replaces, and 06 section 4 (his side's) says of the zoo under the clock that "what it earns is the money the island starts with. The animals travel." A bridge's $10M loan is in it. `cashWithRound4GrantM` is the cash with the grant, as round 4 opens today. The land owned is parcels 1 to 3 (columns 0 to 19), plus the bridge's 2 early columns where round 3 ran a day late or to the bridge.
2. **Today's cut is the park at the click that brought the night:** `playGame(seed, player).cut`. It always comes in round 6. No night is played, so nothing after the cut is here. Round 4's data has the end of round 6 after a stand-in night.
3. **These are round 4's parks.** The cut parks and the end-of-round-3 parks are the same parks as round 4's files of the same name: every pen, building, cash and day matched on all 60 (checked by script at `1669aef4` against `../../../round-4/research/parks/`). Round 4's files carry a 20-row `map` of both moments. Read it there if a design needs cells.
4. **Animals are counted by the head, as the cut counts them** (`cut.ts`, `CutPen.count`): a velociraptor pen holds 2 packs of 3 (6 raptors), a dilophosaurus pen 1 pack of 3, any other pen 1 animal. By day a pen is bought, draws guests and is kept as one animal. Heads matter only at night.
5. **Hunters** are the code's `hunter` tag: the dilophosaurus, the velociraptor and the tyrannosaur. **Raptors** are velociraptors only.
6. **Size marks are R145's** in the files' `large` and `colossal` counts and in `numbers.json`'s `marks`: large are the stegosaurus, the triceratops and the mammoth; colossal, and so also large, are the diplodocus and the tyrannosaur. The code on this branch still carries the old tags (`small` and `large`, no `colossal`; `numbers.json` gives them as `codeTags`). The old tags matter only to scenes, which start in round 5. So the end-of-round-3 parks would be the same under R145. The cut parks may change when the core lane applies R145 and reruns the scripted players.
7. **A round ended one of four ways** (`outcome`). `first`: met by its first deadline. `late`: short by under a tenth on the deadline and met a day late for the near miss's $3M, whatever was counted. `bridge`: met within the bridge's two extra days. `missed`: not met, and the game went on. `null`: not decided at the cut.
8. **Free land** is a cell a pen can stand on with nothing on it: free, and open or forest. Buildings need open ground, so `free.open` is given apart. A free cell is not always a place for a pen: pens may not touch, a pen's front and back need free cells, and a path must reach the front.
9. **Three scripted players.** `src/core/frontback/players.ts` has a fourth, `thriftyFollower`, the follower that never pays for a mend (R136 (3)). It plays as the follower until a night has broken a pen, so its parks here would be the follower's. The bots in `src/core/scripted/` play the old builder. The dump plays the three with no slips (`slipShare` 0), as the core lane's tables do. The neglectful player and the first-timer the brief asks for are each design's own.
10. **Seeds 1 to 20** are both the map seed and the game seed. All twenty ran in one process in 18 s, so none was dropped.

## The parks in one table

Every number was measured by `dump.ts` at `1669aef4`. Each cell is the median over the 20 seeds, then the range. "All" is the 60 parks.

| 20 seeds (1 to 20), median [range] | follower | optimiser | careful | all |
|---|---|---|---|---|
| cash ($M), end of round 3 | 11.2 [1.7 to 17.9] | 16.8 [9.0 to 29.0] | 14.7 [9.3 to 20.9] | 14.6 [1.7 to 29.0] |
| cash ($M), at the cut | 47.3 [1.6 to 83.0] | 49.5 [2.9 to 101.2] | 8.6 [0.4 to 48.1] | 41.3 [0.4 to 101.2] |
| guests a day, end of round 3 | 1077 [1017 to 1150] | 1179 [1054 to 1277] | 1067 [1038 to 1186] | 1100 [1017 to 1277] |
| guests a day, at the cut | 1557 [1245 to 1837] | 1697 [1501 to 1976] | 1442 [1141 to 1612] | 1525 [1141 to 1976] |
| animals in all (heads), end of round 3 | 18 [13 to 21] | 14 [13 to 17] | 13 [13 to 15] | 14 [13 to 21] |
| animals in all (heads), at the cut | 30 [15 to 40] | 24 [18 to 38] | 26 [15 to 39] | 25 [15 to 40] |
| raptors (heads), end of round 3 | 6 [6 to 12] | 6 [6 to 6] | 6 [6 to 6] | 6 [6 to 12] |
| raptors (heads), at the cut | 15 [6 to 24] | 12 [6 to 24] | 12 [6 to 24] | 12 [6 to 24] |
| hunters (heads), end of round 3 | 12 [9 to 15] | 9 [9 to 12] | 9 [6 to 9] | 9 [6 to 15] |
| hunters (heads), at the cut | 23 [10 to 33] | 19 [12 to 31] | 19 [10 to 33] | 19 [10 to 33] |
| pens, end of round 3 | 8 [6 to 10] | 7 [6 to 8] | 6 [6 to 8] | 7 [6 to 10] |
| pens, at the cut | 12 [8 to 15] | 10 [9 to 14] | 11 [8 to 16] | 11 [8 to 16] |
| days run, end of round 3 (the day round 3 was decided) | 5 [3 to 6] | 3 [3 to 3] | 3 [3 to 5] | 3 [3 to 6] |
| days run, at the cut | 9 [6 to 18] | 5 [5 to 9] | 9 [5 to 14] | 8 [5 to 18] |
| build day the cut came in | 10 [7 to 18] | 6 [6 to 9] | 10 [6 to 15] | 9 [6 to 18] |
| days of round 6 to the cut, the cut's day counted | 2 [2 to 3] | 1 [1 to 3] | 1 [1 to 4] | 2 [1 to 4] |
| raptors out at night (heads), at the cut | 15 [6 to 24] | 12 [6 to 24] | 0 [0 to 6] | 12 [0 to 24] |
| 05's own raptors at night, at the cut | 9 [4 to 14] | 8 [0 to 16] | 0 [0 to 4] | 7 [0 to 16] |
| free cells owned (open or forest, nothing on them), end of round 3 | 177 [148 to 215] | 189 [176 to 203] | 197 [165 to 217] | 189 [148 to 217] |
| free cells on parcels 4 to 6, end of round 3 | 182 [170 to 189] | 185 [175 to 189] | 182 [175 to 189] | 182 [170 to 189] |
| free cells owned, at the cut | 171 [116 to 207] | 197 [145 to 236] | 164 [114 to 222] | 176 [114 to 236] |

Each round's outcome, in seeds of 20: met by the first deadline / a day late / in the bridge / missed / undecided at the cut.

| Round (ask) | follower | optimiser | careful |
|---|---|---|---|
| 1 Seed (100) | 20 / 0 / 0 / 0 / 0 | 20 / 0 / 0 / 0 / 0 | 20 / 0 / 0 / 0 / 0 |
| 2 Series A (440) | 20 / 0 / 0 / 0 / 0 | 20 / 0 / 0 / 0 / 0 | 20 / 0 / 0 / 0 / 0 |
| 3 Series B (1040) | 8 / 8 / 3 / 1 / 0 | 20 / 0 / 0 / 0 / 0 | 17 / 3 / 0 / 0 / 0 |
| 4 The licence (1100) | 14 / 1 / 3 / 2 / 0 | 19 / 1 / 0 / 0 / 0 | 15 / 4 / 0 / 1 / 0 |
| 5 The headline (1330) | 17 / 1 / 0 / 2 / 0 | 20 / 0 / 0 / 0 / 0 | 7 / 8 / 2 / 3 / 0 |
| 6 IPO (1500) | 3 / 0 / 0 / 0 / 17 | 2 / 0 / 0 / 0 / 18 | 2 / 0 / 0 / 0 / 18 |

Also measured, on the same 60 parks:

- **How the cut came.** Follower: 17 at a part, 3 at the bell. Optimiser: 18 at a part, 2 at the bell. Careful: 14 at a part, 4 at a part lifted on round 6's last day, 2 at the bell. N, the parts the animals waited, had a median of 4, 4 and 5. Round 6's ask (1500) was reached on a day run before the cut on 18 follower parks, 2 optimiser parks and 2 careful parks. 15 of 60 cut parks stand under 1500.
- **Clicks and days per round, median.** Follower: 2, 3, 6.5, 8, 6, 7.5 clicks; 1, 1, 3, 2, 1 days for rounds 1 to 5. Optimiser: 2, 3, 4.5, 6.5, 4, 7 clicks; 1 day each. Careful: 2, 3, 6, 9, 13.5, 13 clicks; 1, 1, 1, 2.5, 3 days. Round 6's clicks run to the cut, the cutting click included. The zoo (rounds 1 to 3) took 10 clicks [7 to 16] and 3 days [3 to 6] over all 60.
- **What the zoo leaves.** At the end of round 3, every park owns one raptor pen (6 raptors) except follower-12 and follower-17, which own two (12). Dilophosaurs: 3 heads [0 to 6]. Plant-eaters: 4.5 [4 to 7], of which 3 [2 to 4] large and 1 colossal (the diplodocus) by R145. No park owns a tyrannosaur (offered from round 5). The careful player keeps its hunters in moats, so 0 raptors are out at night on its parks; the follower and optimiser keep theirs behind wire, and all are out. Cash with round 4's grant: 54.7 [32.0 to 69.0].
- **Money a day.** At the end of round 3 the gate takes $13.2M [12.2 to 15.3] a day and buildings cost $0.4M [0 to 1.2] (keeper yards). At the cut it takes $18.3M [13.7 to 23.7] and buildings cost $3.2M [2.0 to 4.8]. Animals cost nothing a day.
- **Land.** At the end of round 3 the largest free square on owned land has side 5 [3 to 9]; at the cut, 4 [2 to 9]. Parcels 4 to 6 (columns 20 to 29, 200 cells) hold about 182 free cells before round 4.
- **A night's worth.** By heads, 6 parks of 60 own 20 or more raptors at the cut (24 each, four raptor pens): follower-3, follower-19, optimiser-3, optimiser-15, optimiser-16 and careful-2. None does at the end of round 3. No park owns a ground (`grounds` is empty on all 60): no click lays one.
- **The Act.** No cut park is in breach. Round 3's ask was missed by follower-4 only; follower-1, follower-12 and follower-18 met it in the bridge.

## A park file, field by field

One JSON object per file, fields in this order.

- `schema`: `"dinopark-round5-park/1"`. `name`: `<player>-<seed>`.
- `source`: `player`, `seed`, `mapSeed`, `commit`, `rulesEdition`; `end3` and `cut`, the call that made each snapshot, in words.
- `game`: the whole game to the cut.
  - `rounds[]`, one per round, 1 to 6:
    - `round`, `name`, `ask` (guests a day).
    - `outcome`: `first`, `late`, `bridge`, `missed`, or `null` when undecided at the cut (choice 7).
    - `openedDay`: days run when the round opened.
    - `metDay`: the day the verdict said met (null if missed or undecided).
    - `reachedDay`: the first day the round ran whose count reached the ask, to its verdict or to the cut (null if none; a round met `late` may never reach it).
    - `days`: days from opening to the verdict.
    - `counted`: guests counted on the verdict's day.
    - `clicks`: clicks the player made in the round (round 6: to the cut, the cutting click included).
    - `buildPhases`: build phases that ended in a day. `stuckPhases`: of those, phases short of the ask with no sensible click (04 section 9).
  - `cut`: the attack. `by`: `part`, `pickUp` or `bell`. `round` (always 6). `day`: the build day it came in, the snapshot's `day + 1` (for the bell, the day that rang it). `parts` staked, the cutting part included. `wait`: N. `security`: the kinds that raised N. `pens` standing. `ending`: null (no night played).
  - `refusedClicks`: always 0 (a refused click would be a bug in a scripted player). `breakoutsToCut`: breakouts by day before the cut.
- `end3` and `cut`: the park at each moment. Each holds:
  - `round`, `roundName`, `party`, `ask`: the round in play (round 3 for `end3`).
  - `day`: days run so far.
  - `cashM`. For `end3` the zoo's own money (choice 1), with `round4GrantM` and `cashWithRound4GrantM` at the end of the object.
  - `guests`: guests a day as the park stands. `counted`: guests counted toward the ask, 0 while any Act section in force is breached. `breaches`: Act sections breached (always empty here).
  - `takingsM`: a day's gate, `guests` times `DAY.ticketM`. `upkeepM`: a day's building upkeep.
  - `animals`, in heads (choice 4):
    - `all`, `hunters`, `raptors`, `dilophosaurs`, `plantEaters`, `large` and `colossal` (R145, choice 6).
    - `pens`, `hunterPens`, `raptorPens`.
    - `huntersOutAtNight`, `raptorsOutAtNight`: heads whose fence lets them out at night (`outAtNight` is `out`).
    - `night05`: `{own, middle, served, tourM}` from 05 rule 12 (`band.ts`), at the cut only (null in `end3`). `own` is the park's own loose raptors as the band places them, two to a pack. `middle` is one raptor per 40 m of the night's walk, `served` the raptors the band puts in play, `tourM` the walk. On a park with no ground of hunters, which is every park here, the band still adds 05's raptors (marked temporary in `band.ts`).
    - `bySpecies`: `{pens, grounds, heads, guests}` for each species owned.
  - `land`:
    - `openTo`: the last column owned (19 at the end of round 3, 21 after a round 3 late or bridged; 29 at the cut).
    - `usable`: free cells (choice 8) on owned land.
    - `largestSquare` `{side, x, y}` and `largestRect` `{w, h, x, y, area}`: the largest blocks of free cells on owned land; `x, y` is the top-left cell.
    - `parcels[]`, one per round's parcel, owned or not: `round`, `columns` `[x0, x1]`, `cells` (whole columns, 20 rows), `owned` (`all`, `2 columns` or `none`), `terrain` `{open, forest, ridge, water}`, `free` `{open, forest}`, `usable`, `plots` (Ice Age cells), `largestSquare` (side, within the parcel).
  - `ways`: cell counts of `path` (guest path), `lane` (keeper lane), `underpasses` (both), `bridges` (path or lane over water).
  - `pens[]`, one per pen:
    - `id`, `name` (its gate sign), `species`, `heads`.
    - `stars` (0 to 3), with `seen`, `kept` and `unspoilt`.
    - `side` and `cells` (its area: 9, 16 or 25), `x, y` (the top-left cell), `turn` (the side its front faces), `parcel` (of its top-left cell).
    - `fence`: `wire`, `electric` or `moat`.
    - `guests` a day, `nth` (which pen of its species, for novelty), `lack` (the sign's one icon: `path`, `bowl`, `eye` or null), `scenes` (tags of the scenes it stands in).
    - `hunter`, `raptor`.
    - `outAtNight`: `out`, `held` or `tie` (`numbers.json` `night.whoIsOut`).
    - `keeperSteps`: lane steps from its back to the nearest yard, -1 when no lane reaches.
    - `front` and `back`: `[x, y]` of the viewing spot on the path and the keeper gate on the lane.
  - `grounds[]`: open grounds (06 rule 2) and, once landed, the mammoths. Empty on every park here.
  - `buildings[]`, one per building: `id`, `kind` (`visitorCenter`, `lab`, `yard`, `station`, `control` for the control room, `shelter`), `x, y` (top-left of its 2 by 2), `turn` (the side its door faces), `parcel`, `doorOn` (`path`, `lane`, `both` or `ground`), `armoury` and `weapons` (stations only), `feeds` (yards only: the pens whose back its keepers reach), `cells` (its four cell ids).
- `cut` only: `iceAge`: `letterDay` (the build day the project opened), `partsAsked` (7), `staked`, `plots[]` `{part, x, y, side, day}`.

A cell id `c` is column `c % 30`, row `floor(c / 30)`. Row 0 is north; the visitor center and the lab stand on the south edge. A cell is 50 m on paper and 24 m at night.

## numbers.json, block by block

Each block names its constant in `const`. A value's constant is that name followed by the value's key, so `species.rows.velociraptor.priceM` is `FB_SPECIES.velociraptor.priceM`. `label` is the source's own tag: `[04]` written in 04, `[draft X]` from a round-2 draft's simulation, `[tuned]` changed by the core lane's sweeps, `[guess]` measured by nobody, `[R1xx]` a ruling. `derived` says how the file computed a value from constants. `measured` values come from the 60 games (`source.measuredOn`). Money is $M, guests are guests a day.

- `site`: 30 by 20 cells, 50 m a cell on paper, 24 m at night; buildings 2 by 2.
- `parcels`: six parcels of whole columns, at no price; they open with their rounds. Nothing on this branch buys land (06's two plots are being built elsewhere).
- `rounds`: each round's party, ask, days and grant.
- `bridge`, `nearMiss`: a missed deadline, and a deadline missed by under a tenth.
- `species.rows`: for each species, `priceM` and `sellM`; `crowd` (guests a day at 3 stars, first of its kind) and `guestsByStars`; `headsPerPen`, `guestsPerHeadByStars` and `priceMPerHead`; `marks` (hunter, grazer, and R145's large and colossal) beside the code's `codeTags` and the Act's `actLargePredator`; `side`, `cells`, `reachLaneSteps`, `menace` (a day's breakout chance behind wire, fed), `round` first offered, `upkeepMPerDay` (0), and `night` (strength, packs, out on a tie). `species.mammoth` is the Ice Age's herd.
- `stars`: the share of the crowd at each star, the round each star comes in, novelty, scenes, and the formula for a pen's guests.
- `upkeep`: a day's cost by building; animals cost nothing.
- `penCost`: the formula, the animals and fences by pen side, `LAY`, `FB_FENCE`, and `measuredWaysM`, what the path and lane cost the scripted players per new pen: $1.2M median for a side 3 or 4 pen and $2.7M for side 5 (range 0 to 12.6, 829 pens).
- `buildings`: price, upkeep, round and the lane each cost the players.
- `keeperYard`: $6M, $0.4M a day, from round 2; reach in lane steps: 14 for plant-eaters, 10 for the two small hunters, 6 for the tyrannosaur; each yard mends one broken pen a day.
- `station`: $8M, $0.4M a day, from round 4; covers every path cell within 10 cells (500 m) in a straight line; the Ice Age's short walk is 20 steps.
- `armoury`, `act`: the Act's sections and the armoury's prices.
- `day`: the ticket ($0.012M a guest a day), breakout bills and their formulas, and `secondsOnScreen`: a day runs 6 s on screen, then its line stays 3.5 s. The build phase before it has no clock.
- `move`, `mend`: moving anything costs $1M and the ways; a pen sells for half its animal; a broken pen mends now for 0.18 of its animal and fence.
- `iceAge`: seven parts of side 3 (63 cells) at $0.5M each, from 6 pens in round 6; the mammoths land 10 days after the letter.
- `cut`: the trigger in words, and 06's island version (his side's guess).
- `ground`: a ground takes 1.5 cells a head behind an electric fence. No price, no upkeep, no guests and no breeding exist; the only herd is the mammoths.
- `night`: pack size, heads per pen, who is out at night, how 05 counts own raptors, and the band's main numbers.
- `scriptedPlayers`: `FB_PLAYERS`, how the players judge a click; not rules.

## Reading a park: load.mjs

`load.mjs` (19 lines) reads a park and `numbers.json`. It prints each moment's cash, guests against the ask, money a day, and animals, priced by `numbers.json`. Run `node load.mjs` beside this file for its three parks, or pass park files. Its output at `1669aef4`:

```
follower-1: rounds (outcome@day met) 1:first@1 2:first@2 3:bridge@6 4:first@9 5:first@11 6:open; the cut by part on build day 13, N 5
  end3: round 3 (The investors), day 6, $13M, 1068 guests a day against 1040 (1068 counted), $12.82M in and $1.2M out a day
    18 animals in 9 pens: 12 hunters, 6 raptors (6 out at night), 4 large by R145: 2 triceratops, 1 stegosaurus, 1 diplodocus, 2 gallimimus, 6 velociraptor, 6 dilophosaurus; bought for $90M, sold for $45M
  cut: round 6 (The underwriters), day 12, $22.6M, 1779 guests a day against 1500 (1779 counted), $21.35M in and $4.8M out a day
    32 animals in 13 pens: 25 hunters, 18 raptors (18 out at night), 6 large by R145: 2 triceratops, 2 stegosaurus, 1 diplodocus, 2 gallimimus, 18 velociraptor, 6 dilophosaurus, 1 tyrannosaurus; bought for $156M, sold for $78M
optimiser-7: rounds (outcome@day met) 1:first@1 2:first@2 3:first@3 4:first@4 5:first@5 6:open; the cut by part on build day 6, N 3
  end3: round 3 (The investors), day 3, $16.1M, 1217 guests a day against 1040 (1217 counted), $14.6M in and $0M out a day
    16 animals in 7 pens: 12 hunters, 6 raptors (6 out at night), 3 large by R145: 1 gallimimus, 1 stegosaurus, 1 diplodocus, 1 triceratops, 6 velociraptor, 6 dilophosaurus; bought for $74M, sold for $37M
  cut: round 6 (The underwriters), day 5, $2.9M, 1529 guests a day against 1500 (1529 counted), $18.35M in and $2.4M out a day
    26 animals in 12 pens: 20 hunters, 12 raptors (12 out at night), 6 large by R145: 2 gallimimus, 2 stegosaurus, 1 diplodocus, 1 triceratops, 12 velociraptor, 6 dilophosaurus, 2 tyrannosaurus; bought for $162M, sold for $81M
careful-11: rounds (outcome@day met) 1:first@1 2:first@2 3:first@3 4:first@6 5:late@9 6:first@12; the cut by bell on build day 12, N 6
  end3: round 3 (The investors), day 3, $13.5M, 1107 guests a day against 1040 (1107 counted), $13.28M in and $0M out a day
    13 animals in 6 pens: 9 hunters, 6 raptors (0 out at night), 3 large by R145: 1 gallimimus, 1 triceratops, 1 diplodocus, 1 stegosaurus, 6 velociraptor, 3 dilophosaurus; bought for $64M, sold for $32M
  cut: round 6 (The underwriters), day 12, $46.9M, 1505 guests a day against 1500 (1505 counted), $18.06M in and $3.2M out a day
    28 animals in 12 pens: 21 hunters, 12 raptors (0 out at night), 5 large by R145: 2 triceratops, 1 diplodocus, 2 stegosaurus, 12 velociraptor, 9 dilophosaurus, 2 gallimimus; bought for $122M, sold for $61M
```

## A first-timer against the scripted players

The scripted players never misread a sign, never hunt for a spot and never lose a minute. They finish the zoo in 7 to 16 clicks and 3 to 6 days (measured above). Minutes come only from the strangers' accounts under `docs/play/`, and the first-timer of a design can only be built from them. Stranger N played the whole first half on 2026-12-19 at `b73e573f` (`docs/play/first-half-n/README.md`, wall clock in `timeline.md`). The zoo's three rounds took about 5, 7 and 12 minutes and 4 days, 24 minutes in all; the cut came at 65 minutes, after 18 days. About 29 of 79.5 minutes of play were lost (36%): 2.5 on an eye plate that did not explain itself, 1.5 on where a station could go at all, 14 on one stretch of path no station could cover, 7 running days with the park shut, 3.5 following the night's arrow. About 5 more went to searching for a spot in round 3, which N counted as slow, not lost. A run day lasted about 8 s of watching, and about 10 s when nothing was left to decide. N never found the sale that would have freed land, met round 3's "unspoilt view" with three pens spoilt, and read a breakout while fed as chance. Stranger I played all six rounds a day earlier at `f4e069f9` on a machine at 1.2 to 9.4 frames a second (`docs/play/first-half-i/README.md`): about 5, 16 and 52 minutes for the zoo's rounds and 144 to the cut, 14 days; 48 minutes lost (33%), 15 of them in round 3 finding spots that spoil no view, 25 in round 5 not knowing what a scene is; pens placed outside every station's reach shut the park to 0 (frames 205 and 269); day 1 ran in 8 s. Stranger G took about 6 and 20 minutes for rounds 1 and 2, two days, and lost 2 min 45 s of 28 (10%) (`docs/play/first-half-g/README.md`). On the morning after, stranger L lost 23 of 62 minutes (37%): a pen moved by mistake (3), the stake (2), a yard that would not fit (4), a pen that only lost guests (6), a morning with nothing to decide (8) (`docs/play/morning-l/README.md`). Two older builders judged by value, not guests, took 3.5 and 14 minutes for their first two rounds (`docs/play/fourth-half/README.md`) and 61 minutes to the IPO with 13 refused hovers, which its own account calls not comparable as play time (`docs/play/fifth-half/README.md`). Read together: in the zoo's rounds a first-timer spent about 6 minutes of wall clock a build day (N), 13 (G) and 15 (I, on a slow machine); loses about a third of the time; and loses it most where a rule is not shown at the place it bites (a view, a station's cover, a scene, a sale). The scripted players make none of these mistakes. The core lane's guess at a person's slip (`FB_PLAYERS.peopleSlipShare`, 0.1 of placing clicks, *guess*) covers a turn or a cell off, not a lost quarter of an hour.

## What the data cannot say

- **Nobody but the three scripted players built these parks.** No stranger's park is here and no player slipped. A person's park on the same seed would own other pens in other places. N found by the fourth letter that every cell of the park was pen, path, lane, wood or not yet theirs, while the scripted players leave about 180 free cells.
- **The zoo being built is not this zoo.** These are 04's rounds 1 to 3 on the 30 by 20 site with today's parcels. The zoo of 06 (a smaller site, two plots bought, the owner's tower rules, the threat meter, R145's marks) is being built now on other branches. A design that needs its numbers should treat these as today's and say so.
- **Round 4's grant and the Act are taken out of `end3`, nothing else.** The park itself is the one round 4 opens on.
- **Today's cut is today's rounds 4 to 6.** The licence, the headline with its tyrannosaur and the IPO with the Ice Age built the `cut` parks. A design that replaces rounds 4 to 6 starts from `end3`; `cut` is the baseline to beat, and nothing of the island.
- **Heads are the night's count.** Nothing in the builder buys, breeds, feeds or loses an animal by the head; prices, crowds and reach are per pen. `priceMPerHead` and `guestsPerHeadByStars` are divisions, not rules. No ground, herd or breeding rule exists beyond the mammoths' fixed seven.
- **05's own raptors at the cut assume today's band,** which still adds raptors to every park here because none owns a ground of hunters.
- **No day by day.** Each snapshot has one day's takings and upkeep as the park stands. No breakout dice, no history of cash. Breakouts are counts.
- **No minutes.** Clicks and days are not time. Minutes come only from the strangers above: six people, two of them on slow machines, two on older builders, none on the island.
- **Twenty seeds.** The ranges are over 20 map seeds. A rare park (two raptor pens at the zoo's end, as on follower-12) may be the only one of its kind here.
- **No cells.** The files keep no map (the brief's limit); round 4's files of the same name carry the 20-row map of these same parks (choice 3).

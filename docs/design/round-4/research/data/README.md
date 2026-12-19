# The first half's parks and numbers, as data

Starting data for the experiences design round (`docs/design/round-4`). Every design's `sim.mjs` starts from the same parks and the same numbers:

- `../parks/<player>-<seed>.json`: 60 parks. Each scripted player (follower, optimiser, careful) on seeds 1 to 20. Each file holds the park at the end of round 3, at today's cut, and at the end of round 6.
- `rounds.json`: each round's party, ask, days and grant. It also holds every price and rate a simulation of rounds 4 to 6 needs, each with the name of its constant.
- `load.mjs`: reads one park and `rounds.json` and prints the park's animals, free land and cash.
- `dump.ts`: writes all of the above. It is the only file of this round that imports from `src/`.

Rounds are numbered 1 to 6 here, as 06 numbers them: 1 Seed, 2 Series A, 3 Series B, 4 the licence, 5 the headline, 6 the IPO. The code counts from 0, so `round` in these files is the code's `park.round + 1`.

Rebuild from the worktree root with `node docs/design/round-4/research/data/dump.ts 1-20`. It is one process and took 24 to 66 s here (measured, on the shared machine). The parks are built from the rules at commit `d699c6fa` (rules edition 2). A change to `src/core/frontback` or `src/core/data/frontBack.ts` changes them, so rerun the dump after one. The dump prints the two tables below.

## Choices this dump made

1. **The end of round 3 is the park as round 4 opens:** `parkAtRound(seed, player, 3)`, before round 4's first click. Round 4's grant is paid, round 4's parcel is open, and the Act's three sections (s.4, s.7, s.14) are in force, so `counted` is 0. That is the first moment a round-4 design acts on. A design that pays round 4 differently starts from `cashBeforeGrantM`.
2. **Today's cut is the park at the click that brought the night:** `playGame(seed, player).cut`. It is always in round 6, the Ice Age's round.
3. **The end of round 6 needs a night.** The game goes on from the morning after to the bell only when something says what the night did. The dump uses the core lane's stand-in, `tools/core-table.ts --night all`: every pen broken, nobody lost. Broken pens mend at the end of a day they are seen and kept. Round 6's outcome therefore depends on that stand-in. On 7 parks of 60 the cut came at the bell, so the park at the cut is the end of round 6, and `end6` is `null`.
4. **Animals are counted two ways:**
   - `heads` is the cut's count (`cut.ts`, `CutPen.count`): a velociraptor pen holds 2 packs of 3 (6 raptors), a dilophosaurus pen 1 pack of 3, and any other pen 1 animal.
   - `night05.own` is what 05 rule 12 counts as the park's own raptors (`bandOf(siteOf(cutOf(park)), seed)`): each loose hunter pen's packs at two to a pack, so 4 for a loose raptor pen and 2 for a loose dilophosaurus pen. A moat or a tie keeps a pen's animals in. 05's "own raptors" (follower 9.0, optimiser 7.4, careful 0.7 on the mean over 60 seeds) are this number. On these 20 seeds the medians are 9, 8 and 0 (measured).
   - By day the builder has no head count. A pen draws guests as one animal (`crowd`). Heads matter only at night.
5. **A round's ask ended one of four ways** (`outcome`). `first` means it was met by its first deadline. `late` means it was short by under a tenth and met a day late for the near miss's fee. `bridge` means it was met within the bridge's two extra days. `missed` means it was not met, and the game went on.
6. **Free land is a cell a pen can stand on with nothing on it:** free, and open or forest. Buildings need open ground, so `free.open` is given apart. A free cell is not always a place for a pen. Pens may not touch, a pen's front and back need free cells, and a path must reach the front.
7. **Three scripted players.** `src/core/frontback/players.ts` has no fourth player. The pens-only player and the first-timer that the brief asks for are each design's own. The dump plays the three with no slips (`slipShare` 0), as the core lane's tables do.
8. **Seeds 1 to 20** are both the map seed and the game seed. All twenty ran in one process in under five minutes, so none was dropped.

## The parks in one table

Every number was measured by `dump.ts` at commit `d699c6fa`. Each cell is the median over the 20 seeds, then the range.

| 20 seeds (1 to 20), median [range] | follower | optimiser | careful | all |
|---|---|---|---|---|
| raptors (heads), end of round 3 | 6 [6 to 12] | 6 [6 to 6] | 6 [6 to 6] | 6 [6 to 12] |
| raptors (heads), at the cut | 15 [6 to 24] | 12 [6 to 24] | 12 [6 to 24] | 12 [6 to 24] |
| 05's own raptors at night, end of round 3 | 2 [2 to 6] | 2 [0 to 2] | 0 [0 to 0] | 2 [0 to 6] |
| 05's own raptors at night, at the cut | 9 [4 to 14] | 8 [0 to 16] | 0 [0 to 4] | 7 [0 to 16] |
| hunters (heads), end of round 3 | 12 [9 to 15] | 9 [9 to 12] | 9 [6 to 9] | 9 [6 to 15] |
| hunters (heads), at the cut | 23 [10 to 33] | 19 [12 to 31] | 19 [10 to 33] | 19 [10 to 33] |
| animals in all, end of round 3 | 18 [13 to 21] | 14 [13 to 17] | 13 [13 to 15] | 14 [13 to 21] |
| animals in all, at the cut | 30 [15 to 40] | 24 [18 to 38] | 26 [15 to 39] | 25 [15 to 40] |
| pens at the cut | 12 [8 to 15] | 10 [9 to 14] | 11 [8 to 16] | 11 [8 to 16] |
| free cells at the cut (open or forest, nothing on them) | 171 [116 to 207] | 197 [145 to 236] | 164 [114 to 222] | 176 [114 to 236] |
| largest free square at the cut (side, cells) | 4 [2 to 6] | 4 [3 to 9] | 4 [2 to 6] | 4 [2 to 9] |
| largest free rectangle at the cut (cells) | 21 [14 to 48] | 30 [12 to 90] | 26 [9 to 60] | 27 [9 to 90] |
| free cells on parcels 4 to 6, end of round 3 | 182 [170 to 189] | 185 [175 to 189] | 182 [175 to 189] | 182 [170 to 189] |
| cash at the cut ($M) | 47.3 [1.6 to 83.0] | 49.5 [2.9 to 101.2] | 8.6 [0.4 to 48.1] | 41.3 [0.4 to 101.2] |
| cash as round 4 opens, grant paid ($M) | 49.4 [32.0 to 57.9] | 56.8 [49.0 to 69.0] | 54.7 [49.3 to 60.9] | 54.7 [32.0 to 69.0] |
| share of rounds 1 to 6 met at the first deadline | 0.83 [0.33 to 1.00] | 1.00 [0.83 to 1.00] | 0.67 [0.33 to 1.00] | 0.83 [0.33 to 1.00] |
| share of rounds 4 to 6 met at the first deadline | 1.00 [0.00 to 1.00] | 1.00 [0.67 to 1.00] | 0.33 [0.00 to 1.00] | 1.00 [0.00 to 1.00] |

Each round's outcome, in seeds of 20: met by the first deadline / a day late / in the bridge / missed. Round 6's outcomes are with the stand-in night (choice 3).

| Round (ask) | follower | optimiser | careful |
|---|---|---|---|
| 1 Seed (100) | 20 / 0 / 0 / 0 | 20 / 0 / 0 / 0 | 20 / 0 / 0 / 0 |
| 2 Series A (440) | 20 / 0 / 0 / 0 | 20 / 0 / 0 / 0 | 20 / 0 / 0 / 0 |
| 3 Series B (1040) | 8 / 8 / 3 / 1 | 20 / 0 / 0 / 0 | 17 / 3 / 0 / 0 |
| 4 The licence (1100) | 14 / 1 / 3 / 2 | 19 / 1 / 0 / 0 | 15 / 4 / 0 / 1 |
| 5 The headline (1330) | 17 / 1 / 0 / 2 | 20 / 0 / 0 / 0 | 7 / 8 / 2 / 3 |
| 6 IPO (1500) | 17 / 2 / 0 / 1 | 18 / 0 / 0 / 2 | 7 / 8 / 0 / 5 |

Also measured:

- **How the cut came.** For the follower, 17 cuts came at a part and 3 at the bell. For the optimiser, 18 at a part and 2 at the bell. For the careful player, 14 at a part, 4 at a pick-up on the last day and 2 at the bell. The median cut came on the 1st or 2nd day of round 6.
- **Clicks and days per round, rounds 1 to 6, median.**
  - follower: 2, 3, 6.5, 8, 6, 9.5 clicks; 1, 1, 3, 2, 1, 3 days.
  - optimiser: 2, 3, 4.5, 6.5, 4, 11 clicks; 1, 1, 1, 1, 1, 3 days.
  - careful: 2, 3, 6, 9, 13.5, 17.5 clicks; 1, 1, 1, 2.5, 3, 4 days.

What the table says for the round:

- Few scripted parks own 05's 22 to 27 raptors at the cut, or 06's guessed floor of 20. By heads, 6 parks of 60 own 24 (four raptor pens): careful-2, follower-3, follower-19, optimiser-3, optimiser-15 and optimiser-16. The other 54 own 18 or fewer. By 05's own count, no park reaches 20, and the most is 16.
- At the end of round 3 every park owns one raptor pen. Two follower parks own two (follower-12 and follower-17).
- The careful player moats its hunters, so 05 counts almost none of them at night.
- Rounds 4 to 6 open onto about 180 free cells on parcels 4 to 6 (columns 20 to 29). By the cut, the largest free square left anywhere is 4 by 4 on the median park.

## A park file, field by field

One JSON object per file. Fields appear in this order.

- `schema`: `"dinopark-round4-park/1"`.
- `name`: `<player>-<seed>`.
- `source`:
  - `player`, `seed`, `mapSeed`, `commit`, `rulesEdition`.
  - `end3`, `cut`, `end6`: the call that made each snapshot, in words.
- `game`: the whole game.
  - `rounds[]`: one per round, 1 to 6.
    - `round`, `name`, `ask` (guests a day).
    - `outcome`: `first`, `late`, `bridge` or `missed` (choice 5).
    - `openedDay`: days run when the round opened.
    - `decidedDay`: days run when its verdict came.
    - `days`: the difference.
    - `counted`: guests counted that day.
    - `buildPhases`: build phases that ran a day.
    - `clicks`: clicks in those phases.
    - `stuckPhases`: phases short of the ask with no sensible click (04 section 9).
  - `cut`: the attack.
    - `by`: `part`, `pickUp` or `bell`.
    - `round`, and `day`: the build day it came in, which is the snapshot's `day + 1`.
    - `parts` staked, and `wait` (N, the parts the animals waited).
    - `security`: what earned the wait.
    - `pens` standing.
    - `ending`: null.
  - `cutAtBell`: true when `end6` is null.
  - `refusedClicks`: always 0. A refused click would be a bug in a scripted player.
  - `breakouts`: breakouts by day over the whole game.
- `end3`, `cut`, `end6`: the park at each moment (`end6` may be null). Each holds:
  - `round`, `roundName`: the round in play. `end3` is round 4, because it is the park as round 4 opens.
  - `day`: days run so far. `deadline`: the day by whose end the ask is due.
  - `cashM`.
  - `takingsM`: a day's gate at today's guests, `guests` times `DAY.ticketM`. Breached or not, the gate takes money.
  - `upkeepM`: a day's building upkeep. Animals cost nothing a day.
  - `guests`: guests a day as the park stands.
  - `counted`: guests counted toward the ask. It is 0 while any Act section in force is breached.
  - `ask`, `party`: the round in play's.
  - `breaches`: Act sections breached, such as `s4`, `s7` and `s14`.
  - `bridged`, `late`, `over`.
  - `animals`:
    - `bySpecies`: `{pens, heads}` for each species.
    - `all`, `hunters`, `raptors` (velociraptor heads), `dilophosaurs`, `plantEaters`, `large`: heads.
    - `pens`, `hunterPens`, `raptorPens`.
    - `huntersOutAtNight`, `raptorsOutAtNight`: heads whose fence lets them out at night (`outAtNight` is `out`).
    - `night05`: `{own, middle, served, tourM}` from 05 rule 12 (`band.ts`). `own` is the park's own raptors (choice 4). `middle` is one raptor per 40 m of the night's walk. `served` is the raptors the band would put in play. `tourM` is the walk. This is null in `end6`. In `end3` it is a reading only, because no night comes there.
  - `land`:
    - `openTo`: the last open column. It is the round's parcel, plus 2 columns during a bridge or a day late.
    - `usable`: free cells (choice 6) in the open columns.
    - `largestSquare` `{side, x, y}` and `largestRect` `{w, h, x, y, area}`: the largest blocks of free cells in the open columns. `x, y` is the top-left cell.
    - `parcels[]`: one per round's parcel, open or shut.
      - `round`, `name`.
      - `columns` `[x0, x1]` and `cells`: a parcel is whole columns, 20 rows.
      - `openColumns`: 0 for a shut parcel.
      - `terrain`: `{open, forest, ridge, water}`, cells by ground.
      - `free`: `{open, forest}`, cells with nothing on them.
      - `usable`: their sum.
      - `plots`: Ice Age cells.
      - `largestSquare` and `largestRect`: within that parcel alone.
  - `ways`:
    - `path`: guest path cells.
    - `lane`: keeper lane cells.
    - `underpasses`: cells on both.
    - `bridges`: path or lane cells over water.
  - `buildingCounts`:
    - `visitorCenter`, `lab`, `yard`, `station`, `control`, `shelter`.
    - `armoury`: stations certified.
    - `weapons`: heavy weapons held.
  - `iceAge`:
    - `project`: whether it is open.
    - `partsAsked`: 7.
    - `staked`.
    - `plots[]`: `{part, x, y, side, day}`.
    - `attack`: as `game.cut`, with `ending` set after the night.
  - `record[]`: the rounds decided so far, each `{round, outcome, day, counted, ask}`.
  - `pens[]`: one per pen.
    - `id` and `name` (its gate sign), `species`.
    - `heads` and `packs` (choice 4).
    - `hunter`, `raptor` and `large`. `large` is the Act's large predator, which today means the tyrannosaur only.
    - `side` and `area`: a square pen of 9, 16 or 25 cells.
    - `x, y`: the top-left cell. `turn`: the side its front faces.
    - `fence`: `wire`, `electric` or `moat`.
    - `parcels`: the parcels it stands on.
    - `front` and `back`: cell ids of the viewing spot on the path and the keeper gate on the lane.
    - `stars` (0 to 3), with `seen`, `kept` and `unspoilt`.
    - `keeperSteps`: lane steps to the nearest yard, -1 when none reaches.
    - `lack`: the sign's one icon, `path`, `bowl`, `eye` or null.
    - `guests`: a day.
    - `nth`: which pen of its species, for novelty.
    - `scenes`: tags of the scenes it stands in.
    - `broken`: broken in the night and not yet mended.
    - `outAtNight`: `out`, `held` or `tie`, by today's rule (`cut.ts`). A moat holds and electric is open. Behind wire, an animal stronger than the wire gets out. One as strong ties, and an unfed animal is one stronger.
    - `breakouts`: this pen's breakouts by day.
    - `cells`: every cell id.
  - `buildings[]`: one per building.
    - `id`, `kind`: `visitorCenter`, `lab`, `yard`, `station`, `control` (the control room) or `shelter`.
    - `x, y`: top-left of its 2 by 2. `turn`: the side its door faces.
    - `door`: the cell outside the door. `doorOn`: `path`, `lane`, `both` or `ground`.
    - `armoury` and `weapons`: a certified station.
    - `parcel`.
    - `feeds`: for a yard, the pens whose back it reaches.
    - `cells`: its four cell ids.
  - `map`: 20 strings of 30 letters, north row first (legend below).
  - `end3` only:
    - `grantPaidM`: round 4's grant as paid. It is the whole of $40M after a round 3 met by its deadline or a day late, 0.8 of it after a bridge, and 0.5 after a miss. All three occur.
    - `cashBeforeGrantM`: `cashM` less the grant.

A cell id `c` is column `c % 30`, row `floor(c / 30)`. Row 0 is north, and the visitor center and the lab stand on the south edge. A cell is 50 m on paper (`FB_SITE.cellPaperMetres`). The night draws it at 24 m.

### The map's letters

| Letter | Cell |
|---|---|
| `G` `S` `T` `D` | a pen of gallimimus, stegosaurus, triceratops, diplodocus |
| `F` `R` `X` | a pen of dilophosaurus, velociraptor, tyrannosaurus |
| `v` `l` | the visitor center, the lab |
| `y` `s` `a` `c` `h` | a keeper yard, a station, a station certified as an armoury, the control room, the staff shelter |
| `p` | a staked Ice Age plot |
| `=` `-` `+` | guest path, keeper lane, both (an underpass) |
| `.` `f` `^` `~` | free open ground, forest, ridge, water with no way over it |

## rounds.json, field by field

Each block names its constant in `const`. A value's constant is that name followed by the value's key, so `species.rows.velociraptor.priceM` is `FB_SPECIES.velociraptor.priceM`. `label` is the source's own tag for the block's numbers:

- `[04]`: written in 04.
- `[draft X]`: from a round-2 draft's simulation.
- `[tuned]`: changed by the core lane's sweeps.
- `[guess]`: measured by nobody.
- `[R128]`: a ruling.

`derived` says how this file computed a value from constants. `meaning` says in words what the rule does with it. Money is $M and guests are guests a day.

- `site`: `FB_SITE` (30 by 20 cells, 50 m a cell on paper) and `BUILDING_SIDE` (2).
- `rounds[]`: `ROUNDS[i]`, one per round.
  - `round` (1 to 6), `name`, `partyId`, `party`.
  - `adds`: 04's one new thing.
  - `guests`: the ask.
  - `days`: the ask is due this many days after the round opens.
  - `deadline`: the rule in words.
  - `grantM`: paid as the round opens.
  - `parcel`: `{maxX, columns, cells, priceM}`. A parcel has no price and opens with its round.
  - `arrives`: what is new in the round. It lists `species`, `buildings`, `actSections`, `star`, `scenes`, `iceAge`, and `certify` (armouries, from round 5).
- `bridge`: `BRIDGE`, a missed deadline. It gives 2 more days, a $10M loan, the next grant at 0.8 (0.5 after a second miss) and 2 columns early.
- `nearMiss`: `NEAR_MISS`. A round short by under 0.1 of the ask on its deadline gets one more day, and is met for $3M.
- `species.rows`: `FB_SPECIES`, one row per species.
  - `side`, `area`, `priceM`.
  - `sellM`: half the price.
  - `crowd`: guests at three stars.
  - `guestsByStars`: guests at 0, 1, 2 and 3 stars.
  - `menace`: the daily breakout chance behind wire.
  - `reach`: lane steps to a yard.
  - `large`, `hunter`, `raptor`, `tags`.
  - `round`: first offered.
  - `heads`, `packs`, `nightStrength`, `getsOutOnTie`: the night's facts (`src/core/data/species.ts`).
- `stars`:
  - `STAR_SHARE` and `NOVELTY`.
  - Scenes: `SCENE_SPECIES`, `SCENE_BONUS` and `STARS.sceneCells`.
  - `STARS.unspoiltCells` and `STARS.unkeptRisk`.
  - `inForce`: the round each star and scenes start.
  - `guestsOfPen`: the formula.
- `penCost`:
  - The formula: the animal, plus the fence, plus the path and lane laid. The fenced square costs nothing.
  - `bySide`: pens of side 3, 4 and 5, with their species' prices.
  - `lay`: `LAY`, the cost per cell of path and lane by ground.
- `fences`:
  - `rows`: `FB_FENCE`, price, breakout risk and view for each fence.
  - `nightHolds`: what each fence holds at night.
- `buildings.rows`: `FB_BUILDING`, price, daily upkeep, whether it spoils a view, and the round first offered.
- `keeperYard`: price, upkeep, round, and the reach in lane steps by species.
- `station`: price, upkeep, round, and s.7's cover (10 cells, 500 m, in a straight line), with the owner's sentence.
- `armoury`: `ARMOURY`, the certification, weapons and upkeep, and s.11's 3 weapons per large predator.
- `act`: `SECTIONS` with the round each comes into force, and `ACT.radiusCells`.
- `day`: `DAY`, the ticket price and breakout bills, with the formulas for takings, upkeep, breakout chance and bill.
- `move`: `MOVE`, $1M to move anything, and the sale at half.
- `iceAge`: `ICE_AGE`, with the cut's rule in words.
- `start`: `START`, where the visitor center and lab stand, and round 1's grant.
- `night`: `FODDER.packSize`, the whole of `BAND_05` (05 rule 12), and how 05 counts own raptors.
- `scriptedPlayers`: `FB_PLAYERS`, how the scripted players judge a click (not rules), including `peopleSlipShare`.

## Reading a park: load.mjs

`load.mjs` (21 lines) reads a park and `rounds.json`. It prints the park's animals, free land and cash at each moment, priced by `rounds.json`. Run `node load.mjs` beside this file for its three parks, or pass park files. Its output on follower-1, optimiser-7 and careful-11, measured at `d699c6fa`:

```
follower-1: the cut came by part on day 13; rounds 1-6 first, first, bridge, first, first, first
  end3: round 4 day 6, $45M (raptor pens it buys at $14M: 3), 0 of 1100 guests counted
    18 animals, 12 hunters, 6 raptors (05 counts 2 at night): 2 triceratops, 1 stegosaurus, 1 diplodocus, 2 gallimimus, 6 velociraptor, 6 dilophosaurus; their animals cost $90M
    free cells by parcel 1:56 2:33 3:37 4:33 5:38(shut) 6:112(shut); 159 open to build on, the largest free square 6 by 6, block 8 by 6
  cut: round 6 day 12, $22.6M (raptor pens it buys at $14M: 1), 1779 of 1500 guests counted
    32 animals, 25 hunters, 18 raptors (05 counts 12 at night): 2 triceratops, 2 stegosaurus, 1 diplodocus, 2 gallimimus, 18 velociraptor, 6 dilophosaurus, 1 tyrannosaurus; their animals cost $156M
    free cells by parcel 1:28 2:11 3:16 4:6 5:20 6:35; 116 open to build on, the largest free square 3 by 3, block 17 by 1
  end6: round 6 day 14, $33.9M (raptor pens it buys at $14M: 2), 1779 of 1500 guests counted
    32 animals, 25 hunters, 18 raptors (05 counts - at night): 2 triceratops, 2 stegosaurus, 1 diplodocus, 2 gallimimus, 18 velociraptor, 6 dilophosaurus, 1 tyrannosaurus; their animals cost $156M
    free cells by parcel 1:28 2:11 3:16 4:6 5:20 6:26; 107 open to build on, the largest free square 2 by 2, block 17 by 1
optimiser-7: the cut came by part on day 6; rounds 1-6 first, first, first, first, first, missed
  end3: round 4 day 3, $56.1M (raptor pens it buys at $14M: 4), 0 of 1100 guests counted
    16 animals, 12 hunters, 6 raptors (05 counts 2 at night): 1 gallimimus, 1 stegosaurus, 1 diplodocus, 1 triceratops, 6 velociraptor, 6 dilophosaurus; their animals cost $74M
    free cells by parcel 1:111 2:20 3:56 4:38 5:38(shut) 6:112(shut); 225 open to build on, the largest free square 5 by 5, block 5 by 16
  cut: round 6 day 5, $2.9M (raptor pens it buys at $14M: 0), 1529 of 1500 guests counted
    26 animals, 20 hunters, 12 raptors (05 counts 8 at night): 2 gallimimus, 2 stegosaurus, 1 diplodocus, 1 triceratops, 12 velociraptor, 6 dilophosaurus, 2 tyrannosaurus; their animals cost $162M
    free cells by parcel 1:59 2:9 3:12 4:15 5:26 6:47; 168 open to build on, the largest free square 3 by 3, block 13 by 2
  end6: round 6 day 10, $15.1M (raptor pens it buys at $14M: 1), 1434 of 1500 guests counted
    32 animals, 26 hunters, 18 raptors (05 counts - at night): 1 gallimimus, 2 stegosaurus, 1 diplodocus, 2 triceratops, 18 velociraptor, 6 dilophosaurus, 2 tyrannosaurus; their animals cost $180M
    free cells by parcel 1:54 2:6 3:6 4:1 5:12 6:47; 126 open to build on, the largest free square 3 by 3, block 5 by 3
careful-11: the cut came by bell on day 12; rounds 1-6 first, first, first, first, late, first
  end3: round 4 day 3, $53.5M (raptor pens it buys at $14M: 3), 0 of 1100 guests counted
    13 animals, 9 hunters, 6 raptors (05 counts 0 at night): 1 gallimimus, 1 triceratops, 1 diplodocus, 1 stegosaurus, 6 velociraptor, 3 dilophosaurus; their animals cost $64M
    free cells by parcel 1:117 2:40 3:52 4:36 5:37(shut) 6:112(shut); 245 open to build on, the largest free square 6 by 6, block 8 by 6
  cut: round 6 day 12, $46.9M (raptor pens it buys at $14M: 3), 1505 of 1500 guests counted
    28 animals, 21 hunters, 12 raptors (05 counts 0 at night): 2 triceratops, 1 diplodocus, 2 stegosaurus, 12 velociraptor, 9 dilophosaurus, 2 gallimimus; their animals cost $122M
    free cells by parcel 1:89 2:12 3:14 4:9 5:5 6:32; 161 open to build on, the largest free square 2 by 2, block 20 by 1
  end6: none (the cut came at the bell)
```

Optimiser-7 missed round 6 because the stand-in night broke all 12 of its pens (choice 3). At the cut it counted 1529 of 1500. Played again with nothing broken, it met round 6 by its first deadline with 1799 (measured once, by hand, with the same `playGame` call).

## A first-timer against the scripted players

The scripted players never misread a sign, never hunt for a spot and never lose a minute. A round costs them 2 to 17.5 clicks and 1 to 4 days (median, measured above). The strangers' accounts under `docs/play/` give minutes per round and the mistakes that filled them. A design's first-timer can only be built from these.

**Minutes per round.**

- Stranger I played all six rounds of the new core at build `f4e069f9`, a day older than these parks (`docs/play/first-half-i/README.md`, timeline in `timeline.md`). It took about 5, 16, 52, 18, 32 and 20 minutes for rounds 1 to 6, from the wall clock: 144 minutes to the cut. About 48 of them (33%) were lost and 13 (9%) spent waiting. That play ran on a machine with no GPU at 1.2 to 9.4 frames a second.
- Stranger G took about 6 and 20 minutes for rounds 1 and 2 (`docs/play/first-half-g/README.md`). Of 28 minutes, 2 min 45 s (10%) were lost and about 2 min 30 s (9%) spent waiting.
- The morning after cost stranger L 23 of 62 minutes lost (37%) (`docs/play/morning-l/README.md`). The time went to moving a pen by mistake (3 min), placing the stake (2), a keeper yard that would not fit (4), a new pen that only lost guests (6), and a first morning with nothing to decide (8).
- `docs/play/fourth-half/README.md` and `docs/play/fifth-half/README.md` played an earlier builder that was judged by value, not by guests. The fourth stranger took 3.5 minutes and 7 clicks for the seed round, 14 minutes and 29 clicks for Series A, and 13 minutes watching six days. The fifth took 61 minutes to the IPO card, with 13 refused hovers, 6 of them for one diplodocus pen.

**The mistakes behind those minutes, by stranger I unless named.**

- About 15 minutes in round 3 finding spots that spoil no view.
- About 25 minutes in round 5 not knowing what a scene is, and missing the round at 1227 of 1330.
- Twice placing a pen whose new path lay outside every station's reach, which shut the park to 0 (frames 205 and 269).
- Never learning what "TOO CLOSE" was too close to.
- A move priced $1.0M that cost $5.5M (frame 079).
- Finding the armoury on a hunch (frame 280).
- Never finding the 2 early columns of a near miss (frame 298).
- Stranger G read the crossed-eye sign as hunger for a whole round (Q6).

The scripted players make none of these. The core lane's guess at a person's slip is one placing click in ten (`FB_PLAYERS.peopleSlipShare`, *guess*). It covers a wrong turn or a cell off, not a lost quarter of an hour.

## What the data cannot say

- **Nobody but the three scripted players built these parks.** No stranger's park is here, and no player slipped. A person's park on the same seed would own other pens in other places.
- **Rounds 4 to 6 are today's.** The licence, the headline with its scenes and tyrannosaur, and the IPO with the Ice Age built the `cut` and `end6` parks. A design that replaces rounds 4 to 6 should start from `end3`. `cut` and `end6` are today's baseline to compare against, and nothing under 06.
- **The end of round 6 is after a stand-in night.** No night was played. Every pen was marked broken, and round 6's outcome and `end6` follow from that.
- **Heads are the night's count.** By day a pen draws as one animal. Nothing in today's builder buys, breeds or loses an animal by the head. A design that sells animals by the head sets its own price per head. Today's prices are per pen (`FB_SPECIES.<id>.priceM`).
- **05's count at the end of round 3 is a reading only.** No night comes there. The band was run on a park with no control room or shelter, which the cut supplied where the night needs them.
- **Free cells are not places.** A free cell may sit where no pen fits, because of the no-touch ring, a blocked front or back, or no path. The largest square and rectangle count only free cells. They say nothing of reaching them, and a block that crosses two parcels shows only in the snapshot's own numbers.
- **No day by day.** Each snapshot has one day's takings and upkeep as the park stands. It has no breakout dice and no history of cash. Breakouts are counts.
- **No minutes.** The scripted players' clicks and days are not time. Minutes come only from the strangers' accounts above, mostly from one stranger on a slow machine.
- **Twenty seeds.** The ranges are over 20 map seeds. A rarer park (three tyrannosaurs, as on optimiser-7) may be the only one of its kind here.
- **Ways are counts.** The path and lane are in the map and in their cell counts. Their walk graph for the night is in round 3's parks (`docs/design/round-3/research/parks/README.md`) and `../night/`.

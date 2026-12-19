# The day game as built, as strangers played it, and what an island can stand on

Research for design round 5 (brief: `/home/user/coordinator/jobs/island/brief.md`). Written 2026-12-19. It describes this worktree (`design/island` at 1669aef4, which is `main` 5032cf99 plus the stopped round 4) and proposes no design. It updates `docs/design/round-4/research/builder.md` (written at d699c6fa): what still holds is kept, and what changed is marked **changed**.

**Labels.** `[code: f]` is read from file f in this worktree. `[measured: c]` is printed by command c. `[stamps: f]` is subtracted from clock times in f. `[report: f]` is a lane's report. `[research: f]` is an earlier round's measured file. Quotations are copied exactly, misspellings kept. **Numbering:** rounds 1 to 6 as 06 counts them; the code counts 0 to 5 (`park.round`). **Lane only** marks code on a lane branch that is not in this worktree.

**Scratch tools** (outside the repo, one process, rerunnable): `/tmp/day-research/carry.ts` plays `playGame(seed, player, undefined, { stopAtRound: 3 })` and reads `readPark`; `/tmp/day-research/night.ts` times `nightOf` on the three test parks. Both import `src/` of this worktree at 1669aef4. They write no files; research:data (`../data/`) is the round's place for per-park files, and its numbers come from its own run.

## 1. The zoo as it will be: 04's rounds 1 to 3 as built

Shared rules [code: src/core/data/frontBack.ts unless named]:
- The site is 30 x 20 cells of 50 m on paper (`FB_SITE`). Each round opens columns 0 to `ROUNDS[].maxX`. Pens are squares of side 3, 4 or 5 (`FB_SPECIES.side`), turned before placing: front (viewing spot) and back (keeper gate) at opposite mid-sides. No pen touches another. Buildings are 2 x 2 (`BUILDING_SIDE`).
- Placing a pen lays the guest path to its front and, from round 2, the keeper lane to its back, priced per cell (`LAY.path` open 0.2, forest 0.4, water 1; `LAY.lane` 0.1, 0.2, 1; underpass 1, $M).
- Guests a day = crowd x `STAR_SHARE[stars]` (0, 0.4, 0.7, 1) x `NOVELTY[nth pen of the species]` (1, 0.5, 0.25) x the fence's `view` (wire 1, electric 1, moat 0.9) x (1 + `SCENE_BONUS` 0.25 a scene) [code: src/core/frontback/rules.ts line 200]. Each guest pays `DAY.ticketM` $0.012M a day.
- A round ends at the end of the first day its counted guests reach the ask, except the Ice Age's round [code: src/core/frontback/day.ts line 216]. Its deadline is the opening day + `days`. Short by under `NEAR_MISS.share` 0.1: one day late for `feeM` $3M. Short by more: the bridge (`BRIDGE`: 2 days, a $10M loan, next grant x 0.8, x 0.5 on a second miss, 2 more columns).
- Breakouts: a chance a day of `menace` x fence `risk` (wire 1, electric 0.5, moat 0.25) x 2 if unkept (`STARS.unkeptRisk`) x 0.5 with a control room within 5 cells [code: day.ts lines 84-91]. The bill: $1M + $0.15M a step the team walks, at most $6M; stun x 1.5 the walk; lethal adds 0.075 of the animal's price (`DAY`).
- Move anything for $1M (`MOVE.priceM`); a pen sells for half its animal's price (`MOVE.sellShare`).

| # | Party (`LETTER`, src/core/view/fbWords.ts lines 260-268) | Ask, guests a day | Days | Grant $M | `maxX` | The one new thing (`ROUNDS[].adds`) |
|---|---|---|---|---|---|---|
| 1 | The lab’s founders: "Bring guests to see our animals." | 100 | 2 | 25 | 13 | "Pens and the path: Seen" |
| 2 | The Animal Welfare Board: "Keep every animal fed." | 440 | 2 | 35 | 16 | "Keeper yards and lanes: Kept" |
| 3 | The investors: "Give guests an unspoilt view." | 1040 | 2 | 35 | 19 | "Guests' sight: Unspoilt. The first hunters" |

In the order a player meets them:
1. **Seed.** The visitor center and the lab stand on the south edge (`START.visitorCenterColumn` 4, `labOffset` 3) [code: src/core/frontback/park.ts newFbPark]. The palette: gallimimus (side 3, $6M, crowd 120), stegosaurus (4, $8M, 150), triceratops (4, $10M, 170). One star, Seen: the front on the path. The advisor says the owner's clone line first [code: src/core/data/advisor.ts `OWNER_LINES.clone`]. The parcel is 14 of 30 columns, 280 cells.
2. **Series A.** The keeper yard ($6M, upkeep $0.4M a day; `FB_BUILDING.yard`) and the diplodocus (5, $16M, 280). Two stars, Kept: the back within `reach` lane steps of a yard (14 for plant-eaters; the lab is the first yard). The game lays lanes to the pens already standing [code: src/core/frontback/actions.ts `layLanesForStandingPens`] and says `LANES_LAID` [code: fbWords.ts line 243]. The first day always sounds one siren (`DAY.firstSirenRound` 1) with Stun and Lethal.
3. **Series B.** Three stars, Unspoilt: no works within `STARS.unspoiltCells` 2 cells of the front. The first hunters: dilophosaurus (3, $10M, 190, reach 10) and velociraptor (3, $14M, 240, reach 10). The advisor says the owner's expect line when hunters reach the palette [code: src/core/view/fbView.ts ownerMoment; checked at tools/first-half-check.ts line 394].

There is no viewing tower in the zoo today: scenes count from round 5 (`STAR_ROUND.scenes` 4) [code: rules.ts line 14]. The screen offers wire only, or electric for a large predator once s.9 is in force (`fenceShown`) [code: src/core/view/fbView.ts line 132], so a person's hunters are always on wire. The core accepts all three fences.

**What his words of 2026-12-19 add (06 sections 3 and 4). None of it is built.** The core lane's round eleven is "the zoo's rules from his words (the tower so, the threat meter, two plots to buy, the move's clock and script)" [report: /home/user/coordinator/asks/core.md, 04:36Z].
- *The threat meter.* His: "The game will lie to you and give you a threat meter but in reality the threat is basically minimal!" 06's reading: on screen from the first pen, moving with what is built, at worst a breakout that costs money, never a countdown. Nothing in `src/` names a threat by day [measured: `grep -rlni threat src --include=*.ts`, only night and bot files].
- *Two plots.* His: "you will be able to buy two nearby plots of land to expand onto". 06's reading: rounds 2 and 3 each offer one, each with its own path, keepers and towers. Today a parcel is columns that open by round, at no price, joined to the one site.
- *The tower's three rules.* His: "you can only have one themed tower for each pack of 3; you'll get the option to upgrade if I can get, say, 5-of-a-kind in a slightly larger radius!" and "If I have two viewing platforms that share 2/3 dinos (and those dinos are essential for meeting the quota) then each one only gets 3/4 of the bonus as they cannibalize each other!" His line for it is said "the first time you place another pen nearby". 06's guesses: radius 3 cells for three, 5 for five; a quarter of the pens' guests for three, a half for five. **Changed:** the core lane built R144's tower (lane/core 4f6bbaf3) and reverted it (f6105ddb) when these words replaced it (R148).
- *Size marks* (R145): Large, and Colossal which is also Large; no small mark. **Lane only** (lane/core 6a6f02c6): in this worktree the gallimimus, dilophosaurus and velociraptor still carry `small` [code: frontBack.ts lines 46-52].
- *The move.* A year's clock, lobbyists (three months off), the lease at month 7 or 4, the assistant's lines (06 section 4). No calendar of months exists (section 4 below).

## 2. What a player carries out of the zoo (the end of round 3)

`[measured: node /tmp/day-research/carry.ts 1 200, 14 s, one process]`: the park when Series B is decided, seeds 1-200 each. Median (10th to 90th percentile).

| End of round 3 | follower | optimiser | careful |
|---|---|---|---|
| Days run | 4 (3-6) | 3 (3-3) | 3 (3-5) |
| Cash before the licence's grant, $M | 12.4 (8.5-14.1) | 18.3 (14.3-26.2) | 14.0 (11.2-18.4) |
| The licence's grant, $M (`ROUNDS[3].grantM` x share) | 40; under 40 in 20 games | 40; under in 1 | 40; under in 2 |
| Guests a day | 1076 (1041-1150) | 1150 (1071-1217) | 1069 (1049-1126) |
| Pens | 7 (6-9) | 7 (6-7) | 6 (6-7) |
| Pens by species, mean: gallimimus / stegosaurus / triceratops / diplodocus / dilophosaurus / velociraptor | 1.42 / 1.27 / 1.06 / 1.04 / 1.49 / 1.14 | 1.24 / 1.00 / 1.00 / 1.03 / 1.19 / 1.05 | 1.48 / 1.04 / 1.10 / 1.01 / 0.84 / 0.99 |
| Pens at 3 / 2 / 1 / 0 stars | 4 / 4 / 0 / 0 | 6 / 1 / 0 / 0 | 5 / 1 / 0 / 0 |
| Share of pens at three stars | 50.5% | 86.3% | 84.7% |
| Hunter pens' fences, all games | 526 wire | 449 wire | 286 moat, 80 wire |
| Keeper yards besides the lab | 2 (2-3) | 1 (0-1) | 1 (0-1) |
| Rounds 1-3 all met at the first deadline | 123 of 200 (51 met round 3 a day late) | 196 | 164 (31 a day late) |
| Hunters as the cut counts heads (raptor pen 6, dilophosaurus pen 3): median, then full range | 12; 9 to 18 | 9; 0 to 15 | 9; 0 to 9 |

How animals are counted [code: src/core/frontback/cut.ts line 200; src/core/data/species.ts]: by day a pen is one named animal on its gate sign drawing one crowd; the day has no head count. At the cut a velociraptor pen is 2 packs of `FODDER.packSize` 3 and a dilophosaurus pen 1 pack. 05's band counts a loose raptor pen as 4 own raptors and a loose dilophosaurus pen as 2: at the end of round 3 that is 2 / 2 / 0 own raptors (median, seeds 1-20) [research: docs/design/round-4/research/data/README.md, at d699c6fa]. The careful player's moats hold his.

## 3. Rounds 4 to 6, the Ice Age, the cut and the morning after, as built

| # | Party and letter | Ask | Days | Grant | `maxX` | New |
|---|---|---|---|---|---|---|
| 4 | The Ministry: "Operate under the Dinosaur Parks Act." | 1100 | 3 | 40 | 21 | s.4 control room ($4M), s.7 stations ($8M, upkeep $0.4M) within 10 cells of every path cell, s.14 shelter ($6M) at least 10 cells from the control room (`SECTIONS`, `FB_BUILDING`, `ACT.radiusCells`). While any section is breached the park counts 0 guests and still takes money at the gate [code: rules.ts lines 158-209; day.ts line 162] |
| 5 | The Tourist Board: "A scene draws 25% more guests." | 1330 | 2 | 45 | 23 | Scenes; the tyrannosaur (5, $30M, crowd 420, reach 6, large); s.9 electric or moat; s.11 three weapons a large predator in a certified armoury (`ARMOURY` certify $8M, $1M a weapon). The owner's "Underwhelmed?" line after the first one |
| 6 | The underwriters: "Fill the park for the float." | 1500 | 3 | 45 | 29 | The largest parcel; the Ice Age once the park has 6 pens |

Scripted players, rounds 4 / 5 / 6 met at the first deadline, percent, seeds 1-200: follower 71 / 75 / 79, optimiser 97 / 97 / 87, careful 74 / 55 / 46 [research: round-4/research/builder.md, from `node tools/core-table.ts --seeds 1-200 --jobs 3` at round four's rules]. Lane only (lane/core, round ten): size marks move the headline to 73 / 96 / 53. Walls, build days with a part and no legal place, money aside: the headline's tyrannosaur on 58 of 71 follower days, 21 of 47 optimiser, 70 of 83 careful; "The headline's parcel is columns 22-23, about 40 cells two wide, and cannot hold its own new animal, a pen five wide"; "forest is 1 to 7% of any parcel ... so wood is not the wall; crowding is" [measured by core: `node tools/core-walls.ts --seeds 1-40 --packed 1-20 --land`, lane/core d7a1521d, in its core-account.md round ten]. R147's fix (cut the parcels again) was withdrawn by R148.

**The Ice Age** [code: src/core/frontback/iceAge.ts; `ICE_AGE`]. In round 6 with 6 pens the advisor says "The Ice Age. Mammoths land in ten days. Mark out their ground." [code: fbWords.ts line 160]. Seven parts of 3 x 3 at $0.5M, each beside one already staked (`oneZone`), on any free open or forest ground of the open parcel, which in round 6 is the whole site (`lastParcelOnly` false). **Changed** (R142, builder 17): a part that would leave no room for the rest is refused (`walls-in`, ticket LEAVES NO ROOM); a part in hand snaps to the nearest corner that fits within 2 cells; if nothing fits after the cut the project closes and the herd is one mammoth a part. The advisor names at most `ADVISOR.partsADay` 3 parts a build day. Once every part is staked the mammoths land at the end of the letter's day + 9 (`landDays` 10): one pen over the whole ground, `MAMMOTHS` crowd 500, reach 14, 7 animals, never out, drawn on `ground.steppe` with `animal.mammoth`.

**The cut** [code: iceAge.ts lines 186-224; actions.ts line 319]. The click that stakes part N, N = `ICE_AGE.wait` 3 plus one for each kind of security held: every path cell within `shortWalkSteps` 20 steps of a station's door, 2 certified armouries, every hunter behind a moat, every pen kept. A person has no moat on screen, so a person who owns a hunter waits 3 to 6 parts (a park with no hunter counts as moated). Failing that, a part picked up on round 6's last day; failing that, the bell. Nothing on screen shows N [code: src/core/frontback/view.ts line 191]. The cut by part / pick-up / bell, percent: follower 72/12/17, optimiser 91/0/10, careful 70/15/15 [research: round-4/research/builder.md].

**The morning after** [code: src/core/frontback/morning.ts; rules.ts lines 227-296]. Same park, same day. Pens whose animals were out are broken: no stars. Each keeper yard mends one broken pen it feeds at a day's end, nearest first; "mend now" costs `MEND.share` 0.18 of the animal's and fence's price. The bell moves to at least 2 days ahead (`ICE_AGE.morningDays`). The lost are named at their station; the advisor says `MORNING_LINE`. After the bell: the last card "The float is done" and the open park, whose days run with no ask (R138) until the mammoths land. The builder lane played morning to landing in about 11 min, days 7-16 [report: lane-builder-17.json].

What strangers made of each (sources in section 6):
- Licence. I: "New, but a checklist; the park counted 0 until all three stood. Met on day 6." N: "I have failed two letters on one rule I cannot satisfy, and the game keeps going without saying what I did wrong." [first-half-n/timeline.md]. Builder lane: "A raptor pen fitted, but no keeper yard fitted anywhere near it, and the advisor repeated 'Tumble is hungry. Put a keeper yard beside its lane.' for 8 days" [report: lane-builder-17.json].
- Headline. I: "New on paper; I never found what it was, so in play it was round 1 again. Missed." N: "Tourist Board: I could not act on it at all; the park was shut, and no fence, moat or armoury was in the list." Builder lane: "'No room for a tyrannosaurus on our land'. Missed 990/1330 after +2 days".
- IPO and the Ice Age. I: "Round 1 again with a T. rex, plus an armoury I found by clicking a station on a hunch and mammoth ground that did nothing I saw." I: "Expected to drag out a plot and see a countdown: wrong; it is a fixed square of stakes, and no countdown or thanks followed." N: "Mammoth ground goes on land that is "NOT OURS YET" for everything else."
- The cut. G, asked if it came as a complete surprise: "**Yes**, completely (068)." I, of the cut: it "comes mid-click with no transition". N: "It felt like the end of the letters, not like being deep in a new project". L: "The cut is instant on click: no beat between the stake landing and the night."
- The morning. L: "It was a wait, not a decision." L, before R138: "Barely a game. It is a diorama with a wallet: no day button, no income, no guest count and no goal." N reached it only through the test door: "a different prebuilt park with a "Test door" box on screen (f333)".

What each part is in code, so moving or deleting one can be priced [measured: `wc -l` on each file; line ranges read from the code]. "Screen lines" counts lines naming the part in fbScreen.ts, fbScene.ts, fbFlow.ts, fbWords.ts, fbView.ts, view.ts and players.ts (`grep -c`, a proxy).

| Part | Core source, lines | Core tests | Screen lines | Checks keyed to it in tools/first-half-check.ts |
|---|---|---|---|---|
| The Act (s.4, s.7, s.14, s.9, s.11) | rules.ts 141-175 (35), regulation.ts 29, players.ts 525-655 (131), certify in actions.ts (10) | in frontback.test.ts | 136 | 370 (s.7 "word for word"), 373, 387 |
| Scenes | about 170 with screen and art (round-4 count) | frontback.test, cut.test, fbScene.test | 80 | 387 and the headline found by `STAR_ROUND.scenes` |
| The Ice Age and the herd | iceAge.ts 1-180, players.ts 108-217 (110), view.ts 188-228 (41), readHerd (14), `ICE_AGE`+`MAMMOTHS` (56) | iceAge.test.ts 568 | 190 | 282, 435 |
| The cut | iceAge.ts 181-224 (44), cut.ts 332, night.ts 232, fbFlow.ts 237 | cut.test 161, night.test 132, fbFlow.test 286 | (in fbFlow) | 435, 442, 456-471 |
| The band | band.ts 569, src/level/band.ts 148, `BAND_05` (53) | band.test 156, level band.test 53 | none by day | none |
| The morning, mending, the open park | morning.ts 52, rules.ts 227-296 (70), mendClick (22), mendOrder (17) | iceAge.test, frontback.test | 175 + 15 | 480-541 |
| Grounds and late parks | grounds.ts 167, referenceParks.ts 71, `OPEN_GROUND`/`LATE_PARK` (24) | referenceParks.test | 90 | none |

The whole frontback core (src/core/frontback) is 4,453 source lines and 1,620 test lines, with 436 lines of tables in frontBack.ts; the builder screen (src/game/builder) is 3,963 source lines [measured: `find <dir> -name '*.ts' | xargs cat | wc -l`, tests apart]. Any change to a table in frontBack.ts changes the rules' stamp, and old saves then say "older rules" [code: src/core/frontback/stamp.ts].

## 4. What exists that an island could stand on, and what does not

**A ground** [code: src/core/frontback/park.ts lines 98-110; grounds.ts]. `FbGround`: use (`'safari' | 'hunt'`), species, head, name ("the Raptor Safari", "the hunting ground"), irregular cells, fence, a front gate on the path and a keeper gate (-1 for none). Its cells are `KIND.pen` owned by its id. `layGround` lays it and its gate's path; `freeGrounds` finds pieces of free open or forest land, beside the path first, then the most compact. `OPEN_GROUND`: 1.5 cells a head, electric. No act lays a ground, it draws no guests, it has no price; its mend price is a pen's of its species. At the cut its animals are out by a pen's rule, and electric is always out [code: grounds.ts line 128]. `groundsOf` reads the mammoths' herd as a ground too.

**The herd's rule today.** The only herd is the mammoths: 7 animals, one pen's stars, no breeding, no eating, no deaths, never out. A ground's head changes only through `NightReport.dead`, which no night fills yet [report: lane-core-9.json].

**Late parks.** The three test parks (compact, sprawling, exposed) are scripted parks at the cut with `LATE_PARK` added: a Raptor Safari of 12 velociraptors (18 cells) and a hunting ground of 10 (15 cells), no keeper lane, so all hungry [code: src/core/testing/referenceParks.ts]. Raptors owned 40 / 43 / 52, awake at night 32 / 26 / 32 on the band, none asleep, rounds 51 / 42 / 51, the band's walk 1776 / 1992 / 1464 m [report: lane-core-9.json, `node tools/core-owned.ts --seeds 1-3`].

**Parcels.** Six column bounds on one site (`ROUNDS[].maxX` 13, 16, 19, 21, 23, 29); a bridge or a day late opens `BRIDGE.columns` 2 more [code: park.ts lines 274-276]. Unopened land shows NOT OURS YET. Land has no price.

**The band** (05 rule 12) [code: band.ts; `BAND_05`]: jobs 5 to 7 on a walk of 1500 to 2100 m; the park's own loose raptors only, 2 to a pack; over the count (own pulled `pull` 0.3 of the way to one raptor per 40 m) the farthest packs sleep; 1.6 rounds a raptor, at least 14, 6 at the door, 12 in the rifle. Lane only: `pull` 0.5 (lane/core 41c61a65). Temporary: `addedRaptors05` adds 05's raptors to every park that keeps no hunters on a ground (`ownsItsNight`), which is every park a player builds.

**The cut's trigger** is the Ice Age's Nth part, a pick-up on round 6's last day, or the bell (section 3), and the test door's B at any moment.

**What does not exist** [measured: `grep` in src]: zones (the word appears only for the Ice Age's one zone); a ground's settings (locked down, tours, roam, hunt) or a toggle per animal; a map larger than the site (`FB_SITE` 30 x 20 sizes every typed array through `W`, `H`, `N` in park.ts; 41 non-test files import that module); months (no "month" in src; the calendar is days); breeding, growth, eggs (the lab's only breeding is the lethal answer's replacement at 0.075 of the price); plants or food on open land; a price for land; a rival; a restaurant, a resort, a hunt or a safari that earns.

## 5. The site and the night

The day's site is `FB_SITE` 30 x 20 cells, 50 m on paper. The night's is `SITE` in src/core/data/scale.ts, the same 30 x 20, walked at `CELL_WORLD_METRES` 24: 720 x 480 m. 28 non-test files read `SITE`, among them src/level/generate.ts, geometry.ts, the first-person map and the scripted bots [measured: `grep -rlnw SITE src`]. Terrain is open, forest, ridge or water: one river in the north rows, 2 ridges, 4 forest patches (`TERRAIN`) [code: src/core/park/site.ts].

How the level is made [code: src/core/frontback/night.ts]: `nightOf(park, seed)` writes the FbPark as the old core's `ParkState` (`parkStateOf`: pens with fence tiers 1-3, a deck at each seen front, the path and the lane as one walk, the control room as the bunker, the shelter as the strongpoint, each missing one on a free cell by the walk, unpaid; stations; no yards, no armouries, no grounds), then the test door's `cutAt` (src/core/testing/cut.ts) supplies stations for the old Act's reach and calls `generateBreachLevel` (src/level/generate.ts, 832 lines; geometry.ts, 441). The band places jobs, packs and racks on the night's own walk graph (src/level/band.ts `nightSiteOf`, then `bandOf`).

Every level ever generated is one 30 x 20 grid of 600 cells. The most populated are the late test parks (10, 12 and 13 pens and 22 raptors on grounds). `nightOf` took 332/289/313, 338/337/335 and 329/326/333 ms on compact, sprawling and exposed, three seeds each, at load average 10-12 on 8 threads [measured: `node /tmp/day-research/night.ts`]. tools/core-table.ts's header says its `--night level` takes "~2.5 s a night" [code]. Nothing measures a larger grid: the cell count is a module constant. Two parts of the work grow faster than the cell count: the band's path search takes the next node by a linear scan [code: band.ts lines 189-205], and geometry walks every cell edge for walls [code: geometry.ts lines 165-177].

Open ground at night today [measured: `nightOf` on the test parks, scratch `night3.ts`]: the level grid has 188 to 233 'open' cells and 9 to 13 'forest' of 600; paths 162 to 185; pens 141 to 160. Meadow and pen ground slow the walker to 70%, forest to 50% (`GROUND`) [code: src/core/data/breach.ts line 218]. A ground's 33 cells are written as plain open or forest ground with no fence and no animal, and the staked plots as open ground: this night reads no ground. So its raptors on the test parks are 20, 18 and 24 velociraptors (with 12, 9 and 12 compys) on compact, sprawling and exposed, one or two to a pack, placed by the band with its temporary adds [measured: scratch `night3.ts`, `nightOf` at each park's own seed]. **Lane only** (lane/gameplay 1ba208d5): `ParkState.grounds` carries them, a held ground's fence stands as walls, and its packs stay inside.

Arithmetic on 06's guess (an island of 8 x 6 zones, a zone the size of the zoo's first site): with a zone of the whole site, 48 x 600 = 28,800 cells; with a zone of the seed parcel (14 x 20 = 280 cells), 13,440. Today's generator, band and walk graph take exactly one 600-cell site.

## 6. The strangers on the day, in their own words

| Who | Build | Played | Minutes per round 1 / 2 / 3 / 4 / 5 / 6 | Total | Lost | Waiting |
|---|---|---|---|---|---|---|
| G | 428475f9 | rounds 1-2, that build's cut | 6.5 / 19.7 [stamps: first-half-g/README.md] | 28 min | 10% | 9% |
| I | f4e069f9 | 1-6, the cut | 5 / 16 / 52 / 18 / 32 / 19 [stamps: first-half-i/README.md] | 144 min | 33% | 9% |
| N | b73e573f | 1-6, the cut, 7 min of night | 5.3 / 7.1 / 12.0 / 33.3 / 5.1 / 3.1 [stamps: first-half-n/timeline.md] | 66 to the cut, 79.5 in all | 36% | 3% |
| L | test door | the morning only | none | 62 min | 37% | 11% |
| Builder lane (built it; no stranger) | d8c72ec9 | 1-6 by hand | 3 / 1.5 / 6 / 12 / 5 / 5 [report: lane-builder-17.json] | 32 min | | |

04's guess for a first-timer was 15 to 25 minutes. fourth-half and fifth-half played the old value builder (30 and 61 min to the IPO card). G and I played at 1 to 9 frames a second, N at 15 to 60 by day. N and I had read code that names a night before playing; G had not.

**Where the time went.**
- N: "about 29 minutes lost out of 79.5 minutes of play (36%). That was 2.5 min on the eye plate, 1.5 min on where a station could go at all, 14 min on the last uncovered stretch of path, 7 min running days with the park shut and nothing I could act on, and 3.5 min following the night's arrow." [first-half-n/README.md]
- I: "lost about 48 of 144 minutes (33%): ~25 min in round 5 not knowing what a scene is, ~15 min in round 3 finding a spot that spoils no view, the rest in short spells. Waiting about 13 minutes (9%), watching the days run." [first-half-i/README.md]
- G: "L 2 min 45 s (10%): 2 min 15 s trying to pan with the keys (044), 30 s at the start of the tunnel being "CAUGHT" before I pressed anything (070)." [first-half-g/README.md]
- L: "moving a pen by mistake 3, placing the stake 2, the first morning with nothing to decide but where to look 8, a keeper yard that would not fit 4, a new pen that only lost guests 6." [morning-l/README.md]
- Old builder: "The six days were 13 minutes of watching a bar with three sirens." [fourth-half/README.md]

**What they did not understand.**
- G: "The red flag with a slashed eye I misread as "unfed" for a round and later guessed meant "view spoilt"" and "I never acted on a sign. I acted on the man's sentences and the +N on the ghost." [first-half-g/README.md]
- I: "Nothing on the map, the previews, the signs or the advisor told me what a scene is." and "Money stopped mattering after round 1 because it refilled between rounds unexplained" [first-half-i/README.md]
- N: "Bramble broke out while ★★ fed (f056), so I took breakouts to be random"; "I never found a sell, and that is exactly what would have freed my park."; and of the investors' letter, it "was MET with three pens spoilt; the words on the letter were not the test." [first-half-n/README.md]
- L: "I do not know what "the cull" is." and ""2 more columns are ours for the day": I could not find them." [morning-l/README.md]

**What they enjoyed.**
- G: "the first pen bursting into a lush habitat with a big triceratops (016); turning the diplodocus pen and seeing stars, guests and two prices change together (038-041)" [first-half-g/README.md]
- I: "turning Juniper in place, "Juniper's view is clear ★★★" (083); one turn of a pen changing −8 to +106 (095)" [first-half-i/README.md]
- N: "The yard going down and both signs turning to two stars with a chime (f038)." and "picking up the dead keeper's map and seeing my own island and park from above, with a route across it (f312)." [first-half-n/README.md]
- L: "Best moment so far: a decision with a visible, named result." [morning-l/timeline.md]

**On text.** Words read: G about 190, N about 450, I about 800, L about 130 (their counts).
- G: "I could have done without the man's first line ("What, you thought we could clone dinosaurs...", 27 words, no instruction), the second "To work" card for each party (it repeats the strip), and "TAKEN"."
- N: "I could have done without the advisor's two jokes, which took the hint slot", "without the s.4 line (the list already outlined the control room), and without "a day, expected" under every count."
- I: "I could have done without the advisor's opening jokes and the "s.4 / s.7 / s.14" numbers; I missed words that were not there: what a scene is, and what "TOO CLOSE" is too close to."
- The jokes G, N and I name are the owner's clone and expect lines, which stay word for word (brief, fixed item 9).

**What stopped them dead.** N: "thirty minutes of "NEEDS CLEAR LAND" around one red stretch of path with $200M in the bank (f229)." I: "round 5, clicking the strip and the advisor to learn what a scene is, and nothing answering (198)." G: "the sudden jump to a dark chase and being caught before I touched a key (068, 070)." Builder lane: "No room for a tyrannosaurus on our land". On failing: G "I never felt near failing: 128/100 and 504/440, money to spare."; I "I was never near failing: a missed round says "Missed; on to the next." and money always came back."; N failed three letters on one rule.

**What a first-timer does that a scripted player does not.** The players in src/core/frontback/players.ts read every candidate's preview, never hover, never wait, and slip only when `--slips` is set (`FB_PLAYERS.peopleSlipShare` 0.1, a guess).
1. Takes the letter's words as the test. N Q5 ("the words on the letter were not the test"); G read "Keep every animal fed. 440" as two goals [first-half-g/README.md].
2. Does what the advisor's last line says and little else. G: "the game always named one; I followed it"; N followed s.7 for 14 days.
3. Hovers a sign, a card or the strip for an explanation and loses minutes when nothing answers. G's list of "Clicks and keys that did nothing"; N 2.5 min on the eye; I 25 min on "scene".
4. Never finds the sale. N and I ("No sell found."). The optimiser sells to make room (players.ts `makeRoom`).
5. Fills the land with no room left for later asks. N: "I would leave clear ground in the middle for the buildings the later letters ask for"; I: "keep a 6x6 hole for the T. rex".
6. Hunts for a place for a part. fifth-half: "Placing things is a hunt: 13 refused hovers, 6 of them for one diplodocus pen."; L 2 min placing the stake; builder lane: "Placing a diplodocus or a yard had taken about 8 tries each."
7. Runs empty days past a wall. N: "7 min running days with the park shut".
8. Watches the days run: I 13 min, fourth-half 13 min, L 7 min.
9. Builds where the pointer is when the ghost lags. N: "A station built where my pointer was, not where the ghost had been drawn, which took a star off Sorrel (f139)."
10. Takes breakouts as random and never links the bill to stations. N; I ("Hunger and breakouts, no: I took breakouts as random").
11. Reads a second pen of a species as a bad spot. I: "A third dilophosaurus at +2 read to me as a bad spot, not as a repeat species".
12. Accepts a spoilt view to make the number. N, decision 8 [first-half-n/timeline.md].
13. Misses lines hidden under a panel. N: "The s.9 and s.11 card covers the Tourist Board's second line".
14. Moves a pen by mistake. L: "moving a pen by mistake 3" min.
15. Learns the controls by trial: G 2 min 15 s on pan keys.

## 7. The day's art an island could use, and what is missing

108 assets in src/assets/looks/brochure/assets/ [measured: `ls | wc -l`]; descriptions from src/contract/asset-names.ts. **Changed** since round 4: `animal.mammoth` and `ground.steppe` are merged; morning props (`prop.repair`, `prop.wreath`, `prop.trample`, `prop.spoor`, `prop.half-mast`) are in.
- Animals: `animal.gallimimus`, `.stegosaurus`, `.triceratops`, `.diplodocus`, `.dilophosaurus`, `.velociraptor`, `.apex`, `.mammoth` ("Builder only"), `.compy` (night).
- Land: `ground.park` ("Meadow ground under the whole site"), `ground.forest`, `ground.ridge`, `ground.water`, `ground.steppe`, `ground.pen` ("Paddock ground inside a pen", the test parks' grounds), `ground.exhibit`, `ground.moat`, `ground.verge` ("Outside the surveyed site, a clipped hedge and gravel verge"), `ground.coast` ("The Caldera island shelf, lagoon, wooded keys and south causeway", 4096 m); `plant.meadow`, `.areca`, `.heliconia`, `.rosette`, `.sea-almond`. The zoo is already drawn on an island.
- Ways: `ground.path`, `ground.drive` ("Two-lane road from the shuttle loop"), `ground.service-road`, `ground.forecourt`.
- Vehicles: `vehicle.shuttle`, `vehicle.car` (parked), `prop.jeep` ("response team vehicle"), `vehicle.helicopter` (the night's ending).
- Buildings and viewing: `building.visitor-center`, `building.lab`, `building.yard`, `station.security`, `building.bunker`, `building.strongpoint` ("vault and helipad"); `platform.viewing`, `platform.deck`, `tunnel.glass`.
- Fences and gates: `fence.wire`, `.electric`, `.heavy`, `.light`, `.service`, `.broken`; `gate.pen`, `gate.keeper`, `gate.site`.
- Signs: `prop.sign.gate`, `prop.sign.scene` ("counted flags above the viewing spot"), `prop.sign.exhibit`, `prop.sign.pip`, `prop.sign.regulation`, `prop.welcome`, `prop.plot`.

Plainly missing: wild land distinct from the park's meadow; a zone's edge or boundary marker; a vehicle on a tour track, and the track; a resort or lodge; an airstrip (only the helipad); a town or houses; a sign with three counts and arrows; a threat meter; an egg, nest or hatchery by day; a restaurant; a hunter.

## 8. What guards the surprise by day, and words.md's failing list

- `SPOILERS` [code: src/core/view/spoilers.ts]: 31 substrings matched in lower case: 'first person', 'first-person', 'wasd', 'w a s d', 'mouse look', 'mouse to look', 'look around', 'click the view', 'hold the mouse', 'rifle', 'flare', 'shoot', 'reload', 'sprint', 'crouch', 'your hands', 'your character', 'walk into', 'walk back', 'with you', 'spots for you', 'standing on the deck', 'on the deck for', 'ride out', 'best spot', 'to attend', 'relay', 'hold e', 'hold m', 'hold use', 'thumb'. So "shooting", "rifles", "with your" and "ride out" fail.
- The roster Okafor, Reyes, Dana, Marsh, Abara, Lindqvist never shows by day [code: src/core/data/risk.ts line 32].
- tools/first-half-check.ts (`pnpm -s check:first-half`, a browser run) holds every visible line before the cut against `spoilersIn`, the roster and `/test door|attack/i` (line 75): the word "attack" anywhere by day fails. Named checks by line: 204 title and description; 209 founders' letter; 214 palette shows animals only; 216 clone line; 253-262 pan keys, B and Shift+B do nothing, no test door line; 282 Ice Age sentence; 299 "Underwhelmed?"; 307-314 renaming; 341-365 verdict cards, near miss, bridge; 370 s.7 word for word; 373 the Act's buildings; 387 tyrannosaur behind electric; 394 expect line on the first hunters (keyed to Series B); 419 red line; 427 lanes laid; 433 tyrannosaur placed; 435 the staked part is the cut; 442 the door's code never fetched; 456-541 night, morning, last card, open park.
- src/core/view/spoilers.test.ts plays the old game's personas to the breach and holds every advisor table (`OWNER_LINES` and five more) and index.html against the list. fbWords.ts lines are held only by the browser check.
- src/gfx/rigs/iso.test.ts (R38): one fixed 2:1 dimetric angle at every zoom, no tilt, no perspective.
- 04 8.3 "Nothing counts down": `IceAgeView` carries parts asked and staked, never N [code: view.ts line 191]; no test holds a day screen to that.
- Lane only (lane/words f5e0cd56): `src/core/data/words.ts` and `tools/words.test.ts` fail on a coined word shown before its line; the failures may only shrink.

docs/design/words.md fails 21 first-half rows (8 words, 13 pictures), worst first:
1. "scene", its banner and kinds: nothing says what it is (I lost 25 min); GENTLE on the banner where the letter says grazer.
2. The hand's red line and cross: never labelled (I saw seven at once; N read them as "lane crosses").
3. "unspoilt" and the crossed eye: G read it as "unfed"; the investors stamped MET with views spoilt.
4. The siren's card: a bell, a name, Stun, Lethal; what happened and why is never said.
5. Gold stars and empty sockets: what one star means is never said.
6. "columns" and the gold wash of a near miss: never found on the map.
7. The purple glow: never explained, and any line about who sits there risks the surprise.
8. "mend", "broken", the hammer: the morning's line never comes after a cut at the bell.
9. The last card's seals; "the bell"; "the float": met or missed shows only on hover; the two words are never defined.
10. The lab's lane cell in Seed, the gold line, the lit ground and the gold square: shown before any line explains them.

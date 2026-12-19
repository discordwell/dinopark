# The day as built, for the response screen and the big break

Research for design round 7 (brief: `/home/user/coordinator/jobs/zones/brief.md`). Written 2026-12-19. It describes the worktree `/home/user/trees/zones` at 9d1d0f7f. `git diff --stat 4e38c30e 9d1d0f7f -- src tools` is empty, so the numbers below hold for both commits. It proposes no design.

**Labels.**
- `[code: f NAME]` is read from file f, constant or function NAME.
- `[M1]` is printed by `cd /tmp/round7-day && node count.ts`; `[M2]` by `cd /tmp/round7-day && node cutby.ts`. Both are scratch scripts outside the repo. They import this worktree's `src/` and `tools/`, play seeds 1 to 20 per scripted player, and write nothing. The zoo plays `playGame` to the cut with no night. The island plays `playIsland` on `zooSourceResearch`, from the landing to the cut.
- `[arith]` is arithmetic on the numbers beside it. `[counted]` is words counted by hand.
- `[doc: f s]` is written in a design document. `[report: f]` is a cold player's file under `docs/play/`. `[research: r5]` is `docs/design/round-5/research/day.md`.
- Rounds are numbered 1 to 6 as 04 counts them (Seed, Series A, Series B, the licence, the headline, IPO). The code counts 0 to 5.

**Which game is on the plain address.** The zoo's six rounds on the new core (`src/core/frontback`, `src/game/app/fbGame.ts`), the cut in the Ice Age, the night, the morning after. The island lives behind `?day=island` and `?island=1`; `ISLAND_REPLACES_ROUNDS_4_TO_6` is false [code: src/game/main.ts]. When it flips, rounds 4 to 6 leave the zoo, and with them the licence and the Act, stations, armouries, the control room, the shelter, the T. rex and the IPO [doc: docs/design/step-10-list.md].

## 1. Animals getting out by day

### 1.1 The zoo, as built (the plain address)

**Trigger.** Each pen rolls once a day, seeded [code: src/core/frontback/day.ts breakoutChance, sirensOf]:
- `breakoutChance` = menace × fence risk, × 2 when the pen is unkept (`STARS.unkeptRisk`, from round 2), × 0.5 when a control room stands within 5 cells (`DAY.controlWatchRisk`, `controlWatchCells`).
- Menace a day [code: src/core/data/frontBack.ts FB_SPECIES]: gallimimus 0.01, stegosaurus 0.01, triceratops 0.015, diplodocus 0.005, dilophosaurus 0.04, velociraptor 0.06, tyrannosaurus 0.05. Only the tyrannosaurus is `large`. It comes with the headline, round 5 [code: ROUNDS].
- Fence risk: wire 1, electric 0.5, moat 0.25; prices $0, $3M, $6M [code: FB_FENCE].
- The first day of Series A always sounds one siren, at the most likely pen [code: day.ts sirensOf, `DAY.firstSirenRound` 1].

**What the player sees.**
- The day runs 6 s (`FB_VIEW.daySeconds`) [code: src/core/data/fbLook.ts]. Sirens fall at (i+1)/(n+1) of the day. The day stops at each until it is answered [code: src/core/view/fbView.ts sirenTimes; src/core/view/fbFlow.ts flowTick].
- 'park.siren' and 'park.gasp' sound at the pen [code: src/core/view/sounds.ts].
- The view glides for 0.8 s (`glideSeconds`) to zoom step 4 (`sirenStep`) and centres the loose animal, which walks off outside the back gate [code: fbLook.ts FB_VIEW; src/game/builder/fbScreen.ts looseAt; src/assets/looks/brochure/assets/day-loose.ts].
- A card (`.fb-siren`) is placed by the pen: a red border #ed4034 with a 4px red glow, a bell, the species glyph, the pen's name at 17px weight 800, and two buttons, `Stun` and `Lethal`, each with its bill in red 14px "-$X.XM". It offers only the nearest team's two answers [code: fbScreen.ts; src/core/view/fbWords.ts BUTTON].
- The first siren also says `SIREN_FIRST` for 8 s (`reactSeconds` 4 × 2): "Bramble’s out. Stun puts it back.", plus " Hungry ones get out more." when hunger played a part [code: fbWords.ts, fbScreen.ts].
- No team, jeep or marker is drawn by day. No file in `src/game/builder` names `person.detail`, `marker.team`, `marker.incident`, `fx.stun`, `prop.jeep` or `vehicle.helicopter` [measured: `grep -rln` over `src/game src/core/view`; only night and old-core files name them].

**Who answers.** A team walks from the nearest security station, or from the lab before any station stands. For a large predator only stations with a certified armoury answer [code: day.ts]. Stations come with the licence (round 4; `FB_BUILDING.station.round` 3 in the code's count).

**Cost** [code: day.ts billOf; frontBack.ts DAY]:
- min($6M, $1M + $0.15M a step the team walks, the walk × 1.5 for a stun) (`billMaxM`, `billBaseM`, `billPerStepM`, `stunStepShare`).
- Lethal adds 0.075 of the animal's price (`lethalReplaceShare`). An unreachable pen counts 40 steps (`unreachableSteps`).
- Nobody is hurt and no roster exists: "The new core keeps no roster and hurts nobody by day" [code: src/core/frontback/cut.ts]. A breakout by day leaves nothing out for the night [code: cut.ts PenOut].
- Measured to the cut [M1]: $7.0M, $5.8M, $4.1M billed a game (follower, optimiser, careful); lethal chosen for 22%, 36%, 22% of sirens.

**What the player can do.** Choose Stun or Lethal. Nothing else is asked, and the build is shut while the day runs (`flowAct` accepts only the build beat) [code: fbFlow.ts]. The scripted players pick `cheapestAnswer` [code: day.ts]. `NEAR_MISS` {share 0.1, feeM 3} is a deadline rule for guests short by under 10%, with no animal in it [code: frontBack.ts].

**The threat dial.**
- `threatOf` is the mean of each pen's look over `most` 5: animal 1, hunter +2, large +1, colossal +1; × fence 1, 0.75, 0.5; × 0.8 when kept; × 0.7 with a station within 6 cells [code: src/core/frontback/threat.ts; frontBack.ts THREAT].
- It sits in the cash panel as 'Threat'. Its first move says 'Threat needle moved. Hunters and big ones push it; keepers calm it.' [code: fbScreen.ts THREAT_NAME, THREAT_FIRST].
- "It decides nothing" (R148) [code: threat.ts; the test is in section 5]. Median reading at the cut: 0.31, 0.32, 0.21 [M1].

### 1.2 The island, as built (`?day=island`)

There is no breakout event. A zone whose meat-eaters run loose pays a bill each month by its security rating [code: src/core/island/month.ts endMonth; src/core/data/island.ts SECURITY].

**The rating, number by number** [code: src/core/island/rating.ts; island.ts SECURITY]:
- Base by setting: locked 4, tours 2, roam 1, hunt 1.
- Minus: 2 for a pack in a zone that is not locked; 1 for a pack over 12; 2 for a T. rex.
- Plus: a station 3 for the first and 1 for the second; a fence 2; a moat 3; an armoury in or touching the zone 1; a guest shelter 1; a guest escape 1; the control room in the landing zone 1.
- Clamped to 0 to 10. The chip's card lists the parts (`ratingParts`).

**What it does by day.**
- Guests' comfort by rating 0 to 10: 0.35, 0.55, 0.8, 0.95, 1, 1, 1, 0.95, 0.8, 0.7, 0.6 [code: SECURITY.comfort]. 07's guests by rating: 20, 32, 46, 55, 58, 58, 58, 55, 46, 40, 35 [doc: 07 s10].
- The bill a month by rating 0 to 10: $4M, 3, 2, 1, 0.75, 0.5, 0.25, then 0 from 7 up, halved with a guest shelter [code: SECURITY.bill]. `endMonth` adds it to upkeep [code: month.ts]. The band is 3 to 7 (`bandLow`, `bandHigh`).

**What it does to the night.**
- The Ice Age's N rises by round(median rating of the loose-hunter zones / 2.5), at most 4 [code: month.ts iceMore].
- A pen in a zone rated 7 or more holds; a zone rated 6 or more keeps its pairs home [code: island.ts ISLAND_NIGHT heldAt, homeAt].
- Guests live at 8% a point, plus 25% with a guest shelter, plus 25% with a guest escape, at most 95% [doc: 07 s10; I did not find it in the code].

**Lines** [code: src/game/island/islandWords.ts ISLAND_LINES]: 'Every zone gets a security rating, 0 to 10. People are most comfortable between 3 and 7.' (17 words); 'Guests like a way out. A guest shelter or escape adds a point.' (13); 'Too many guns here. Guests came for the dinosaurs.' (9) [counted]. His words: "your advisor will tell you that people want their dinosaur experiences to be safe and provide a 0-10 Security Rating for each zone; he'll say that people will be most comfortable between 3 and 7 (this is accurate and has gameplay consequences)." [doc: docs/owner-notes.md]

### 1.3 What a small breakout would replace, and what would be new

- Replaced on the plain address: the siren card and its two buttons (`.fb-siren`; the day eye's mark `siren:answer`) [code: fbScreen.ts; src/core/view/shown.ts]. On the island: the monthly bill, which `rules.test.ts` holds to the rating [code: src/core/island/rules.test.ts].
- The old core's console survives as code only: `src/core/view/consoleView.ts` (260 lines) and `src/core/ops/response.ts` (127 lines: `teamRoute`, `hurtChance`, `stunMember`, `atRisk`). Its screen `src/game/console/consoleScreen.ts` is deleted, and the plain address never reaches it.
- The rulings it was built to: R70, "A small breakout is seen" (the animal drawn where it is, the team seen going from its station, the line saying who is at risk); R86, "A small breakout is a decision", with his "if you're way too fast and loose the dinos will breach but it's contained and expensive, like you control the security team from your forward command console"; R37, the detail named on a station's card and "the same names on the console in the small breaches" [doc: 03-rulings].
- After 07 step 10 the zoo keeps rounds 1 to 3, where no station exists, so its breakouts would be answered from the lab alone [doc: step-10-list.md; code: FB_BUILDING.station.round 3].
- New, with nothing in today's day: a second screen and a move to it; units that move and fight; orders; guests, the animal's life and the men at stake by day; anything that flies; weather; detectors and a barrier that shuts a zone's gate until its sensors read clear [doc: 08 s4, s7.2].

## 2. People and machines a response could command

| Who or what | Zoo (plain address) | Island | Drawn by day |
|---|---|---|---|
| Security station | $8M, $0.4M a day, from round 4 [code: FB_BUILDING.station] | $8M, $0.4M; +3 then +1 to the rating [code: BUILD, SECURITY] | zoo: a building; island: the `station.security` kit at scale 5.4 [code: brochure/island/index.ts] |
| Armoury | certify a station $8M, $1M a weapon, $0.4M upkeep [code: ARMOURY] | $11M, $0.4M; +1 in or touching [code: BUILD] | island: the same kit |
| Control room | $4M, round 4; halves breakouts within 5 cells; its door is the night's bunker [code: FB_BUILDING.control; frontback/night.ts parkStateOf] | $4M, landing zone, +1 [code: BUILD] | yes, with the purple glow (R39) |
| Keepers | yards $6M, $0.4M, from round 2; unkept doubles the chance [code: FB_BUILDING.yard, STARS] | none ("No keepers on the island") [code: src/core/island/threat.ts] | zoo: `person.keeper` walks in the crowd [code: src/game/builder/topDownScene.ts] |
| Vehicles on tracks | none | `track` $3M, $0.2M; Tours raises it [code: BUILD] | island: the track's ground; a `jeep` piece (`taxi`) exists, and `islandScene.ts` places none |
| Guest shelter | staff shelter $6M, round 4, `works: false` [code: FB_BUILDING.shelter] | $3M, $0.1M; +1, halves the bill [code: BUILD, SECURITY] | island: `guestShelter` |
| Guest escape | none | $6M, $0.2M, coast only; +1 [code: BUILD] | island: `guestEscape`, a boat or jeep stand |
| Airstrip | none; s.14: "One staff shelter with a helicopter pad, no nearer than 500 m to the control room." [code: frontBack.ts SECTIONS.s14] | airstrip $15M, $1M, 150 seats; runway $20M, 400 [code: BUILD] | island: `plane` at the landing [code: src/game/island/islandScene.ts] |

**Nothing flies by day, and there is no weather by day.** No helicopter, storm, aviary or flying animal is in the day's code. `grep -rli "aviary\|ptero\|flying" src --include=*.ts` finds nothing outside tests [measured]. What comes nearest:
- **Helicopter.** `vehicle.helicopter` (clips idle, takeoff, heliFar, heliNear, heliWait) is the night's escape helicopter on the strongpoint pad. `building.strongpoint` is an empty pad with a windsock [code: src/contract/asset-names.ts]. By day only s.14's line names a pad. 07 section 11 puts the plane and its sockets at the airstrip as the night's way out [doc: 07 s11]. 08 6.1 puts rapid response helicopters in the day [doc: 08 s6.1].
- **Storm.** The night's lighting has a storm sky for its reflections [code: src/gfx/lighting.ts stormReflections]. 08 6.2 grounds the night's air in a storm when there is no aviary [doc: 08 s6.2].
- **Aviary and flyers.** No species flies, in `FB_SPECIES` or among the island's animals. 07 has no aviary.
- His words: "helicopters are really good. You can shoot them and they can't really shoot back. They can't jump at you so your park is going to want to have a couple of rapid response helicopters." "If you have an escape from the aviary, they will fuck up helicopters. ... so if there is an aviary breach, you want to be taking them out with ground troops." "there are occasionally tropical storms that helicopters can't fly in." [doc: owner-notes.md]

## 3. Time by day

**The zoo's clock.**
- A day is 6 s of run time, then its line for 3.5 s (`dayEndSeconds`). Before a verdict the closing waits 2.1 s (3.5 × `verdictAfter` 0.6) [code: fbLook.ts; arith].
- Rounds hold 2, 2, 2, 3, 2, 3 days, and a round ends on the first day its ask is met [code: frontBack.ts ROUNDS; research: r5 s1]. The scripted players ran a median 9, 5 and 9 days before the cut [M1].
- A person's minutes per round, 1 to 6: stranger I 5 / 16 / 52 / 18 / 32 / 19, 144 in all; stranger N 5.3 / 7.1 / 12.0 / 33.3 / 5.1 / 3.1, 66 to the cut [research: r5 s6].

**The island's clock.**
- A month is 60 s on the wall clock, with its bar [code: src/core/data/islandLook.ts monthSeconds]. There is no end-month button.
- Before the player's first click that does something, the month stands still (R163 (3)). Letters show in a status panel on the top bar and stop nothing [code: src/game/island/islandScreen.ts]. The hand keeps what it holds over a month's end.
- 07's person-pace model gives a first-timer's month as 2.4 to 2.9 minutes [doc: 07 s17] and 70 to 78 minutes to the cut, medians by player [doc: 07 s20].
- The scripted players took a median 17, 13, 15, 13.5, 16 and 19 months (follower, optimiser, careful, neglect, first-timer, no safari) [M1].

**What runs while the player watches.** Zoo, inside a day: guests and keepers walk, money counts, sirens sound, and the build is shut [code: fbFlow.ts flowAct]. Island: the month's bar runs, herds and beds move, and the build stays open [code: islandScreen.ts runClock].

**Where an interruption meets no decision in progress, as the flow stands.**
- Zoo: inside a day, after "Run the day" and before its line, where the build is shut. The siren already stops the day there and waits (`waiting`) [code: fbFlow.ts flowTick]. A letter or verdict card is open for reading. In the build beat a piece may be in hand.
- Island: only before a month's first click. Elsewhere the build is open and a piece may be in hand.
- Stranger U met the zoo's wait at a bad moment: "**A breakout hid behind a disabled Run button.** I clicked a greyed "Run the day" for a minute while a Stun/Lethal card waited off to the side" [report: first-half-u/README.md].

**How often each scripted player meets a breakout.** Zoo, seeds 1 to 20, to the cut [M1]:

| | follower | optimiser | careful |
|---|---|---|---|
| sirens before the cut: mean, median, 10th to 90th | 2.8, 3, 1 to 6 | 1.9, 2, 1 to 3 | 1.9, 2, 1 to 3 |
| sirens a game by round S / A / B / licence / headline / IPO | 0.05 / 1.00 / 0.70 / 0.30 / 0.30 / 0.40 | 0 / 1.00 / 0.20 / 0.20 / 0.45 / 0.10 | 0 / 1.00 / 0.25 / 0.20 / 0.35 / 0.05 |
| share of days with a siren | 0.27 | 0.31 | 0.22 |
| expected pens out a day at the cut (sum of `breakoutChance`) | 0.254 | 0.257 | 0.127 |
| threat dial at the cut, median | 0.31 | 0.32 | 0.21 |

One siren of each game is the forced one on Series A's first day. At N's 66 minutes and the follower's 2.8 sirens that is one each 24 minutes; at I's 144 minutes and 1.9, one each 76 minutes [arith]. The strangers counted four (I) and two "in fifteen days" (U) [report].

Island, seeds 1 to 20, the landing to the cut [M1]. The rating sets the bill; the dial decides nothing.

| player | months | billed zone-months: mean, median | share of months billed | bill a game | billed zone-months at rating 0 / 1 / 2 / 3 / 4 / 5 / 6 | threat at the cut |
|---|---|---|---|---|---|---|
| follower | 17 | 17.0, 18 | 0.60 | $20.9M | 20 / 3 / 51 / 106 / 160 / 0 / 0 | 0.37 |
| optimiser | 13 | 13.3, 14 | 0.60 | $14.3M | 20 / 33 / 40 / 72 / 48 / 53 / 0 | 0.37 |
| careful | 15 | 6.9, 7 | 0.44 | $8.6M | 20 / 0 / 22 / 29 / 1 / 42 / 24 | 0.29 |
| neglect | 13.5 | 19.0, 14 | 0.70 | $20.9M | 10 / 11 / 46 / 72 / 241 / 0 / 0 | 0.37 |
| first-timer | 16 | 14.3, 13 | 0.60 | $20.2M | 26 / 6 / 44 / 146 / 65 / 0 / 0 | 0.39 |
| no safari | 19 | 9.3, 9 | 0.49 | $10.3M | 0 / 0 / 20 / 167 / 0 / 0 / 0 | 0.38 |

The rating columns are summed over the 20 seeds. With no event, a frequency needs a reading [arith]:
- (a) One breakout per billed zone-month: 1.0, 1.0, 0.46, 1.4, 0.9, 0.49 a month.
- (b) The bill over the zoo's mean bill a siren ($16.9M / 6.6 sirens = $2.6M): one every 2.1, 2.4, 4.5, 1.7, 2.1, 4.8 months. That is every 1.7 to 4.8 minutes of the 60 s clock, or every 4.1 to 13.9 minutes at 07's 2.4 to 2.9 minutes a month.

## 4. The cut

**As built, the zoo.**
- **Trigger.** The 'end' beat comes three ways: a build click whose park has the attack ahead (`nightAhead`), which is the Ice Age's part N placed or anything lifted on the IPO's last day (`pickUp`); or the IPO's verdict put away after the bell [code: fbFlow.ts flowAct, flowRead; src/core/frontback/iceAge.ts attackOn, pickUpCuts].
- N is 3 plus a count for security (`waitOf`; 04: "N = 3 plus up to 4 for security") [code: iceAge.ts; doc: 04 s8]. Cuts by part, pick-up and bell: follower 15 / 1 / 4, optimiser 17 / 0 / 3, careful 12 / 7 / 1. N ran 3 to 5, 3 to 5 and 3 to 7 [M2].
- **What the player is doing.** Placing a part, lifting a piece, or clicking a verdict's button. Stranger R: "It came on "To work" while I was thinking about mammoths." Stranger U: "In my game the night came on "To work" after the underwriters' second MET card on day 15." [report: first-half-r, first-half-u]
- **The screen's last 5 seconds.** The builder as the player left it. "Nothing counts down" [doc: 04 s8]. The dial reads no higher before the cut than before another round's end [code: threat.test.ts].
- On the click, `toNight` asks for pointer lock, disposes the builder at once, makes the night (`nightOf`) and mounts it. `performance` marks `cut`, `cut:builder-gone`, `cut:level`, `cut:mounted` [code: src/game/main.ts toNight].

**The night's first room** [code: src/core/breach/opening.ts; src/core/data/opening.ts]:
- The player stands in the dome (radius 8 m) facing the console. Its monitor reads "BREACH" (night row `breach-monitor`, asset `bunker.console`) [code: src/core/data/words.ts].
- The claw comes at 1 s and sweeps 1.2 s. The grab is at 1.6 s and the raptor drops at 4.6 s (`clawSeconds`, `clawSweepSeconds` × `grabShare` 0.5, `raptorAfterGrabSeconds` 3) [arith].
- The tunnel is 24 m by 2.4 m; its door shuts on a 1.5 s hold. Outside: the view turns over 4 s, a bite of 3.1 s, a look 0.9 s later lasting 1.6 s, then the rifle and the map (R151).
- Stranger N's first frame: "a dark grey first-person room with red lamps, a control desk with three monitors, a dino mascot on the wall, staff portraits along the top with one crossed out" [report: first-half-n/README.md].

**As built, the island.** The cut comes at the Ice Age's part N or at the last letter's bell [code: islandScreen.ts]. By part and bell: follower 19 / 1; optimiser, careful, first-timer and no safari 20 / 0; neglect 14 / 6 [M2]. `src/game/app/islandDay.ts` hands over to a stand-in night, `islandCutNight`: the test door's 2 by 2 block, with the plane's door as the way out [code: src/game/app/islandNightOf.ts].

**As 07 has it.** The fifth piece of the Ice Age ground is the hidden trigger, and N rises with the ratings [doc: 07 s10; code: month.ts iceMore]. The night is the plane and its sockets [doc: 07 s11].

**What 08 section 8 changes** [doc: 08 s3, s8]:
- 8.1: the big break starts as every small breakout does, "an alert, the chair, the response screen", then breaks everywhere. 07's trigger is the earliest moment; with no aviary it waits for the next storm [mine].
- 8.2: the two buttons, "Warning: this will close the main gates until disabled" and "(This will make your own escape signficiantly easier at the expense of your guests)". The detectors shut the barrier themselves when the command center's wall is reached [mine]. 20 s from the first blow on the wall to the break [mine]. His: "Once they break through you're forced out of the screen and into first person mode for the rest of the game so if you're going to take the coward's path you have to do it quickly."
- 8.3: the all-clear's short night [mine]. 8.4: the endings.
- Section 3: a checkpoint built at the tunnel's exit, a pistol of 7 rounds [mine] and the map, in a first-person scene.

## 5. Everything that guards the surprise

| Check | What it forbids | A second screen with a chair's move, as written |
|---|---|---|
| R31, R32 [doc: 03-rulings] | R31: "As a person you don't really exist in the game world until breakout." R32: "the point of the perspective switch from isometric 2D to 3D is that it comes as a complete surprise"; no tooltip, key hint, loading line, tip, page title, asset viewer link, save label or help text may hint | The chair's move hints at a person. 08 7.1 changes the rule for that one thing and keeps R31 for everything else |
| `SPOILERS` [code: src/core/view/spoilers.ts] | 'first person', 'first-person', 'wasd', 'w a s d', 'mouse look', 'mouse to look', 'look around', 'click the view', 'hold the mouse', 'rifle', 'flare', 'shoot', 'reload', 'sprint', 'crouch', 'your hands', 'your character', 'walk into', 'walk back', 'with you', 'spots for you', 'standing on the deck', 'on the deck for', 'ride out', 'best spot', 'to attend', 'relay', 'hold e', 'hold m', 'hold use', 'thumb' | Any order or line with these fails, his "You can shoot them" among them |
| `tools/first-half-check.ts` `read()` | Every visible text line before the cut against `SPOILERS`, roster names (`NAMED`), `/test door\|attack/i`, and `/\bscenes?\b/i` while `__fb` is up (R144); the page title and description; `--island` too | "attack" anywhere fails; a staff name fails ("Send Reyes" would). "cutscene" passes the `\b` test. Canvas and pictures are not read |
| `src/core/view/spoilers.test.ts` | Plays the old core's personas to the breach: `screenOf === 'firstPerson'` before it, any spoiler, roster names outside StaffView; also every advisor line table and `index.html` | Advisor lines are read; the new builder's screens are not |
| `tools/words.test.ts` 'night-in-day' | A night row's mark in a day frame the eye reads. Rows a response screen could draw: `helicopter` (vehicle.helicopter), `scenery` (prop.jeep), `detail` (faces, face.dark, face.waiting), `station` (station.security, station.ammo), `breach-monitor` (bunker.console), `edge-glow`, `hurt` (hurt.rim), `keycaps`, `hold-bar`, `map-you`, `relay`, `teal-dome` (opening.dome) [code: words.ts] | Blind to a new screen until `shown.ts` reads it, then trips on any of these. New words fail until judged (`WORDS_JUDGED`); `KNOWN_UNEXPLAINED` may only shrink |
| `src/core/frontback/threat.test.ts` | 'nothing that decides the cut, the bell or a day reads it': no frontback file imports `./threat.ts`. "never warns of the attack": the days before the cut read no higher than before another round's end | 08 7.2's "The security rating of a zone (07 section 10) and the threat dial are what make breakouts rare or common" trips the first, placed in `src/core/frontback` |
| `src/core/island/rules.test.ts` | 'bills breakouts by the rating' | An event in place of the bill trips it |
| `src/game/app/plainAddress.test.ts` | The plain page reaches none of the move, and the zoo, move and island only by dynamic import behind the off switch | A screen statically imported from `main.ts` that pulls those modules |
| `src/assets/looks/brochure/island-night.test.ts` | 'leaves the eager catalogue alone and builds finite night pieces' | Night pieces put in the eager catalogue for a day screen |
| `src/game/app/hooks.ts` `playerOf` | The first-person camera exists only in the breach (R31) | A move drawn through the night's camera |
| `src/core/data/advisor.ts` | One line at a time, "at most about fifteen words", "Nothing here may hint that the game has another half (R32)" | The assistant's lines on a second screen |
| words.md item 7 | The purple glow: "Any line about who sits there risks the surprise." | Any line naming who sits at either screen |

**The owner's rule for the move, exact** [doc: owner-notes.md, 2026-12-19]: "Ohh you get a spicy decision! When the big breech first happens, you switch from primary mode to RTS mode (this is shown through a cutscene of your view fuzzing and zomming out, indicating that your main interface was a monitor, then your viewpoint moves to the side (you're moving your chair to another terminal) and then zooms into the RTS control screen. This cutscene plays when a small breach happens and when it ends (in reverse, you move your chair right back to the main control terminal) and acts as slight foreshadowning that you are, in fact, a person."

08 7.1 [mine]: "no hands, no body, no voice addressed to "you", no first-person view of any place. What is seen between the screens is a dark room out of focus and the glow of two monitors", about two seconds each way. The brief's fixed point 11 holds the same.

**What a response screen could show that gives the night away.** Each is a night piece, a night word or a test above:
- The control room as a room: the dome, the console and its monitor (`opening.dome`, `bunker.console`), the tunnel (`opening.tunnel`, `tunnel.keeper`).
- The staff by name or face (`detail` faces; roster names in `first-half-check`), and men hurt (`hurt.rim`).
- The escape helicopter on its pad (`vehicle.helicopter`, `building.strongpoint`) and the wrecked jeep (`prop.jeep` clip `wreck`).
- Weapons and actions by name: rifle, flare, shoot, reload (`SPOILERS`). The first-person pieces `fp.hands`, `fp.rifle`, `fp.map`, `fp.flare`, `fp.heavy`.
- Keys and holds (`keycaps`, `hold-bar`; 'hold e', 'hold use'). The map's own mark (`map-you`). The relay and its beacon (`relay`, `relay-beacon`).
- The night's work: repairs and sockets (`socket-animal`), the strongpoint, the plane's sockets [doc: 07 s11].
- The word "attack". Any word about who sits there, or about "you" in a place.

## 6. The screens as built

- **Palette** [code: src/assets/looks/brochure/ui/print.ts]: navy #123849, sea #136372, teal #2ec4c7, glass #107e96, cream #fff5d5, mint #94ebe3, gold #ffb928, lemon #ffe467, red #ed4034, brick #ae3537, orange #f27526.
- Stamps: met #148363, missed #ed4034, bridge #c86a00; warning text #b3261e [code: fbScreen.ts]. Island drops #b3261e, gains #007b4f [code: islandScreen.ts].
- **Type.** Georgia serif 700 for letters and party names; Arial for numbers and labels [code: fbScreen.ts]. The island's letter is 600 17px Georgia; its panels are cream with a 2px navy border, radius 8 [code: islandScreen.ts].
- **View.** Fixed isometric (R38): yaw 45, pitch 30, 2:1 dimetric orthographic. Zoom steps as half-heights 12, 18, 27, 40, 60, 90, 135, 200, 273 m, starting at step 7 [code: src/core/data/planLook.ts iso, zoomSteps, zoomStart].
- **Refusal.** The zoo's tickets in caps (NOT YET, TAKEN, NEED $X.XM, TOO CLOSE) with the refused sound [code: fbWords.ts REFUSAL_TICKET; fbGame.ts]. The island's ticket: red #ed4034, border #7a1410, white 900 15px Arial caps, turned −4°, for 1.6 s (`ticketSeconds`) [code: islandScreen.ts; islandLook.ts].
- **Warning.** The siren card's red border and glow (section 1.1); red #b3261e text; spending shown as "−$X.XM" (`SPENT`) [code: fbWords.ts]. The rating chip turns white outside 3 to 7 [report: island-aa].
- **The assistant.** Astra: a 52px portrait with four faces, a cream #fff5d5 bubble with a 2px navy border, radius 14, 600 15px system-ui; reactions in lemon #ffe467 [code: src/game/builder/advisor.ts ADVISOR_CSS]. "at most about fifteen words" a line [code: src/core/data/advisor.ts].
- Word counts: `SIREN_FIRST` 6 or 11; `THREAT_FIRST` 12; the rating line 17 [counted]. Shown 4 s in the zoo (`reactSeconds`); on the island 0.3 s a word, at least 3 s [code: fbLook.ts; islandLook.ts]. His 67-word tower line is the ceiling [doc: 07 s15]. Strangers read 5.6 to 6.8 words a minute [doc: 07].

**Assets already made** [code: src/contract/asset-names.ts; src/assets/looks/brochure/assets/]. The rows still say "on the console".
- `marker.incident` ('A live small breach on the console map'), `marker.team` ('A response team on the console map'), `fx.stun` ('Stun-round burst on the console map').
- `prop.jeep` (clips idle, wreck), `vehicle.helicopter`, `vehicle.car` and `vehicle.shuttle` (no clips).
- `person.detail` (day dispatch variants 6 to 11; clips aim, fire, tackle, wait, wave, panic), `person.keeper`, `person.guest`.
- `station.security`, `station.ammo`, `building.strongpoint`, `building.bunker`, `bunker.console` (idle, dead), `prop.radio`, `gate.keeper`.
- `prop.rifle`, `prop.flare`, `prop.carcass`; `day-loose.ts` for the loose animal by day.

**The island's marks** [code: src/assets/looks/brochure/island/]: `sign.ts` (heads, the keep, the rating chip with its band), `icons.ts` (setting icons and pins, build icons), `edge.ts` (the zone's edge), and pieces for sea, ground, town, airstrip, runway, plane, control, crate, resort, pen, locked, track, jeep, shed, roam, lodge, fuel, station, armoury, fence, moat, guestShelter, guestEscape, stable, field, restaurant, animal, walker.

**Plainly missing.** Any flying species and its art; an aviary; weather by day; a helicopter in flight by day; a ground-troop figure apart from `person.detail`; the response screen itself; the chair, the room and the two monitors; detectors, sensors and a barrier; mounts.

## 7. The cold players on the day's incidents

- "**Q8** (10:51:15, first alarm, 058). Deal with Bramble, who I guessed had broken out. The bell, the red edge, "Stun" and "Lethal" with prices; nothing said "escaped". Stun would put Bramble back. It did, as far as I could see. I still do not know what happened or why." [report: first-half-g/README.md]
- "**Yes** in form (058), but with no word on what happened, it felt like the "fake mechanic" he says he doesn't feel great about." [report: first-half-g/README.md]
- "**039. The first breakout** came from a fed, two-star pen with no warning: "Bramble / Stun −$3.0M / Lethal −$3.1M" when I held $1.9M. The stun was never shown coming off the money. In four breakouts I never learned the cause." [report: first-half-i/README.md]
- "**Yes**, four times; a card, not a little RTS" and "Hunger and breakouts, no: I took breakouts as random" [report: first-half-i/README.md]
- "Day 2: Bramble broke out of its back gate at ★★ fed, with no warning and no cause given afterward." [report: first-half-n/README.md]
- "For a player with only the screen I think it would be a complete surprise: the letters hint at danger, but not at a change of kind." [report: first-half-n/README.md]
- "the first escape, with the siren, the zoom and Stun / Lethal (f045)" and "The siren and gasp made me look for the escape every time." [report: first-half-r/README.md]
- "In the game, the things that pointed darker were the escapes, the helipad "no nearer than 500 m to the control room", s.11's "heavy weapons", and "Underwhelmed? That's apex predators for you."" [report: first-half-r/README.md]
- "It did lie and I did stop believing it: pinned near the maximum from day 2, two breakouts in fifteen days." and "The first-person switch was a complete surprise. That something bad would happen at night was not" [report: first-half-u/README.md]
- "the first escape: siren and gasp, the camera dives in, "Stun -$1.9M / Lethal -$2.4M"", "The meter made me fear hunters; it did not feel like a lie." and "**The fed, three-star raptor is the one that broke out on day 5, not the hungry dilo.**" [report: whole-y/README.md]
- Old console: "The six days were 13 minutes of watching a bar with three sirens. Each siren took one click, "Send Reyes", and the day's line said the animal was back in 6 seconds." and "**Both escapes' "loose" tags stood in the same spot**" [report: fourth-half/README.md]
- Island: "So the still needle is intended. It's still the first thing on the screen that nothing explains." [report: island-aa/README.md]
- "| THREAT gauge, needle from − to + | danger from the dinosaurs | Never explained. The needle drifted slightly left over 20 minutes. |" [report: island-v/README.md]
- "The band does not say whether low means dangerous or dull" [report: island-screen-3/README.md]; "It told me the band. It did not tell me how to move a rating." [report: move-z/README.md]
- Waiting: I, "Waiting about 13 minutes (9%), watching the days run."; island-v, "Total waiting: **469 s = 37%** of play."; island-x, "**Waiting (W): 418 s, 24.8 %.**"; move-z, "Lost: 0 s. Waiting: 0 s. Something always asked me to choose." [report: each one's README.md]

**words.md's failing list, in ten lines** [doc: docs/design/words.md]. 19 first-half rows fail (6 words, 13 pictures). Of 32 night rows, 20 are in `KNOWN_UNEXPLAINED`.
1. The marks: Jurassic and Cretaceous unexplained; grazer and large half.
2. The hand's red line and cross: never labelled; stranger I lost about 15 min.
3. The siren's card: "A bell, a name, Stun, Lethal. G and I never learned what happened or why." Its mend line is now in the code.
4. Gold stars and empty sockets: the first star is never earned later.
5. The purple glow: "Any line about who sits there risks the surprise." Mend: ask the owner.
6. Mend, broken, the hammer: on a cut at the bell the morning's line never comes.
7. The last card's row of seals: met or missed only on hover.
8. The bell and the float: words of the IPO with no line.
9. The brown lane drawn in Seed, and the gold line under a held yard before its line.
10. The lit ground and the gold square, never learned; the crossed eye and the gold wash are mended.

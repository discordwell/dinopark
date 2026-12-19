# The first half as built and as strangers played it

Research for the round-4 design round (brief: `/home/user/coordinator/jobs/experiences/brief.md`). Written 2026-12-19. It describes main at 5ff4f5a8 and proposes no design.

**Labels.** `[code: f]` means the number is read from file f on main. `[measured: c]` means command c printed it. `[stamps: f]` means the number is subtracted from clock times in file f. Quotations are copied exactly from the file named, misspellings included.

**Numbering.** The code counts rounds from 0 (`park.round` 0 to 5; first-half-check names them "r0" to "r5"). This file counts 1 to 6, as 06 and the brief do. 06's rounds 4 to 6 are the licence, the headline and the IPO.

**Branches.** This worktree (`design/experiences`) stands at d699c6fa. Main has since taken lane/core's round eight and lane/builder b511e1a3: mending (R136), days in the open park (R138), `park.herd` and the mammoths' landing. Those change nothing before the cut: the 60 scripted games of section 3 print the same clicks on both commits [measured: `cmp` of each `core-trace` output from d699c6fa and from `git archive main`, 0 of 60 differ]. lane/core (35e6d221) is 3 commits past main: it adds `FbPark.grounds` and makes the band add no animal. art/mammoth (56315611) is not merged. These are marked *lane only*.

## 1. The rounds in the order a player meets them

Rules every round shares [code: src/core/data/frontBack.ts unless named]:
- The site is 30 x 20 cells of 50 m (`FB_SITE`). Each round opens the land up to column `maxX`.
- A pen is 3, 4 or 5 cells a side by species. A building is 2 (`BUILDING_SIDE`).
- One number, guests a day: crowd x `STAR_SHARE[stars]` (0, .4, .7, 1) x `NOVELTY[nth of the species]` (1, .5, .25) x the fence's view (wire 1, electric 1, moat .9) x (1 + `SCENE_BONUS` .25 x scenes) [code: src/core/frontback/rules.ts line 200].
- Three stars: Seen (front on the guest path), Kept (back within lane reach of a keeper yard), Unspoilt (no works within `STARS.unspoiltCells` 2 cells of the front). `STAR_ROUND = {kept: 1, unspoilt: 2, scenes: 4}` [code: rules.ts line 14].
- Money: `DAY.ticketM` $0.012M a guest a day. A breakout's bill is $1M + $0.15M a step, at most $6M. A move costs `MOVE.priceM` $1M. A sale returns `MOVE.sellShare` 0.5 of the price.
- A miss by less than `NEAR_MISS.share` 0.1 runs one day late for $3M. A larger miss is the bridge: 2 days, a $10M loan, 2 more columns, the next grant x 0.8 (x 0.5 on a second miss).
- At a siren the player picks Stun or Lethal. Stun walks the team 1.5 x the steps (`DAY.stunStepShare`). Lethal pays 0.075 of the animal's price for the lab's replacement (`DAY.lethalReplaceShare`).

| # | Round | Letter [code: src/core/view/fbWords.ts LETTER, lines 248-255] | `ROUNDS.adds` | Grant $M | Guests | Days | maxX |
|---|---|---|---|---|---|---|---|
| 1 | Seed | The lab’s founders: "Bring guests to see our animals." | "Pens and the path: Seen" | 25 | 100 | 2 | 13 |
| 2 | Series A | The Animal Welfare Board: "Keep every animal fed." | "Keeper yards and lanes: Kept" | 35 | 440 | 2 | 16 |
| 3 | Series B | The investors: "Give guests an unspoilt view." | "Guests' sight: Unspoilt. The first hunters" | 35 | 1040 | 2 | 19 |
| 4 | The licence | The Ministry: "Operate under the Dinosaur Parks Act." | "The Dinosaur Parks Act" | 40 | 1100 | 3 | 21 |
| 5 | The headline | The Tourist Board: "A scene draws 25% more guests." | "Scenes. The tyrannosaur" | 45 | 1330 | 2 | 23 |
| 6 | IPO | The underwriters: "Fill the park for the float." | "The largest parcel" | 45 | 1500 | 3 | 29 |

Every number in the table: [code: frontBack.ts ROUNDS]. The IPO asked 1680 guests before R128.

Share of games that meet each round's first deadline, seeds 1-200, in percent [measured: `node tools/core-table.ts --seeds 1-200 --jobs 3`, docs/design/core-account.md "Final tables (head, round four's rules)"]:

| Player | Seed | Series A | Series B | Licence | Headline | IPO |
|---|---|---|---|---|---|---|
| follower | 99 | 95 | 65 | 71 | 75 | 79 |
| optimiser | 99 | 98 | 100 | 97 | 97 | 87 |
| careful | 99 | 98 | 83 | 74 | 55 | 46 |

The same run: stuck 3% / 6% / 7%; three-star pens at the cut 54 / 79 / 66 percent; the cut by the Nth part / pick-up / bell 72/12/17, 91/0/10, 70/15/15 (follower, optimiser, careful).

What arrives, and the one new thing:
1. **Seed.** The visitor center and the lab stand free on the south edge [code: src/core/frontback/park.ts newFbPark]. The palette holds gallimimus (side 3, $6M, crowd 120), stegosaurus (4, $8M, 150) and triceratops (4, $10M, 170) [code: FB_SPECIES]. New: a pen and the path. The first build shows the owner's "clone" line [code: src/core/view/fbView.ts ownerMoment].
2. **Series A.** New: the keeper yard ($6M, upkeep $0.4M) and the Kept star. The game lays the lanes for pens already standing [code: src/core/frontback/actions.ts layLanesForStandingPens]. Diplodocus arrives (5, $16M, 280). The first day always sounds one siren (`DAY.firstSirenRound` 1) [code: src/core/frontback/day.ts sirensOf].
3. **Series B.** New: the Unspoilt star and the first hunters, dilophosaurus (3, $10M, 190) and velociraptor (3, $14M, 240). The owner's "expect" line shows when hunters first reach the palette [code: fbView.ts ownerMoment].
4. **The licence.** New: the Act. s.4 a control room ($4M); s.7 a security station ($8M, upkeep $0.4M) within 10 cells of all public areas [code: src/core/data/regulation.ts `radiusCells`]; s.14 a shelter ($6M). While any section is breached the park counts 0 guests [code: rules.ts readPark, `counted`]. s.7 is shown as the owner's sentence: "Regulations require a security station located within 500m of all public areas."
5. **The headline.** New: scenes, and the tyrannosaur (5, $30M, crowd 420, large). s.9: "A large predator is kept behind an electric fence or a moat." s.11: "Three heavy weapons per large predator, held in a certified armoury." (`ARMOURY` certify $8M, $1M a weapon, upkeep $0.4M). The letter carries `LETTER_NOTE.tourism`: "Three kinds of hunter or grazer, side by side." The first tyrannosaur shows the owner's "underwhelmed" line.
6. **IPO.** New: the largest parcel (maxX 23 to 29). Once the park has `ICE_AGE.pens` 6 pens, the Ice Age project opens [code: src/core/frontback/iceAge.ts projectOpens].

The owner's three lines, as the advisor says them [code: src/core/data/advisor.ts OWNER_LINES]:
- clone (the first build): "What, you thought we could clone dinosaurs with zero idea of what we’re doing? Oh, no no no. They say biology is like throwing darts blindfolded but we know at least something!"
- expect (Series B, the first hunters): "Personally I recommend giving people what they expect! Velociraptors to scare the kids, then a diplodocus that’ll eat from their hands. But you’re the boss!"
- underwhelmed (the first tyrannosaur): "“Underwhelmed? That’s apex predators for you.”"

**The Ice Age project** [code: frontBack.ts ICE_AGE; iceAge.ts]. Its letter: "The Ice Age. Mammoths land in ten days. Mark out their ground." [code: fbWords.ts line 158]. It asks for 7 parts of 3 x 3 cells at $0.5M each, staked as one zone (`oneZone` true). Each part shows as `prop.plot`. The animals wait N parts: `ICE_AGE.wait` 3 plus one for each kind of security that holds [code: iceAge.ts waitOf]. The four kinds are: every path cell within `shortWalkSteps` 20 steps of a station's door; `armouries` 2 certified stations; every hunter behind a moat; every pen kept [code: iceAge.ts securityOf]. A person on the screen gets no moat, so three kinds at most. The cut comes on the Nth part, on a pick-up on the last day, or at the bell [code: iceAge.ts pickUpCuts; src/core/view/fbFlow.ts `CUT_AFTER_ROUND = ICE_AGE.round`].

**The morning after** [code: src/core/frontback/morning.ts; frontBack.ts]. The bell rings `ICE_AGE.morningDays` 2 days on. The fallen are named at their buildings. At a day's end each keeper yard mends one broken pen it feeds; "mend now" costs `MEND.share` 0.18 of the pen's price (R136). Behind the last card the park keeps its days (R138). Mammoths land on the letter's day + 9 (`landDays` 10) as `park.herd`, one pen on the whole zone, `MAMMOTHS.crowd` 500, 7 animals, "no novelty, no fence, no scene". Report lane-core-8.json: the herd is "never in the palette or in park.pens".

## 2. What the player decides, round by round

A decision here means two or more choices that change the outcome. A place with one thing to do is left out.

| # | Decisions today | Not decisions today |
|---|---|---|
| 1 | Which grazer; where on the path; which way the pen faces | What to buy next: the advisor names one animal [code: frontBack.ts `ADVISOR`] |
| 2 | Where the yard goes and which backs it reaches; Stun or Lethal | The lanes: the game lays them |
| 3 | Turning and moving pens to keep works out of sight; hunter or not | The fence: the screen offers wire only (below) |
| 4 | Where the three buildings go inside the s.7 and s.14 distances | Whether to build them: the park counts 0 until all stand |
| 5 | Tyrannosaur or not; where pens stand for a scene | The tyrannosaur's fence: the screen picks electric |
| 6 | Where the 7 parts go; how many kinds of security to buy | What to build: the land is full, things go where they fit |

The screen never offers a moat or a fence choice. `fenceShown` returns wire, or electric for a large predator once s.9 is in force [code: fbView.ts line 131]. The core accepts all three fences [code: src/core/frontback/view.ts palette, lines 92-108]. Money decides little: each round's grant refills it.

In the strangers' words:
- G, rounds 1-2: "which dinosaur to buy (the game always named one; I followed it)". "the river turn for the diplodocus, 2★ +196, was a real trade" [docs/play/first-half-g/README.md].
- I, round 3: "the first round that felt like a puzzle" [docs/play/first-half-i/timeline.md]. Round 4: "New, but a checklist; the park counted 0 until all three stood." [docs/play/first-half-i/README.md].
- I, overall: "Round 3 is a real fitting puzzle. By rounds 5 and 6 the land is full and you put whatever fits wherever it fits: a pile again" [first-half-i/README.md].
- L, the morning: "It was a wait, not a decision." [docs/play/morning-l/README.md].
- lane/builder's hand play: "Placing the Ice Age stake is a hunt." [report lane-builder-16.json].

**What a scene is** [code: rules.ts scenesOf, lines 103-126]. Three or more species (`SCENE_SPECIES` 3) that share a tag, each pen seen, with fronts within `STARS.sceneCells` 3 cells of each other. The tags are cretaceous, jurassic, small, large, grazer and hunter. Each scene a pen stands in adds .25 to its guests. Scenes count from the headline on. The screen hangs a banner (`prop.sign.scene`) over each pen in a scene, shows gold lines such as "Hunters 2 of 3" while a pen is in hand, and the advisor names the scene an animal would make [code: src/game/builder/fbScene.ts sceneBanners; src/core/frontback/hand.ts; fbWords.ts lines 96-97]. The night reads no scene: `scenesIn` in cut.ts has no reader [code: src/core/frontback/cut.ts lines 254-269].

What stranger I made of scenes (build f4e069f9, before `LETTER_NOTE` and the growing banners):
- "**176 to 255. "A scene draws 25% more guests."** Nothing on the map, the previews, the signs or the advisor told me what a scene is. Clicking the strip and the advisor did nothing (197, 198). I missed the round." [first-half-i/README.md]
- "New on paper; I never found what it was, so in play it was round 1 again. Missed." [first-half-i/README.md]
- A worst moment: "round 5, clicking the strip and the advisor to learn what a scene is, and nothing answering (198)." [first-half-i/README.md]

06 says the strangers "lost a third of their time not knowing what a scene was". Stranger I lost 48 of 144 minutes in all, about 25 of them on scenes [first-half-i/README.md].

Scripted players and scenes: at the cut a pen stood in a scene in follower 6 of 20 parks (18 pens), optimiser 9 of 20 (30), careful 3 of 20 (9) [measured: section 3's command]. After the headline a scene stood in 21% of follower games and was named in 16% [measured: `node tools/core-table.ts --seeds 1-200 --jobs 3`, in docs/design/core-account.md].

## 3. What animals a park owns, round by round

No tool prints this table. It is measured from `tools/core-trace.ts`, one run per seed and player:
`for p in follower optimiser careful; do for s in $(seq 1 20); do node tools/core-trace.ts $s $p --night stop; done; done` (43 s at d699c6fa, 81 s on main, the same output). A scratch script outside the repo (`/tmp/builder-research/py/parse.py`) replays each trace's clicks (placed, sold, refenced) and counts the pens standing at each round's end. Values are medians over seeds 1-20, ranges in brackets. research:data should measure the same over 200 seeds and count animals as well as pens.

| Pens standing at the end of | Seed | Series A | Series B | Licence | Headline | IPO (cut) |
|---|---|---|---|---|---|---|
| follower: all | 2 | 4 | 8 (6-10) | 9 (7-11) | 10.5 (8-13) | 12 (8-15) |
| follower: grazer / dilophosaurus / raptor | 2/0/0 | 4/0/0 | 6 / 2 (1-2) / 1 (1-2) | 6 / 2 / 2 (1-2) | 6 / 2 (1-3) / 2 (1-4) | 6 / 2 (1-3) / 2.5 (1-4) |
| optimiser: all | 2 | 4 | 7 (6-8) | 7 (6-8) | 9 (7-13) | 10 (9-14) |
| optimiser: grazer / dilophosaurus / raptor | 2/0/0 | 4/0/0 | 4 / 1 (1-2) / 1 | 5 / 2 / 1 (1-2) | 5 / 2 (1-3) / 2 (1-4) | 5 / 2 (1-3) / 2 (1-4) |
| careful: all | 2 | 4 | 6 (6-8) | 8 (6-10) | 10.5 (8-15) | 11 (8-16) |
| careful: grazer / dilophosaurus / raptor | 2/0/0 | 4/0/0 | 4 / 1 (0-1) / 1 | 6 / 1 (1-2) / 1 | 6.5 / 2 (1-3) / 1 (1-3) | 6 / 2 (1-4) / 2 (1-4) |

Parks with a tyrannosaur at the end of the headline, and at the cut: follower 7 and 13 of 20, optimiser 10 and 16, careful 4 and 6 [measured: same].

At the cut [measured: same]:
- Hunter animals (`CutPen.count`), median: follower 22.5 (9-33), optimiser 18 (12-30), careful 18 (9-33).
- Raptor pens by fence: follower wire 50; optimiser wire 42; careful moat 40, wire 4. Dilophosaurus pens: follower wire 40; optimiser wire 39; careful moat 37, wire 8. Tyrannosaurs: follower electric 13; optimiser electric 16; careful moat 6.
- The cut came by part / pick-up / bell: follower 17/0/3, optimiser 18/0/2, careful 14/4/2.

**Where raptors enter.** The velociraptor is on sale from Series B (`FB_SPECIES.velociraptor.round` 2) [code: frontBack.ts]. All 60 games had a velociraptor pen at the end of Series B [measured: same].

**One pen, three counts.** By day a loose raptor or dilophosaurus pen is drawn as 3 animals [code: src/game/builder/day-loose.ts]. At the cut a velociraptor pen counts 6 (2 packs of `FODDER.packSize` 3) and a dilophosaurus pen 3 [code: cut.ts; src/core/data/species.ts]. 05's band places a park's own raptors 2 to a pack, pulled 0.3 of the way toward one raptor per 40 m of the walk [code: src/core/frontback/band.ts; frontBack.ts `BAND_05`]. On main the band also adds guards and walk raptors; *lane only* (lane/core 7058bc1c), it adds none. The night does not call `bandOf` on either branch [measured: `git show <ref>:src/core/frontback/night.ts | grep bandOf`, no lines]. The band counts 4 own raptors for a loose raptor pen and 2 for a loose dilophosaurus pen. Own raptors, means over 60 seeds: careful 0.7, follower 9.0, optimiser 7.4 [measured: `node tools/core-band.ts cost`, then `sum`, in docs/design/05-night-core.md]. *Lane only*: `node tools/core-owned.ts` prints raptors owned, awake and asleep for the night's test parks; it does not cover rounds.

**Who is out at night** [code: species.ts FENCES]. Wire holds strength 1, electric 2, moat 3. A hungry animal is strength + 1. A velociraptor is strength 2 and gets out on a tie, so a person's raptors, always on wire, are always out. Only the core offers the careful player's moats.

## 4. The strangers on the first half, in their words

| Stranger | Build | What they played | Play time | Minutes per round |
|---|---|---|---|---|
| G | 428475f9 | Seed and Series A, then that build's cut | 28 min | 1: 5.7, 2: 20 [stamps: first-half-g/README.md] |
| I | f4e069f9 | All six rounds and the cut | 144 min | 1: 4.5, 2: 16, 3: 52, 4: 18, 5: 32, 6: 20 [stamps: first-half-i/timeline.md] |
| L | the morning, from the test door | The morning after only | about 62 min | none |

Stranger I, round by round [first-half-i/README.md]:
1. "The lab's founders, 100 by day 2: place the two pens the advisor names. New (placing). Met on day 1."
2. "The Animal Welfare Board, 440 by day 3: feed them with a keeper yard. New. Met on day 2; the first breakout."
3. "The investors, 1040 by day 4: an unspoilt view. New, and the best round: turning and moving pens. Met a day late, $3M."
4. "The Ministry, 1100 by day 8: control room, stations, shelter. New, but a checklist; the park counted 0 until all three stood. Met on day 6."
5. "The Tourist Board, 1330 by day 8, then 10: "a scene". New on paper; I never found what it was, so in play it was round 1 again. Missed."
6. "The underwriters, 1500 by day 13: fill the park. Round 1 again with a T. rex, plus an armoury I found by clicking a station on a hunch and mammoth ground that did nothing I saw. 1395, a day late, when the cut came."

The plays in docs/play/fourth-half, fifth-half and first-timer used the old value-based builder. fourth-half and fifth-half are quoted once each below. Stranger I's frame rate was 1.2 to 9.4 fps. Before playing, stranger I read code and commit subjects that name the second half, and says so [first-half-i/README.md]. All times include the strangers' own time to think between frames.

**Where time went.**
- G: "L 2 min 45 s (10%): 2 min 15 s trying to pan with the keys (044), 30 s at the start of the tunnel being "CAUGHT" before I pressed anything (070). W about 2 min 30 s (9%)" [first-half-g/README.md].
- I: "lost about 48 of 144 minutes (33%): ~25 min in round 5 not knowing what a scene is, ~15 min in round 3 finding a spot that spoils no view, the rest in short spells. Waiting about 13 minutes (9%), watching the days run." [first-half-i/README.md]
- L: "L (lost) was about 23 minutes (37%): moving a pen by mistake 3, placing the stake 2, the first morning with nothing to decide but where to look 8, a keeper yard that would not fit 4, a new pen that only lost guests 6. W (waiting) was about 7 minutes (11%)" [morning-l/README.md].
- Old builder: "The six days were 13 minutes of watching a bar with three sirens." [docs/play/fourth-half/README.md]

**What they did not understand.**
- G: "The red flag with a slashed eye I misread as "unfed" for a round and later guessed meant "view spoilt"". "I never acted on a sign. I acted on the man's sentences and the +N on the ghost." [first-half-g/README.md]
- I: "an armoury I found by clicking a station on a hunch and mammoth ground that did nothing I saw." "Money stopped mattering after round 1 because it refilled between rounds unexplained" [first-half-i/README.md]
- L, before R138 gave the open park its days: "Barely a game. It is a diorama with a wallet: no day button, no income, no guest count and no goal." [morning-l/README.md]

**What they enjoyed.**
- G: "the first pen bursting into a lush habitat with a big triceratops (016); turning the diplodocus pen and seeing stars, guests and two prices change together (038-041); the finished park with the river path, umbrellas and banners (055)." [first-half-g/README.md]
- I: "turning Juniper in place, "Juniper's view is clear ★★★" (083); one turn of a pen changing −8 to +106 (095)" [first-half-i/README.md].
- L: "Placed a keeper yard (+29, $0.5M lane) north of the dome (145): "Copper is fed ★★"" and "Best moment so far: a decision with a visible, named result." [docs/play/morning-l/timeline.md]

**On failing.** G: "I never felt near failing: 128/100 and 504/440, money to spare." I: "I was never near failing: a missed round says "Missed; on to the next." and money always came back." [their READMEs]. Old builder: "I was never near failing." [docs/play/fifth-half/README.md]

**On text.** The owner: "There's way too much text." [brief.md]
- G: "about 190 read in the whole play. I could have done without the man's first line ("What, you thought we could clone dinosaurs...", 27 words, no instruction), the second "To work" card for each party (it repeats the strip), and "TAKEN"." [first-half-g/README.md]
- I: "about 800 read (my estimate from the quotes in the timeline). I could have done without the advisor's opening jokes and the "s.4 / s.7 / s.14" numbers; I missed words that were not there: what a scene is, and what "TOO CLOSE" is too close to." [first-half-i/README.md]
- L: "about 130." [morning-l/README.md]

## 5. What 06 section 3 would touch

Line ranges are on main. The frontback core is 4090 source lines and 1466 test lines; the builder screen (src/game/builder) is 3786 source lines [measured: `find <dir> -name '*.ts' | xargs cat | wc -l`, tests apart, on `git archive main`]. Any change to a table in frontBack.ts changes the rules stamp, and old saves then report "older rules" [code: src/core/frontback/stamp.ts; `FB_RULES_EDITION` 3].

1. **A zoo gets old; a rival's letter.** No pen records its age. `NOVELTY` (1, .5, .25) cuts by the nth pen of a species, never by time [code: rules.ts line 200]. Letters: `LETTER` has one entry per party in fbWords.ts (316 lines), lines 248-264 with `LETTER_NOTE`. `drawLetter` is fbScreen.ts lines 532-559. The letter art is src/assets/looks/brochure/ui/letters.ts (128 lines). The party is a closed type of six (`PartyId`, frontBack.ts line 164).
2. **A ground, dragged out.** On main the grounds are the Ice Age zone (7 staked parts; `stake` and `pickUp` in actions.ts, 388 lines; iceAge.ts, 141) and the herd that lands on it. The players' zone planning is players.ts lines 115-218. Herd, mending and the open park together changed park.ts +31, iceAge.ts +63, rules.ts +93 (`readHerd` at line 213), day.ts +55, players.ts +68 and view.ts +40 lines [measured: `git diff --stat d699c6fa main -- src/core/frontback`]. *Lane only*: lane/core adds src/core/frontback/grounds.ts (113 lines): `GroundUse` is 'safari', 'hunt' or 'herd'; `GROUND_NAMES` reads "the Raptor Safari", "the hunting ground", "the mammoths"; `LATE_PARK` puts 12 velociraptors on a safari and 10 on a hunt in the test parks. Its header: "No act lays one and no rule says what it earns by day: those are the design round's."
3. **Safari, ride, hunt, hatchery.** No act, price or rule for any of them exists on main. The hunters are dilophosaurus and velociraptor (round 3) and tyrannosaur (round 5) [code: FB_SPECIES `round`]. The palette shows one fixed price per tile and no buying card exists [code: view.ts lines 92-108; fbScreen.ts `drawPalette` lines 594-612]. Prices never change. The only breeding is the lab's lethal replacement at 0.075 of the price. Buildings are one table, `FB_BUILDING` (yard, station, control, shelter, visitorCenter, lab); `certify` turns a station into an armoury [code: actions.ts]. The owner's "expect" line follows the first hunters into the palette [code: fbView.ts ownerMoment], and first-half-check line 394 expects it in Series B.
4. **One number; a ground gets stars.** `readPark` returns one guest number, the herd's guests added in [code: rules.ts lines 205-209]. The optimiser's herd landed on day 15 or 16 with stars 2, 3, 3, 2, 1 on seeds 1-5 [report lane-core-8.json].
5. **Scenes deleted.** Scene code on main: rules.ts `scenesOf` 103-126, `sceneCount` 129-137, the bonus at 193-200; hand.ts `SceneProgress` 14-19 and 81-88; players.ts `sceneClick` 313-339; cut.ts `CutScene` 107-111 and `scenesIn` 254-269; fbWords.ts `SCENE_NAME` 58, the advisor's line 96-97, the tourism letter and note 252-264; fbScene.ts `SCENE_TAG` and `sceneBanners` 129-150 and line 360; fbScreen.ts 414-416; the banner art src/assets/looks/brochure/scene.ts (122 lines). Constants: `SCENE_SPECIES`, `SCENE_BONUS`, `STARS.sceneCells`, `ADVISOR.namesScene`, `ADVISOR.sceneShort`, `STAR_ROUND.scenes`. Tests: frontback.test.ts lines 129 and 408, cut.test.ts line 81, fbScene.test.ts describes at 115 and 200. first-half-check finds the headline by `STAR_ROUND.scenes` (line 383). Counted from these ranges, about 170 source lines plus the tests.
6. **Fourth to first as flavour in the letters.** The letters are the six `LETTER` lines and `LETTER_NOTE` [code: fbWords.ts lines 248-264].
7. **The site grows.** The builder's site is `FB_SITE` 30 x 20, read only through `W` and `H` in park.ts [measured: `grep -rln FB_SITE src tools`, 2 files]. Parcels are `ROUNDS.maxX`, read through `maxXOf` and `inParcel` [measured: `grep -rln "maxXOf\|inParcel" src`, 8 files, tests apart]. The terrain comes from `SITE` in src/core/data/scale.ts, also 30 x 20 x 50 m, read by 26 non-test files, among them src/level/generate.ts and the night's first-person view [measured: `grep -rlnw SITE src`, tests apart]. The builder's site and the night's map share that one constant.

## 6. The day's art kit

The day's kit holds 106 assets [measured: `ls src/assets/looks/brochure/assets | wc -l`]. Descriptions quoted are from src/contract/asset-names.ts.

What a ground, safari, ride, hunt or hatchery could use today:
- Animals: `animal.gallimimus`, `animal.stegosaurus`, `animal.triceratops`, `animal.diplodocus` (clips include eat, stunned, warn; triceratops and diplodocus charge), `animal.dilophosaurus`, `animal.velociraptor` (pack clips), `animal.apex` (seize, stunned), `animal.compy` ("from the lab hatchery: never exhibited").
- Buildings: `building.lab` ("vet care in the builder, the compy hatchery"; stranger G read its sign as a hatchery), `building.yard`, `building.visitor-center`, `building.bunker`.
- Grounds: `ground.exhibit` (scaled by the side in cells), `ground.pen`, `ground.park`, `ground.moat`, `ground.ridge` ("a viewing point on it sees one cell farther"), `ground.drive`, `ground.path`, `ground.forest`, `ground.water`, `ground.verge`, `ground.forecourt`, `ground.service-road`, `ground.coast`; `plant.meadow` and four other plants.
- Vehicles: `vehicle.shuttle`, `vehicle.car`, `prop.jeep` (idle and wreck; "response team vehicle"), `vehicle.helicopter` (the night's ending).
- Viewing: `platform.viewing` ("a moment in the builder"), `platform.deck` ("the test-ride stage"), `tunnel.glass` ("an inside moment").
- Fences and gates: `fence.wire`, `fence.electric`, `fence.heavy`, `fence.light`, `fence.service`, `fence.broken`; `gate.pen`, `gate.keeper`, `gate.site`.
- Props: `prop.plot` ("The marked project ground ... with a mammoth prospect"), `prop.carcass`, `prop.crate`, `prop.flags`, `prop.balloons`, `prop.parasol`, `prop.ices`, `prop.bench`, `prop.welcome`, `prop.flowerbed`, `prop.lamp`, `prop.bin`; signs `prop.sign.exhibit`, `prop.sign.gate`, `prop.sign.scene`, `prop.sign.pip`, `prop.sign.regulation`.
- People: `person.guest`, `person.keeper`.

Night pieces in the same folder: `prop.rifle`, `station.ammo` ("refills the rifle"), the `fp.*` items (hands, rifle, flare, heavy, map), `fx.muzzle`, `fx.tracer`, `person.detail`, `marker.relay`, `relay.box`, the `opening.*` pieces and `building.strongpoint`.

Missing from the kit: an egg; an incubator or nest by day; a safari track or a guest vehicle on one; a stable, saddle or rider; a hunt lodge or hide; a buying card; an irregular ground floor; a mammoth. The last two exist on unmerged art/mammoth as `animal.mammoth` (adult and calf) and `ground.steppe` ("One piece per three-cell plot").

## 7. What guards the surprise by day

The rulings [docs/design/03-rulings-from-the-owner.md]: R31 "Until the break the player has no body", R32 "The switch is a complete surprise", R35 "Few words", R37 keeps the detail's names out of the first half, R38 the isometric builder. The brief: "the player never aims, never looks through anyone's eyes, and no day screen leaves the isometric view".

Checks that fail by accident:
- `SPOILERS` [code: src/core/view/spoilers.ts]. `spoilersIn` lowercases a line and matches each entry as a substring, so "shooting", "rifles", "relays" and "with your" all fail. The 31 entries: 'first person', 'first-person', 'wasd', 'w a s d', 'mouse look', 'mouse to look', 'look around', 'click the view', 'hold the mouse', 'rifle', 'flare', 'shoot', 'reload', 'sprint', 'crouch', 'your hands', 'your character', 'walk into', 'walk back', 'with you', 'spots for you', 'standing on the deck', 'on the deck for', 'ride out', 'best spot', 'to attend', 'relay', 'hold e', 'hold m', 'hold use', 'thumb'.
- The roster names Okafor, Reyes, Dana, Marsh, Abara and Lindqvist may not appear by day [code: src/core/data/risk.ts ROSTER].
- src/core/view/spoilers.test.ts plays the old game's personas to the breach and holds every view line against the list and the roster. It also holds every advisor table, the screens' reactions and index.html.
- tools/first-half-check.ts (`pnpm -s check:first-half`, a browser run of the builder) holds every visible line before the cut against `spoilersIn`, the roster and `/test door|attack/i` (line 75). The word "attack" in any day text fails it. Its header comment says Series A's verdict cuts to the night; the cut now comes in the IPO.
- Named checks in first-half-check, by line: 204 the page's title and description; 209 the founders' letter; 214 the palette shows animals only; 216 and 225 the clone line; 253-262 pan keys, B and Shift+B do nothing, no test door line; 282 the Ice Age sentence; 299 "underwhelmed"; 307-314 renaming; 341-365 verdict cards, near miss, bridge; 370 "r3: the Ministry's letter carries s.7 as the owner's sentence, word for word"; 373 the Act's buildings; 387 "r4: the palette offers the tyrannosaur behind the electric fence"; 394 "r2: the advisor says the owner's line on the first hunters"; 419 the red line; 427 lanes laid; 433 the tyrannosaur placed; 435 the staked part is the cut; 442 the door's code is never fetched; 456-541 the cut, the night, the morning, the last card and the open park's day.
- src/gfx/rigs/iso.test.ts (R38): one fixed 2:1 dimetric angle at every zoom, orthographic, no tilt.

Where a designer can trip. Words for guests shooting raptors must avoid 'shoot', 'rifle' and 'attack'. Words for a ride must avoid 'ride out'. `prop.rifle` and `station.ammo` are night pieces. Checks 387 and 394 are keyed to round numbers: 387 to `STAR_ROUND.scenes`, 394 to Series B and the first hunters.

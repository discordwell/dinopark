# The night on the whole island: what the owner's corrections change, measured where it can be

Round 5's research, 2026-12-19, after "Corrections to 06, and the animals' minds" (`docs/owner-notes.md` lines
224-270). [need.md](need.md) was written before it. This file says what changes, with numbers, and proposes no design.
The shared estimate is [island.mjs](island.mjs), schema and table in [README.md](README.md). Labels: **[measured]** a
table the game played or a command run here; **[code]** read at design/island 8500b0e2; **[guess]** mine.

## 1. What the corrections change against need.md

| need.md said | His words now | What it changes |
|---|---|---|
| The night's piece is the control room's zone and its neighbours to the airstrip (need.md 6) | "Night plays out all over the island." | The ground is the whole island. Where the repairs stand sets its size |
| One way out: K of M jobs, then the shelter's door (05 rules 6, 7) | "It will, of course, be overrun so you will have to do some repairs (this is the mechanic that forces you to go to your secondary zones and complete objectives there)." | The jobs become repairs in other zones. Between two jobs lies a leg across the island, where a park's was about 240 m |
| A walk of 1,500 to 2,100 m, jobs chosen farthest apart (need.md line 37; 05 rule 12) | "You are allowed to run for the town; generally you will want to head to the airstrip." | Two ways out. The town needs no repair; its cost is distance and wild packs (section 2, `townOf`) |
| Packs in reach of the walk predict men lost (r2 0.45, need.md line 28) | "they’re not eager to get into a fight and would prefer easy prey", "They’ll retreat quickly." | The men line was measured under one hit, one raptor. A pack that leaves when hit changes rounds and men a pack (section 4) |
| Rounds 1.6 a raptor; the skilled player keeps 11 or 12 | "Wounding them and not killing is a strat, and not just because you’re short on ammo." | A hit that turns a pair costs half the rounds of killing it. Kills fall, and 05's kills target with them |
| The four settings change nothing at night (need.md 6) | "a 0-10 Security Rating for each zone", "most comfortable between 3 and 7 (this is accurate and has gameplay consequences)" | A number per zone the night could read. Today the night reads fences, stations and armouries only (section 5) |
| Nothing on guests | "You can build guest Escapes and shelters. If you have high security you can let your guests survive mostly." | The night holds no guest today (section 5) |
| Raptors only; plant-eaters place nothing | "wild dinosaurs are where your interchangeable enemies are drawn from Exhibit dinosaurs are individual", "just because they are herbivores does not mean that they are not in on it" | Two kinds of enemy, and plant-eaters that act. Neither has a rule at night |
| Nothing on attention | "We care about what you spent time on. Because if you spent forever painting a dinosaur, then that painted dinosaur should show up a lot." | Repairs and leading animals would follow a count the day does not keep yet (section 3) |
| Rule 4: a hunter's sight breaks the truce | "any humans who are doing pack tactics are dangerous" | 06 7a item 7 reads the truce as people together. No other person stands on the night's ground today (section 6) |
| The generator takes one 30 by 20 site (need.md 6) | (06 section 7 item 6) | An island is several sites (section 2) |

## 2. Distance

**Speeds [code].** Walk 3 m/s on firm ground; meadow 0.7 of that (2.1), forest 0.5 (1.5); crouch 1.5 (`PLAYER`,
`GROUND`, src/core/data/breach.ts). Sprint 6 m/s for 6 s, which comes back at 1 s a second only while not sprinting
(`stride`, player.ts): a long run is 6 s at 6 and 6 s at 3, 4.5 m/s, heard 36 m off for 20 s (`TRUCE.noise`) and seen
at 36 m (`HUNTER_SIGHT.litMetres`). A job's pull 3 s, earshot 48 m (`JOB`). Rounds: 6 at the door, 12 in the rifle and
on a rack at most, 1.6 a raptor (`BAND_05`). The night draws a cell 24 m (`CELL_WORLD_METRES`), the day's paper 50 m: a
zone of 14 by 20 cells is 700 by 1,000 m on paper and 336 by 480 m at night.

**The night as the game plays it [measured].** The scripted players take 9.8 to 18.4 minutes for K of M jobs (3 of 5
to 5 of 7) on band walks of 1,464 to 1,992 m (12 rows, late-parks.md and after-band.md; core-facts.jsonl). Taking their
own walk as the band's times (K + 1) / (M + 1), the all-in pace is 1.10 to 2.39 m/s, median 1.40 skilled and 1.33
first-timer, under half the walk: racks, fights, pulls and meadow are in it. A park's leg between jobs is 222 to 256 m
(mean 240). P: "Walking speed is slow against the map: 12 s of walking moves me about 1/30 of the island."
(lane-proofp .audit/proofp-notes.md line 83).

**Minutes against repairs and the metres between them** (`node island.mjs grid`, first-timer): each repair 240 m at the
all-in pace (3.0 minutes); each leg straight metres x 1.15 at the code's pace, half path, half meadow, no wild packs.
The vehicle's 10 m/s and 10 s to board are guesses.

| K repairs | walk: 300 / 500 / 1,000 m legs | sprint: 300 / 500 / 1,000 | vehicle: 500 / 1,000 / 2,000 | leg for 15 to 25 min: walk; sprint; vehicle |
|---|---|---|---|---|
| 3 | 18.3 / 24.5 / 40.0 | 15.2 / 19.4 / 29.7 | 13.5 / 17.3 / 25.0 | 193-515 m; 290-773 m; 694-1,999 m |
| 4 | 23.7 / 31.4 / 50.8 | 19.8 / 24.9 / 37.9 | 17.6 / 22.4 / 32.0 | 77-335 m; 115-502 m; 225-1,268 m |
| 5 | 29.0 / 38.3 / 61.6 | 24.3 / 30.5 / 46.0 | 21.8 / 27.5 / 39.0 | 0-214 m; 0-322 m; 0-781 m |
| 6 | 34.3 / 45.2 / 72.3 | 28.9 / 36.1 / 54.2 | 25.9 / 32.6 / 46.0 | 0-129 m; 0-193 m; 0-433 m |

**The largest island that keeps a night in 15 to 25 minutes.** K repairs make K + 1 legs: from waking to the first,
between repairs, and to the airstrip. At K = 4 on foot each leg is at most about 335 m straight, one zone's width, and
the route at most about 1.7 km. Sprinting allows 502 m legs and 2.5 km; a vehicle at 10 m/s, 1,268 m legs and 6.3 km.
At K = 3 on foot, legs of 515 m and 2.1 km. 06's guessed island of 8 by 6 zones is 2,688 by 2,880 m at night; walking
one side once, half on path, takes 21 to 22 minutes with no repair and no fight. The spread (fastest and slowest
measured pace, straight or 4-connected ways) is -19 to -33 and +14 to +18 percent. All of it is the scripted players'.

**The three invented islands** (`node island.mjs`, skilled and first-timer minutes): six zones close together 20.4 and
20.9; twelve zones, airstrip at one end, 29.6 and 32.5; the same with tour vehicles 16.3 and 17.3. On the twelve on
foot, the town run (2 km straight over meadow, 19 minutes) is shorter than the airstrip's tour.

**What the level generator can make today [code].** One site of 30 by 20 cells, 720 by 480 m. `SITE` (scale.ts lines
6-12) is a constant read by `cellAt` (src/core/ids.ts line 36, null at x 30 or more), by `CELLS` (src/level/generate.ts
line 148) and by band.ts. That is two zones side by side. The nav grid is 1 m (`LEVEL.navCellSize`, level.ts line 12):
345,600 cells. generate.ts finds its ways by scanning every cell for the nearest (line 261), so its cost grows with the
square of the cells; band.ts searches from every job and station. Six zones (42 by 40 cells) are 2.8 times today's
cells, twelve zones 5.6 times, 06's 8 by 6 22.4 times (7.7 million nav cells). The night level builds in 0.55 to 0.96 s
today (need.md 6). Nobody has generated a larger site. A night across several zones needs three things: the site's size
out of the constants, a search that does not scan every cell, and one large level or zones joined at their edges.

## 3. Attention

**What the day records today [code].** Per pen (`FbPen`, src/core/frontback/park.ts lines 26-37): species, place,
turn, fence, name, and `named` once the player gives the name. The run (`FbRun.steps`, src/core/view/fbFlow.ts lines
18-34) is every accepted click in order (pen, building, move, sell, fence, certify, rename, stake, mend), each day's
siren answers as [pen, team, rounds], and the night's report; a save is that list. From it, per pen: when it was
placed; how often it was moved, refenced, renamed and mended; whether it was sold; its breakouts and how each was
answered (`FbPark.breakouts`, park.ts line 190). No zone exists; the round parcels (`ROUNDS[].maxX`) stand in.

**Not recorded:** a refused click (fbFlow.ts lines 116-118); a card opened (`inspecting`, src/game/app/fbGame.ts line
86, forgotten on close); hovering; the view (`viewedGround`, src/game/builder/viewed.ts, rewritten every frame); time
(steps carry no clock); paint (none exists); towers (none, `BuildingKind`, frontBack.ts line 101). To count "spent
forever painting", the day would add per animal and per zone: seconds in view, cards opened and seconds open, hovers, a
time on each step, and paint and towers once they exist.

**The three scripted players [measured]**: `playGame` (src/core/frontback/play.ts) to the cut, seeds 1 to 20, with a
scratch tool (`/tmp/r5night/attention.ts`, not committed) counting accepted clicks by pen and the cut's breakouts.
Medians [range]. "Touches" are moves, refences and renames after placing, plus breakouts.

| | follower | optimiser | careful |
|---|---|---|---|
| pens at the cut | 12 [8-15] | 10 [9-14] | 11 [8-16] |
| moves / sells / refences / renames | 5 / 2 / 0 / 0 | 3 / 0 / 0 / 0 | 6.5 / 5 / 4 / 0 |
| pens touched after placing / with a breakout | 3.5 / 2 | 3 / 2 | 6.5 / 1.5 |
| pens never touched | 6 [3-12] | 6 [4-11] | 4 [2-7] |
| touches on the most-touched pen | 2 [1-4] | 2 [1-3] | 2 [1-4] |
| seeds, of 20, where one pen alone is most touched / where it is a hunter | 8 / 3 | 13 / 0 | 10 / 4 |
| parcels holding a touched pen / holding pens | 2.5 / 4 | 3 / 4 | 4 / 4.5 |

No scripted player renames. Their top count is 2, often shared, seldom a hunter's: no clear leader, and rarely a raptor.

**What a first-timer spends time on by day.** N: "about 29 minutes lost out of 79.5 minutes of play (36%). That was 2.5
min on the eye plate, 1.5 min on where a station could go at all, 14 min on the last uncovered stretch of path, 7 min
running days with the park shut and nothing I could act on, and 3.5 min following the night's arrow."
(docs/play/first-half-n/README.md line 12). I: "~25 min in round 5 not knowing what a scene is, ~15 min in round 3
finding a spot that spoils no view" and "Waiting about 13 minutes (9%), watching the days run." (first-half-i/README.md
line 12). L: "moving a pen by mistake 3, placing the stake 2, the first morning with nothing to decide but where to look
8, a keeper yard that would not fit 4, a new pen that only lost guests 6." (morning-l/README.md line 13). On single
pens, I: "turning Rook, Juniper and Tansy in place for the eyes" (first-half-i line 10); N: "paying $3.4M to move
Bramble for its view (f083)" (first-half-n line 11); G: "the river turn for the diplodocus, 2★ +196, was a real trade"
(first-half-g line 9). On names, G: "I did not try typing." (line 157); I: "I did not try renaming" (line 138); N opened
the name field and moved on (first-half-n/timeline.md line 18). Time on a pen went to its stars, view and place.

## 4. The fight

**From the measured nights** (late-parks.md and after-band.md, 12 rows of 20 nights; need.md 4, 6 rows of 10):

| | skilled | first-timer |
|---|---|---|
| shots per kill (12 rows) | 1.0 to 1.33, median 1.0 (11 rows; one fired none) | 1.75 to 2.4, median 1.9 |
| packs passed (12 rows) | 10 to 99%, median 54% | 9 to 60%, median 35% |
| hits landed, men and hurts, per pack fought (need.md 4) | none landed | 0 to 0.27, median 0.12; 0.44 of them cost a man |
| packs met a night (need.md 4) | | 4 to 15 |
| rounds at the end (late-parks.md line 18) | 11 or 12 left | dry on 1 to 8 nights of 20 |

People hit less. O: "Three kills I am sure of from 17 shots in the compact park." (breach-o/README.md line 7). P: "12
shots, 7 kills, every fight decided in two or three seconds" (lane-proofp docs/play/breach-p/README.md line 11). M: "I
fired 4 of about 24 rounds at ferns and shapes." (breach-m/README.md line 10).

**05's one hit, one raptor today [code].** `FODDER.roundsToDrop` is 1 (animals.ts line 10). A pair costs the skilled
player 2 rounds and the first-timer about 3.8, so the door's 6 clear one or two pairs before a rack. The rifle kills
nothing larger. Three hits inside the big one's charge turn it home (`BIG_ONE.hitsToTurn`), and a large animal is
stunned 20 s, rises in 3.8 s and goes on at 0.75 pace (`SAVE`). The code already turns the big one and stuns the large
ones; only a raptor dies to a hit.

**Kill against turn** (`fightOf`; the island rows in README.md). Where the game was measured it comes close: 7 pairs on
compact give the first-timer 0.24 men and 17 shots, against 0.10 (0.60 since R149) and 14 measured; 15 singles give 0.52
men and 19 shots against 0.40 and 21. On the invented islands the first-timer under 'kill' ends with 7.1 to 8.3 rounds,
kills 11.5 to 15.6 and loses 0.4 to 0.5 men (spread 0 to 8.4: a first-timer who misses runs dry), 1 night of 100 (0 to
83). Under 'turn' it ends with 10.8 to 12, loses 0.2 men (0 to 0.9) and 0 nights (0 to 3), and kills none. The skilled
player loses no man under either and ends with 11.1 to 12. 'Turn' halves the rounds a pair costs and cuts the bad tail
most. It misses 05's kills target (skilled 6, first-timer 3 or more) by definition and moves the rounds target (skilled
4 or fewer) further off. With half the turned packs back (`comeBack` 0.5), compact's men rise from 0.12 to 0.18.

**Ways a hit could wound without killing.** Each with what it asks of the hands. None is chosen here.
- *Where it lands.* Today a body is one upright shape (`SHOT_RADIUS` 0.7 m for a raptor, `SHOT_BODY`); parts would need
  hit zones. It asks for aim inside a 0.7 m target that leaps at 12 m/s (`FODDER.leapSpeed`) in a 1.5 to 3 s window,
  from players who hit 0.18 to 0.58 of their shots (O, P).
- *Range.* A far hit wounds and a near one kills. It asks the player to wait as the animal closes, out of a window of
  1.5 s in the dark.
- *The animal's size.* A raptor dies to a hit; anything larger turns or is stunned, as the big one and the large
  animals already are. It asks nothing new of the hands.
- *The player's choice of when to stop firing.* Hits kill, and a pack leaves once one is down or hurt; the player keeps
  firing or lets the rest go ("maybe I should leave one alive"). It asks the hands to hold fire and the eyes to read a
  retreat.

## 5. Security and guests at night

**Today.** 04 section 8 item 2: the animals wait N parts of the Ice Age, N = 3 plus one for each of four kinds of
"security done well": stations near every path, two armouries, every hunter behind a moat, every pen kept (`Security`
and `Attack.wait`, park.ts lines 118-131). At night: a moat holds its animal; an electric fence lets it out when the
lights go; wire holds an animal no stronger than its ties (`outOf`, src/core/frontback/grounds.ts lines 124-130).
Stations are lit refuges with racks; an armoury gives the heavy gun and a shell a visit (05 rule 10). Nothing else at
night reads security.

**What a 0 to 10 rating per zone could read** from what the day holds already: the zone's stations and their cover of
its paths, its armouries, each pen's fence, keeper lanes, shelters, hunters behind moats, and its breakouts by day. 06
section 7's table gives the rating three effects at night: exhibits hold or are crossed seldom, guests mostly live, the
animals waited longer. The first and third have code to stand on (`outOf`, `Attack.wait`). The second has none.

**Guests in the night's code: none.** No guest actor and no guest count. The night's report holds the broken pens, the
animals killed and the fallen (`NightReport`, src/core/frontback/morning.ts lines 13-21). Only the day's guests fall in
the morning, through broken pens' stars (L: "the guest count fell from 1484 to 520", morning-l/README.md line 7).

## 6. 05's rule 4 as built, and what the strangers made of it

**As built [code].** A hunter that sees you runs a clock. At 1.5 s it rises, shadows you no farther than 2 m from
where it fed, and hisses; at 5 s it comes; out of sight the clock runs back a second a second (`HUNTER_SIGHT`,
animals.ts lines 244-254: 18 m in the dark, half that crouched, 36 m lit or sprinting). One that comes by its own sight
brings every pack with a hunter within 48 m (`TRUCE.breakMetres`). The clock of people standing together was retired by
R108: "you do not see the detail, nobody walks your trail and no clock runs." (breach.ts line 109). His break as
written costs 1 to 4 first-timer nights of 100 (05 section 9 item 7, sim).

**The strangers.** O: "No. An animal shadowed me 7 s on my left (A #12, about 556 s). I read it as hunting and ran."
(breach-o/README.md line 201). M: "no. The pacing steps and hisses read as being hunted, not as a truce I could keep by
backing off" (breach-m/README.md line 170). P: "half: the hiss stopped me every time; I never learned that backing off
settles them" (lane-proofp docs/play/breach-p/README.md line 212). None read the hiss as a warning that backing off
answers. 06 7a item 7's truce of people together has nothing to fire on: no other person stands on the ground.

## 7. What nobody has measured

- A night on more than one site, a site over 30 by 20 cells, a leg between zones, a vehicle at night; the all-in pace
  of a zone that is not a park.
- A pack that turns when hit, a wounded animal, a turned pack met again, kills under any rule but one hit, one raptor.
- Wild packs on open land at any density, the town run, packs met a kilometre and the seconds each takes (guesses here).
- Exhibit animals as individuals, an exhibit's three states, plant-eaters that act, a stable's animals at night; a
  security rating; guests at night, escapes and shelters.
- Attention beyond accepted clicks: seconds in view, cards opened, time on each step. No person's was counted.
- People on any of it. P's nights were 38 and 75 percent lost; the strangers hit 0.18 to 0.58 of their shots. Every
  minute and round here is the scripted players'. A person's night on an island is longer by an unknown factor.

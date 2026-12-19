# What the night needs from an island

Round 5's research, 2026-12-19. The owner: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in
your park." Every hostile animal of the night is one the park owns, and the night adds none. This file says what the
piece of island the night is played on must hold to meet 05's targets as amended, what too few and too many do, and
what nobody has measured. It proposes nothing for the day. The one estimate every design uses is `proxy.mjs`
([README](README.md)). It reuses round 4's `research/night/` and corrects it where the game has since been measured.

Labels. *core*: the game itself, measured (file or command named). *sim*: round 4's grid (`round-4/research/night/
grid.json`: the round-3 synthesis with the owner's rulings patched in, 40 night seeds on six parks a row). *rule*:
arithmetic on rule 12 and `BAND_05`. *guess*: mine. "In reach" means within 48 m (one earshot) of the band's walk.
The band's counts for every park below are `core-facts.jsonl`, printed on dinopark-w1 by `core-facts.ts` (design/island
1669aef4, the game's own `bandOf(siteOf(cutOf(park)))`).

## 1. The targets, as amended

05 section 8 and the owner's two rulings of 2026-12-19 (R140, R141): the rifle at the door with 6 rounds, 12 in the
rifle, no rack over 12, rounds never raised to make the night kinder; one hit of the player's own, and a man spent
only on a hit to a hurt player; men lost on a first night, skilled 0 or 1, first-timer 1 or 2; first nights lost of
100, skilled 5 or fewer, first-timer 20 or fewer; large animals stunned and damaged, not killed. Also kept: kills
(skilled 6, first-timer 3), the skilled player ends with 4 rounds or fewer, no stretch over 90 s with nothing at
stake, a walk of 1,500 to 2,100 m (R99).

## 2. What a night needs

| What | Needed | Label and source |
|---|---|---|
| Packs in reach | 10 to 17, as in every measured night that played well. Packs predict men lost better than raptors do: over the 11 rows of section 4, first-timer men on packs in reach r2 0.45, on raptors in reach 0.19, on raptors awake none | *core*, section 4 |
| Raptors in reach | In pairs, 20 to 34. The measured good nights had 11 to 18 in reach, but as 05's added singles | *core*; *rule* (two to a pack) |
| Spacing along the walk | No stretch of walk longer than about 170 to 240 m with no pack in reach. The longest quiet stretch rises with it: first-timer 111 s + 0.19 s a metre, skilled 193 s + 0.49 s a metre (r2 0.66 each) | *core*, `proxy.mjs` FIT |
| Pack size | Pairs (rule 12). Threes and fours cost more first nights at every count: at 28 in reach 12.9 pairs, 18.8 threes, 24.2 fours of 100 | *sim*, round-4 need.md table C |
| Spacing between pairs | 48 m apart or more. Crowded 24 m apart: 20.0 lost of 100 at 28 in reach against 12.9 | *sim*, round-4 table D |
| Distance from the walk | Within 48 m. A pack on a ground stands where it lives; the night's level moves a pen's pack beside the way only when the walk passes within one cell (`src/level/generate.ts` `besideTheWay`). So the ground itself must touch the walk | *core*; code |
| Ground | Dark open ground beside the walk. A raptor gives 1.5 s in the dark and 3 s in the light (05 rule 2) | 05 |
| Large animals | No rule for a herd. Today one large animal stands at each loose large pen's front; the late parks have none loose but compact's tyrannosaur, the big one | *core*, core-facts.jsonl |
| Racks and rounds | 1.6 a raptor awake, 14 at least, 6 in the rifle, no rack over 12, racks at stations 96 m or more from the door. S such stations hold at most 6 + 12 S: 54 with four, so past 30 awake each raptor gets fewer | *rule* |
| The walk | 1,500 to 2,100 m. The band's middle is walk / 40: 38 to 52 raptors | R99; *rule* |

Only one park the game has played meets the first-timer's 1 or 2 men by the mean: step 2's compact, 1.10. The line
through the measured rows reaches 1 man at about 22 packs in reach and 2 at about 42, past anything played. Gameplay
tunes the men on the test parks "with windows, the spell, pack sizes and the lead only" (ready.md 04:20Z). A design
should give the night its packs in reach and its spacing, and leave the men to that tuning. Lost nights are no
constraint at these counts: no first night was lost in the 240 nights of section 4's tables played with the own hit.

## 3. The band now: it holds back, it cannot add

Rule 12 without its adding hands has one: over its count, the park's packs farthest from the walk sleep all night. The
count is own + pull x (middle - own), the middle one raptor per 40 m of walk. The pull is 0.5 from core's next gate
(coordinator, asks/core.md 04:21Z; main has 0.3), so the count is halfway between what the piece owns and its
middle. *rule*: a pack sleeps only when the piece owns more than its middle; on an 1,800 m walk (middle 45), 60 owned
leave 52 or 53 awake and 100 owned leave 72. The farthest sleep first, and those are out of reach anyway, so the band
thins a crowded walk only after every pack out of reach already sleeps. It cannot add: under its count the night has
what the piece has. *core*: the late parks own 32, 26 and 32 out against middles of 44, 50 and 37, and nothing
sleeps at 0.3 or 0.5 (core-facts.jsonl; oracle, asks/coordinator.md 04:25Z).

Two edges in the code. A park that owns any ground of hunters with a head gets no added raptors at all
(`ownsItsNight` in band.ts); one that owns none still gets 05's added raptors, marked temporary. So one small raptor
ground switches a park from about 20 added to only its own. And a pen counted as packs of three by day sends packs of
two by night: a raptor pen of 6 sends 4 (cut.ts `count`, band.ts `packMost`).

## 4. Too few: the late parks as the game plays them

Two tables of gameplay fifteen, with the own hit, 10 nights a row, both read from lane/gameplay's
`.audit/r15/owned-2ffdbf25.jsonl` and `nogrounds-a05c13b3.jsonl` (tool `.audit/r15/tools/owned-rows.ts`; summarised by
mean or median per row). *Owned*: the late test parks with their grounds read. *Added*: the same parks with the
grounds unread, so the band adds 05's raptors. Reach, packs and gap (the longest stretch of walk with no pack in
reach, metres) are the band's, core-facts.jsonl.

| Park | Night | Awake | Reach / packs | Gap m | Ft men | Ft hurts | Ft met | Ft idle | Ft quiet s | Sk met | Sk kills | Sk kept | Sk idle | Sk quiet s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| compact | owned | 32 | 14 / 7 | 840 | 0.10 | 0.1 | 7 | 56% | 253 | 1 | 8 | 12 | 80% | 857 |
| sprawling | owned | 26 | 6 / 3 | 1032 | 0.30 | 0.7 | 4 | 70% | 346 | 1 | 6 | 12 | 84% | 552 |
| exposed | owned | 32 | 14 / 7 | 432 | 0.00 | 0.0 | 5 | 32% | 141 | 6 | 0 | 11 | 56% | 277 |
| compact | added | 22 | 16 / 15 | 168 | 0.40 | 0.5 | 15 | 22% | 149 | 7 | 7 | 2 | 37% | 267 |
| sprawling | added | 20 | 17 / 16 | 72 | 0.70 | 0.9 | 14 | 30% | 191 | 6 | 6 | 3 | 52% | 276 |
| exposed | added | 20 | 14 / 13 | 96 | 0.70 | 1.1 | 12 | 11% | 107 | 7 | 3 | 9 | 36% | 225 |

The late parks own more raptors than the band used to add (26 to 32 awake against 20 to 22), and their nights are
emptier. Of 32 awake on compact only 14 stand in reach, in 7 pairs; sprawling's two grounds lie 136 to 349 m from the
walk, so 6 are in reach. The skilled player meets one pack a night on compact and sprawling, keeps all 12 rounds, and
is idle four minutes in five. Gameplay: "first-timer men 0.10 compact, 0.30 sprawling, 0.00 exposed; skilled 0
everywhere; idle minutes 56-90%; skilled rounds kept 11-12 of 12" (asks/oracle.md, 05:00Z). The step-2 table
(lane/gameplay 1b5dea57: the test parks before core nine and three six-round parks, the band adding;
`.audit/r15/w4-table-1b5dea57.json.txt`) is the same at 11 to 18 in reach: first-timer men 0.10 to 1.10, hurts 0.2 to
1.7, skilled 0 to 0.1. No first night was lost in either table's 120.

Before the own hit (the oracle's 720 nights, docs/design/round-3/after-band.md on lane/oracle, every hit a man, the
band adding to 20 to 22 awake): first-timer men 0 or 1 by median, first nights lost 4 of 240 at pull 0.3 and 1 of
240 at 0.5, the skilled player idle 26 to 65% with quiet stretches of 186 to 407 s. The oracle's scaled estimate for
the late parks (ready.md 02:51Z) gave the first-timer 0 to 1.1 men with the own hit, and warned that "one truce break
or horn by a ground brings up to a ground's 10 to 12 at once". The played table says the grounds are mostly not met.

So too few, in the game, is an empty night: nothing to shoot, rounds kept, minutes with nothing at stake, few men lost.

## 5. Too many

The game has never played more than 18 raptors (17 packs) in reach. Within that, more has made the night easier:
the pull at 0.5 raised the oracle's six parks from 13 to 22 awake to 21 to 29 (with their rounds, 1.6 a raptor) and
first nights lost fell from 4 to 1 of 240 (after-band.md; asks/coordinator.md 04:25Z). Past 18 only the simulation
speaks, with the own hit as round 4 modelled it (round-4 need.md tables B to D). First-timer first nights lost of 100:

| In reach | Pairs, 48 m apart | Pairs, 24 m apart | Threes | Fours | Ft men (pairs, mean) |
|---|---|---|---|---|---|
| 16 | 2.9 | 3.3 | 4.2 | 5.0 | 0.40 |
| 22 | 5.8 | 9.6 | 10.8 | 16.3 | 0.75 |
| 28 | 12.9 | 20.0 | 18.8 | 24.2 | 0.96 |
| 34 | 15.8 | 27.5 | 23.8 | 34.2 | 1.34 |
| 38 to 40 | 20.8 | 31.7 | 34.2 | 40.4 | 1.63 |

The simulation and the game disagree both ways on nights lost (before the own hit: the game lost 1 of 20 where the
simulation had 5 to 24 of 100, and 11 and 15 of 20 with 05's switches where it had 7 and 18; round-3/after-verb.md as
round 4 read it), so read it as where the risk lies: packs bigger than two, pairs closer than 48 m, and past about 34
in reach. One cost of too many is exact (*rule*): racks cap at 12, so past 6 + 12 S rounds each raptor awake gets
fewer than 1.6, and a first-timer already runs dry on 6 to 7 nights of 10 at 14 to 17 in reach (added rows above).
`proxy.mjs` prints rounds a raptor awake and names rounds not placed.

## 6. What is new with an island

**The piece.** 06 section 7, marked as the designer's (**mine**): the night "is played where the control room
stands, across that zone and its neighbours to the airstrip". 06 also guesses (**mine**) an island of 8 by 6 zones,
each the size of the zoo's first site. Read as the seed round's parcel (columns 0 to 13 of 20 rows, `ROUNDS[0].maxX`
13), a zone is 14 by 20 cells, 336 by 480 m at the night's 24 m a cell. With its eight neighbours it makes 42 by 60
cells (1,008 by 1,440 m), 2,520 cells; with four, 1,400. The band's walk stays 1,500 to 2,100 m, and 48 m either side
of it is about 0.17 km2, an eighth of a 3 by 3 piece: raptors spread evenly over it leave about one in eight in reach.

**What the level generator can take.** One site of 30 by 20 cells, fixed: `SITE` in `src/core/data/scale.ts` (and
`FB_SITE`), at `CELL_WORLD_METRES` 24 = 720 by 480 m, 600 cells. The size is read from constants in
`generate.ts` (`CELLS`), `geometry.ts` (the site's edge walls, the water runs), `ids.ts` (`cellAt` refuses x of 30 or
more), and `band.ts` (`W`, `H` from `frontback/park.ts`). The nav grid is built at 1 m cells (`LEVEL.navCellSize`):
345,600 today. So today the night takes two 14 by 20 zones side by side and no more. A 3 by 3 piece is 4.2 times the
cells and 1.45 million nav cells. Time measured today: "core's night level 0.55-0.96 s" at the cut, on dinopark-w1
(builder, asks/coordinator.md 00:40Z). `bandOf` finds paths with a linear-scan queue from every job and station
(band.ts `paths`), so its cost grows faster than the cells. Nobody has generated a larger site.

**The four settings at night,** by 06 section 7, against the rules as built:

| Setting | 06 section 7, in the dark | What the night's rules read today |
|---|---|---|
| Locked down | "pens and fences, as 05" | As 05: a moat holds; wire and electric let velociraptors out (they beat wire on a tie, cut.ts `outOf`); a pen's packs sleep by its back gate |
| Vehicle tours | "the track is the lit way through the herd" | Nothing: a ground is fenced open ground, its gate a job; no track. A lit walk gives 3 s windows and 36 m sight |
| Free to roam | "guests' paths are lit and the animals are used to people" | Nothing: no rule makes an animal used to people |
| Free to hunt | "the animals have been shot at" | Nothing: no rule reads having been shot at. Hunts by day only lower the count |

A hunting lodge, by 06, is "The rifles' racks: the most rounds on the island, among the most raptors". Rule 12 puts
rounds where the raptors are and never raises them; `proxy.mjs` takes a lodge's racks as given and flags any excess.

**A herd of prey and a field of plants at night.** A herd is a ground; the band reads a ground's animals only if they
hunt (`ownsItsNight`, `grounds` in band.ts), so a herd of plant-eaters places no animal at night. Its gate is a job and
its fence a wall or a crossing, as a pen's. 06: a herd left to breed is "The count at the cut, whatever it came to".
The mammoths are "never out: no rule yet makes them a night's animal" (grounds.ts). A large animal stands at night only
as one per loose large pen, at its front (rule 9, band.ts `larges`), so a herd of ten triceratops in the open places
no charging animal. Plants are terrain: forest cells are trunks that block sight and movement and slow the walk
(`GROUND.forest` 0.5 against firm 1; geometry.ts); a ridge is read as open. No rule reads a planted field.

**A thin island.** The night adds nothing, so a piece with few raptors near the walk is the late parks' night or
emptier. *core*: 3 packs in reach (sprawling) is a skilled player meeting one pack, keeping 12 rounds, and idle 84%
of the night. `proxy.mjs`'s thin island (8 raptors, one locked zone) is the same, with the longest empty stretch of
walk 1,283 m. 06 puts the floor in the day ("a player cannot reach the Ice Age zone without a raptor safari or the
hunter's quest"); the night has none. Under the temporary code, a thin island with no raptor ground at all would
get 05's added raptors and a fuller night than one with a small ground (section 3).

## 7. What the strangers said

Stranger O, cold, on main at 03:40Z (the rifle at the door, no own hit yet, the old test parks, 10 to 11 frames a
second; /home/user/trees/lane-proofo/docs/play/breach-o/README.md): "**Shooter:** no. Three kills I am sure of from 17
shots in the compact park. The guards do most of the killing." (line 7); "Every long quiet stretch was L, not B. I was
never bored, because I was always looking for the way." (line 8); "Short of rounds | Yes. 2 rounds at about 491 s and
1 round at about 565 s, so I walked away from fights." (line 29); "Longest stretch with no animal | About 205 to 299
s, about 95 s." (line 32, compact) and "About 53 to 193 s, about 140 s." (line 63, exposed); "Guard deaths during the
night: 11, of which I saw 4." (line 34); "Raptors were on me within about 20 s." (line 72).

Four strangers on build 80d13720 (before 05: relays, 25 rounds, packs of three), in this worktree's docs/play:
- Open ground: "Arrow led over long dark open grass toward a far "V" over a white light bar. 40 s of running and the
  bar hardly grew." (night-local-1/notes.md:30); "Long walk to the next chevron across open grass and a bush: a light
  bar on a far building that took ~60 s to reach" (night-local-2/notes.md:26); "Open grass, palm trees, lamps with
  banners. A small white bar at the horizon ahead that never seems to get closer. Small dark animal in the grass once.
  Nothing attacks. I feel lost but the arrow keeps me going." (night-local-3/notes.md:15); "Out in the park I ran in 4
  to 10 s bursts with my eyes shut, in effect. Nothing ever caught me while I was running in the open."
  (night-local-4/README.md:57).
- Range: "Close in, yes. At 2 to 10 m I could see the creature, turn onto it and kill it (067, 141.jpg). At 20 m, no."
  (night-local-4/README.md:53).
- Rounds: "Ammo, badly. 25 rounds, empty by 11:00 the first night (the strip went all gray), then rifle.dry with three
  creatures in my face." (night-local-4/README.md:30).
- Pack size: "Four small raptors with glowing orange eyes stood in a ring in my face for most of a minute, then one
  leapt." (night-local-1/README.md:15); "Three raptors came through the trees at relay 3." (night-local-3/README.md:22).
- Packs that let you pass: "Two pairs of pale green eyes low in the dark at 3:00 (`019.jpg`). They just happened, and
  they let me pass." (night-local-1/README.md:61).

## 8. What nobody has measured

- A night on a piece of an island, or on any site larger than 30 by 20 cells. The generator cannot make one today.
- A night with more than 18 raptors (17 packs) in reach, with or without the own hit. Everything past it is *sim*.
- A night tuned for the own hit. The CORE rows are untuned bots (2ffdbf25, a05c13b3, 1b5dea57), 10 nights a row.
- Pairs from the park's own grounds beside the walk at a band-like spacing. The rows with packs beside the walk are
  05's added singles; that 12 pairs beside the walk play like 12 singles is the proxy's assumption.
- Lit tracks through a ground, the settings, large animals stunned in a herd, a herd at night, a planted field.
- The night's own band against core's: the level's band served within 0 to 28% of core's raptors and its tour within
  3 to 19% (gameplay, ready.md 01:31Z), because the night's ground has 9 to 12 refuges where core's site has 4 or 5.
- No measured night meets the 90 s quiet stretch: the line's floor is 111 s for the first-timer, 193 s skilled.
- Whether the men target is judged by the mean (gameplay's tables, and this proxy) or the median (the oracle's).

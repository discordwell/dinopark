# The night's estimate: `proxy.mjs`

Round 5's one estimate of the night, 2026-12-19. Every design describes the piece of island its night is played on
as one object (the facts below) and runs it through `nightOf`. Then the designs' claims can be compared on the same
numbers. How each number is derived and how wrong it can be is the header of `proxy.mjs`. What the night needs and
why is [need.md](need.md).

```
cd /home/user/trees/island/docs/design/round-5/research/night
node proxy.mjs                    # the table below: three late reference parks, three invented islands
node proxy.mjs mine.json          # your pieces (one object or an array of them)
```

From code: `import { nightOf } from '<this folder>/proxy.mjs'`, then `nightOf(facts, { pull, packMost })`. The second
argument is optional and tries other values than 05's. The file uses Node's own modules only and imports nothing from
`src/`.

## Files

| File | What it is |
|---|---|
| `proxy.mjs` | The estimate: `nightOf`, the measured rows it is fitted to (`CORE`), the simulation's shape (`SIM`), the invented islands (`ISLANDS`), the table |
| `core-facts.ts` | Reads the game's own band (`bandOf(siteOf(cutOf(park)))`) on the parks the measured tables were played on. It imports `src/`, so it runs on a worker: `~/coordinator/bin/on-worker.sh dinopark-w1 r5 'node docs/design/round-5/research/night/core-facts.ts'` from a committed HEAD that carries it |
| `core-facts.jsonl` | Its output of 2026-12-19 on design/island 1669aef4: 36 lines, one a park, variant and pull. `proxy.mjs` reads the `late` rows at pull 0.5 for the reference parks |
| `need.md` | What the night needs from an island, with the measured tables and the strangers' words |

## The facts: input schema

One object for one piece. Distances are metres in straight lines, as the band measures them (24 m cells). Fields
marked *needed* must be given; every other field has the default shown.

| Field | Type | Meaning |
|---|---|---|
| `name` | string | The piece's name in the table |
| `walkM` | number, *needed* | The band's walk from the door to the way out. R99 holds it to 1,500 to 2,100 m. The band's middle is `walkM / 40`, rounded |
| `packs` | array, *needed* | Every group of velociraptors the park owns on the piece, one entry a pen or ground. Fields below |
| `large` | array | Large animals, one entry each. Only counted for the large-animal note (`largeOnWalk`); not in any estimate |
| `herds` | array | Herds left to breed. A herd with `large: true` counts its `head` toward `largeOnWalk`; any other herd places nothing at night (need.md section 6) |
| `stations` | array | Stations along the walk. Their racks hold the rounds. With none, the night has only the rifle's 6 |
| `racks` | number[] | Rounds on each rack, if the design sets them itself. Without it the rounds follow rule 12. With it the table notes the rounds placed against rule 12's amount, and the rounds target fails if a rack holds more than 12 or the racks hold more than rule 12 gives |
| `men` | number, 4 | The detail at night: the roster's six less the cut's cull of two |
| `pull` | number, 0.5 | The band's pull toward its middle. 0.5 is the coordinator's ruling of 04:21Z; main has 0.3 until core's next gate |

Each entry of `packs`:

| Field | Type | Meaning |
|---|---|---|
| `zone` | string | The zone it stands in. Also its name, unless `name` is given |
| `setting` | `locked`, `tours`, `roam` or `hunt` | The zone's setting (06 section 7). It changes nothing in the estimate: no rule reads a setting yet. It sets the default `ground` |
| `raptors` | number, *needed* | Velociraptors in the group. They split into packs of at most 2 (`packMost`) |
| `ground` | `pen` or `open` | `pen`: every pack stands at the one place `fromWalkM`, `alongM`. `open`: the packs spread evenly over `depthM` back from `fromWalkM` and `frontageM` along the walk from `alongM`. Default `pen` for `locked`, `open` otherwise |
| `fence` | string | Only `moat` matters: a moat holds its raptors all night (cut.ts `outOf`). Wire and electric let velociraptors out |
| `zoneCells` | number | The zone's size in 24 m cells. Sets an open ground's default depth and frontage (`24 * sqrt(zoneCells)` each), and how crowded its packs stand: under 4 cells a pack it begins to count as crowded (fully at 1 cell), which raises men by the simulation's `tight` series. A pen's packs never count as crowded |
| `fromDoorM` | number, *needed* | From the door to the group. The pack nearest the door becomes the door's pair: it moves to 24 m off the walk at 48 m along it (rule 1) |
| `fromWalkM` | number, *needed* | From the walk to the group's nearest edge. A pack within 48 m of the walk is in reach |
| `alongM` | number | Where along the walk the group lies, from the door. Default `fromDoorM`. Places the group for the quiet stretch |
| `depthM` | number | An open ground's depth back from the walk. Default from `zoneCells`, else 0 |
| `frontageM` | number | How much of the walk an open ground runs along. Default from `zoneCells`, else 0 |

Each entry of `large`: `species` (string), `fromWalkM` (number), `fromDoorM` (number), `held` (true if a moat or wall
keeps it in all night; then it is not counted), `head` (number, default 1). Each entry of `herds`: `zone`, `setting`,
`species`, `head`, `large` (true for a large animal's herd), `fromWalkM`, `held`. Each entry of `stations`:
`fromDoorM` (a rack needs 96 m or more; nearer stations hold rounds only if none is farther), `fromWalkM` (not used
yet), `alongM` (the order the overflow moves on in; default `fromDoorM`), `armoury` (true: a double share).

## What `nightOf` returns

| Field | Meaning |
|---|---|
| `owned`, `heldByFence` | Raptors the piece owns, and those a moat holds in |
| `awake`, `asleep` | The band's raptors out, and those it puts to sleep (farthest from the walk first, never the door's pair) |
| `count`, `middle`, `pull` | The band's count, `own + pull * (middle - own)`, rounded; its middle; the pull used |
| `inReach`, `packsInReach`, `packSize`, `crowd` | Raptors and packs awake within 48 m of the walk; their mean size; the share crowded (0 to 1) |
| `gapM` | The longest stretch of the walk with no awake pack within 48 m. A pack `d` m off covers `2 * sqrt(48^2 - d^2)` of it |
| `rounds`, `racks`, `roundsPerAwake`, `roundsPerInReach` | Rounds placed (the rifle's 6 plus the racks), each rack, and rounds a raptor |
| `keptRounds` | Rounds the skilled player ends with (median) |
| `skilled`, `firstTimer` | For each player: `men` (mean men lost on a first night), `menRange` [low, high], `lostOf100` (first nights lost of 100), `lostRange`, `kills` (median), `quietS` (the longest stretch with nothing at stake, median), `beyond` (true past the 17 packs the game has played) |
| `largeOnWalk` | Large animals not held within 24 m of the walk |
| `targets`, `met`, `judged` | 05 section 8's ten targets as amended, each `{ name, met }`; `met` is null for large animals stunned, which is not modelled. `met` of `judged` |
| `notes` | Plain-word warnings: nothing sleeps or is added, rounds not placed, past the measured range, no station |

## A worked example: "two zones, 24 near the walk"

The facts (in `ISLANDS` in `proxy.mjs`; every number a guess):

```js
{
  name: 'two zones, 24 near the walk', walkM: 1800,
  stations: [
    { fromDoorM: 150, fromWalkM: 24, alongM: 200, armoury: false }, { fromDoorM: 420, fromWalkM: 24, alongM: 600, armoury: true },
    { fromDoorM: 760, fromWalkM: 48, alongM: 1000, armoury: false }, { fromDoorM: 1100, fromWalkM: 24, alongM: 1400, armoury: false },
  ],
  large: [{ species: 'triceratops', fromWalkM: 12, fromDoorM: 500 }, { species: 'stegosaurus', fromWalkM: 40, fromDoorM: 900 }],
  packs: [
    { zone: 'raptor safari', setting: 'tours', raptors: 14, ground: 'open', zoneCells: 280, fromDoorM: 250, alongM: 250, fromWalkM: 6, depthM: 40, frontageM: 600 },
    { zone: 'hunting ground', setting: 'hunt', raptors: 10, ground: 'open', zoneCells: 280, fromDoorM: 900, alongM: 1000, fromWalkM: 12, depthM: 36, frontageM: 500 },
  ],
  herds: [{ zone: 'raptor safari', setting: 'tours', species: 'gallimimus', head: 20, large: false, fromWalkM: 6 }],
}
```

1. **Packs.** No moat, so all 24 are out. The safari's 14 make 7 pairs, spread from 9 to 43 m off the walk and from
   293 to 807 m along it: pair k stands at `6 + 40 (k + 0.5) / 7` m off and `250 + 600 (k + 0.5) / 7` m along. The
   hunting ground's 10 make 5 pairs, 16 to 44 m off, 1,050 to 1,450 m along. With 280 cells for 7 pairs, nothing is
   crowded. The safari's first pair is nearest the door (293 m), so it becomes the door's pair, 24 m off at 48 m along.
2. **The band.** Middle `1800 / 40` = 45. Count `24 + 0.5 x (45 - 24)` = 34.5, rounded to 35. The piece has 24, under
   the count: nothing sleeps, and nothing is added. Awake 24.
3. **Reach.** Every pair stands within 48 m: 24 raptors in 12 packs in reach. The longest stretch with no pack in reach
   is the last one, from the hunting ground's last pair (1,450 m along, 44 m off, so it covers to 1,468 m) to the walk's
   end at 1,800 m: 332 m.
4. **Rounds.** `max(14, 1.6 x 24)` = 38. The rifle holds 6 at the door; 32 go to the four racks (all 96 m or more from
   the door) by share, the armoury two shares: 6, 13, 6, 6, and the 1 left to the first: 7, 13, 6, 6. No rack holds
   over 12, so the armoury's 13th round moves on along the walk to the next rack: **7, 12, 7, 6**. All 38 placed, 1.6 a
   raptor awake.
5. **Men.** First-timer: the line through the game's eleven rows, `-0.121 + 0.0506 x 12` = **0.49** men a night; the
   rows' residuals, -0.29 to +0.46, give **0.2 to 0.9**. Skilled: **0.0** (0.0 to 0.1). Pairs and room, so no size
   factor. 12 packs is within the 17 the game has played, so the simulation is not used.
6. **Nights lost.** With 4 men a night is lost at the fifth call. Negative binomial, mean 0.49, variance 0.97: **1** of
   100 for the first-timer. Low end, Poisson at 0.2: 0. High end, the simulation's nights lost where its pairs lose
   0.95 men: **12**. Skilled: 0 (0 to 0).
7. **Kills, rounds kept, quiet.** Lines in packs: skilled kills 5.7, first-timer 8.3; the skilled player keeps
   `14.68 - 0.675 x 12` = 6.6 rounds. Lines in the 332 m gap: first-timer `111.5 + 0.187 x 332` = 173 s, skilled
   `192.7 + 0.488 x 332` = 355 s.
8. **Targets.** Met: the walk, the rounds, skilled men, both nights lost, kills (5.7 is within half a kill of 6). Missed:
   first-timer men (0.49, target 1 to 2), skilled rounds kept (6.6, target 4 or fewer), the quiet stretch (355 s, target
   90 s). Large animals: not judged; the triceratops 12 m off is on the walk. **6 of 9.**

What it says: two grounds that touch the walk put 12 packs in reach where the late parks have 3 to 7, and shorten the
longest empty stretch to 332 m from their 517 to 1,014 m. It is still short of the first-timer's men, and the last
332 m of the walk stay empty.

## The table, as `node proxy.mjs` printed it

Pull 0.5. The late parks are as the game's band places them today (core-facts.jsonl, night seed 1); the islands are
`ISLANDS`.

```
piece                        owned  awake  sleep  reach  packs  gap m  rounds  rd/aw  sk men         sk lost  ft men         ft lost   kills  kept  quiet s  met
compact (late park)          32     32     0      14     7      822    51      1.6    0.0 [0.0-0.1]  0 [0-0]  0.2 [0.0-0.7]  0 [0-5]   5/7    10    594      5/9
sprawling (late park)        26     26     0      6      3      1014   42      1.6    0.0 [0.0-0.1]  0 [0-0]  0.0 [0.0-0.5]  0 [0-4]   4/6    12    688      5/9
exposed (late park)          32     32     0      14     7      517    51      1.6    0.0 [0.0-0.1]  0 [0-0]  0.2 [0.0-0.7]  0 [0-5]   5/7    10    445      4/9
thin: 8 in one locked zone   8      8      0      8      4      1283   14      1.8    0.0 [0.0-0.1]  0 [0-0]  0.1 [0.0-0.5]  0 [0-4]   4/6    12    819      5/9
two zones, 24 near the walk  24     24     0      24     12     332    38      1.6    0.0 [0.0-0.1]  0 [0-0]  0.5 [0.2-0.9]  1 [0-12]  6/8    7     355      6/9
sixty across four zones      60     56     4      18     9      809    66      1.2    0.0 [0.0-0.1]  0 [0-0]  0.3 [0.0-0.8]  1 [0-7]   5/8    9     588      5/9

men = mean men lost a first night [spread]; lost = first nights lost of 100 [spread]; kills = skilled/first-timer;
kept = rounds the skilled player ends with; quiet s = the longer of the two players' longest stretch with nothing
at stake; gap m = the longest stretch of walk with no pack in reach. Pull 0.5. Targets missed:
  compact (late park): first-timer loses 1 or 2 men (mean); kills: skilled 6, first-timer 3; skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (32 out, the band's count 38: nothing sleeps, nothing is added)
  sprawling (late park): first-timer loses 1 or 2 men (mean); kills: skilled 6, first-timer 3; skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (26 out, the band's count 38: nothing sleeps, nothing is added)
  exposed (late park): walk 1,500 to 2,100 m (R99); first-timer loses 1 or 2 men (mean); kills: skilled 6, first-timer 3; skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (32 out, the band's count 35: nothing sleeps, nothing is added)
  thin: 8 in one locked zone: first-timer loses 1 or 2 men (mean); kills: skilled 6, first-timer 3; skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (8 out, the band's count 27: nothing sleeps, nothing is added)
  two zones, 24 near the walk: first-timer loses 1 or 2 men (mean); skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (24 out, the band's count 35: nothing sleeps, nothing is added)
  sixty across four zones: first-timer loses 1 or 2 men (mean); kills: skilled 6, first-timer 3; skilled ends with 4 rounds or fewer; no quiet stretch over 90 s (24 rounds not placed: every rack full at 12, 1.2 a raptor awake (the men estimate does not see it))
```

Reading it. No piece meets the first-timer's 1 or 2 men, the skilled player's 4 rounds or fewer, or the 90 s quiet
stretch. No measured night meets the last one either (need.md section 8). The pieces differ in packs in reach and in
the empty stretch, and those are what a design controls. The sixty-raptor piece owns the most and has fewer packs in
reach than the two-zone piece, because its open grounds run 144 to 400 m deep, back from the walk. The band puts 4 of the
farthest to sleep, and its racks cannot hold the rounds rule 12 gives 56 raptors. The late parks' figures are the
estimate's; the game's own played figures for the same parks are in need.md section 4.

## island.mjs: one shared estimate of an island night

Written after the owner's corrections to 06 (2026-12-19): the night over the whole island, repairs in the zones the
player built, the airstrip or the town, a hit that turns a pack. [island.md](island.md) says what the corrections
change and where each number comes from. `island.mjs` uses Node's own modules only and imports nothing from `src/`,
so it runs anywhere: `node island.mjs` (the table below), `node island.mjs grid` (minutes against repairs and leg
metres, on foot, sprinting, by vehicle), `node island.mjs town` (the town run against distance and wild density),
`node island.mjs mine.json` (your islands: one object or an array, in the schema below). Its header says how each
estimate is derived and how wrong it can be. Every default is labelled there as code, measured or guess.

### The facts: input schema

An island, as `tourOf` and the table read it. Distances are metres at night (24 m cells), straight lines.

| Field | Type | Meaning |
|---|---|---|
| `name` | string | The island's name in the table |
| `zones` | array, *needed* | Every zone: `{ name, x, y, track }`. `x`, `y`: the zone's centre in metres. `track`: true if a tour track reaches it. `gridZones(cols, rows, track)` builds a grid of 336 by 480 m zones named `a1`, `b1`, ... (`track(c, r)` marks the tracked ones) |
| `start` | zone name, *needed* | Where the player wakes when the night begins (06: the main zoo) |
| `end` | zone name, *needed* | The airstrip |
| `repairs` | object, *needed* | `{ k, zones }`: the night needs `k` repairs out of the zones listed, one repair a listed zone (05 rule 7's K of M, K = M - 2). The skilled player takes the shortest `k` in the best order; the first-timer the nearest each time |
| `legGround` | object, `{ meadow: 1 }` | The ground of the legs between zones, as shares: `{ firm, meadow, forest }`. Paces 3, 2.1 and 1.5 m/s [code] |
| `pace` | `walk`, `sprint` or `crouch`, `walk` | How the player goes on the legs. `sprint` is the 4.5 m/s cycle [code] and halves the share of packs passed [guess] |
| `vehicle` | object or null, null | `{ mps, boardS }`. A leg rides when both its zones have `track`; it costs metres / `mps` plus `boardS` and meets no pack. The table's islands use 10 m/s and 10 s [guess] |
| `packsPerKm` | number, 0 | Wild packs met a kilometre of leg walked. Each costs 15 s fought or 12 s passed [guess, code] |
| `inZoneM` | number, 240 | Metres walked inside a zone for one repair, at the all-in pace [measured: the parks' leg between jobs] |
| `wayFactor` | number, 1.15 | Path over straight line on a leg [guess]; the spread uses 1.0 and 1.27 (4-connected ways, [code]) |
| `fight` | object | For the table's fight columns. `packsPerRepair` (2): pairs met in each repair's zone. `racks`: rounds on the rack after each repair; without it, rule 12's rounds over the raptors met (1.6 a raptor, 14 at least, 6 in the rifle, 12 at most a rack) [code] |
| `town` | object, `{ metres: 2000, packsPerKm2: 15 }` | The run for the town from the same island, as `townOf` reads it (below) |

`fightOf(facts, rule)`, with `rule` `'kill'` (05: one hit, one raptor) or `'turn'` (06 7a item 4: a hit turns the
animal and its pack):

| Field | Type | Meaning |
|---|---|---|
| `packs` | number[], *needed* | The size of each pack, in the order met |
| `racks` | array, `[]` | `{ after, rounds }`: a rack reached after pack number `after` (from 0). The rifle never holds more than 12 [code] |
| `rifle` | number, 6 | Rounds at the start [code] |
| `men` | number, 4 | The detail; a night is lost at the next call after the last man [code] |
| `hit` | `{ sk, ft }` | The chance a shot hits, to override the fitted 1.00 and 0.53 [measured] |
| `pass` | `{ sk, ft }` | The share of packs passed unfought, to override the fitted 0.54 and 0.35 [measured] |
| `comeBack` | number, 0 | Under `'turn'`, the share of turned packs met a second time [guess] |

It returns for `sk` and `ft`: `roundsLeft`, `shots`, `killed`, `turned`, `met`, `passed`, `men` with `menRange`, and
`lostOf100` (nights lost of 100) with `lostRange`.

`townOf(facts)`:

| Field | Type | Meaning |
|---|---|---|
| `metres` | number, *needed* | Straight metres from where the player sets off to the town |
| `packsPerKm2` | number, *needed* | Wild packs a square kilometre on the way. Packs are met in a strip two earshots wide, 96 m [code] |
| `packSize` | number, 2 | Raptors a pack |
| `ground` | object, `{ meadow: 1 }` | As `legGround` |
| `pace` | `walk` or `sprint`, `walk` | As above |
| `wayFactor` | number, 1.15 | As above |
| `rifle`, `racks`, `men`, `rule` | | As `fightOf`; no rack and rule `'kill'` unless given |

It returns `metres`, `packsMet`, and for `sk` and `ft`: `min`, `men`, `menRange`, `lostOf100`, `lostRange`,
`roundsLeft`.

### A worked example: "six zones close together", the first-timer

The island, as `ISLANDS[0]` holds it:

```js
{ name: 'six zones close together', zones: gridZones(3, 2), start: 'a1', end: 'c2',
  repairs: { k: 4, zones: ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'] },
  legGround: { firm: 0.6, meadow: 0.4 }, pace: 'walk', vehicle: null, packsPerKm: 1,
  fight: { packsPerRepair: 2 }, town: { metres: 1500, packsPerKm2: 15 } }
```

1. **The route.** Zone centres: a1 (168, 240), b1 (504, 240), c1 (840, 240), c2 (840, 720). The first-timer takes the
   nearest repair each time: a1 (where it wakes), b1, c1, c2, then the airstrip in c2. Legs 0, 336, 336, 480 and 0 m:
   1,152 m straight, x 1.15 = 1,325 m.
2. **Walking the legs.** 0.6 / 3 + 0.4 / 2.1 = 0.390 s a metre: 517 s.
3. **Packs on the legs.** 1.325 km x 1 = 1.3 met; the first-timer passes 0.35 of them: 0.35 x 12 + 0.65 x 15 = 13.95 s
   each, 18 s.
4. **Inside the zones.** 4 repairs x 240 m at 1.333 m/s = 721 s. Jobs 4 x 3 s = 12 s. Of the other 709 s, the
   first-timer's idle share 0.20 is walking (142 s) and the rest fights (567 s).
5. **The night.** Walking (517 + 142) / 60 = 11.0 min; jobs 0.2; fights (18 + 567) / 60 = 9.8; total 20.9 minutes. It
   lands in 15 to 25. The spread, fastest pace with straight legs to slowest pace with 4-connected legs: 16.3 to 24.5.
6. **The fights, 'kill'.** Two pairs a repair and the one leg pack: 9 pairs. Rule 12: 18 raptors x 1.6 = 29 rounds, less
   the rifle's 6: racks of 6, 6, 6 and 5 after each repair. A fought pair takes 2 / 0.525 = 3.81 shots, and 0.65 of pairs
   are fought: 2.48 shots a pair met. The rifle runs out in the fifth pair, 0.15 of it unshot; that pair's 0.2 raptor
   lands on a man (0.20 men). Landings with rounds: 8.85 fought-pair shares x 0.65 x 0.121 = 0.70, x 0.44 = 0.31 men.
   Men 0.5; rounds left 7.1; killed 11.5. Nights lost: a negative binomial with mean 0.5 and variance 1.0 reaching 5
   calls: 1 of 100.
7. **The fights, 'turn'.** A pair takes 1 / 0.525 = 1.90 shots, 1.24 a pair met; the rifle never runs dry and the racks
   fill it to 12. Landings 9 x 0.65 x 0.121 x 0.5 = 0.36, x 0.44 = 0.16 men; 12.0 rounds left; 11.7 raptors turned.
8. **The town instead.** 1,500 m x 1.15 = 1,725 m over meadow at 2.1 m/s: 821 s. Packs met 1.725 x 0.096 x 15 = 2.5,
   at 13.95 s each: 35 s. 14.3 minutes. Two pairs, the rifle's 6 rounds: 0.1 men.

### The table, as `node island.mjs` printed it

Every island here is invented: zones, repairs, ground, wild packs and vehicle are guesses. The fitted rates are
measured (header of `island.mjs`).

```
island                             player       legs km  walk  jobs  fights  night min [lo-hi]  15-25  packs  kill: left/killed/men/lost       turn: left/turned/men/lost       town km/min/men/lost
six zones close together           skilled      1.3      13.4  0.2   6.8     20.4 [14.4-23.7]   yes    9      12.0/8.4/0.0 [0.0-0.1]/0 [0-0]   12.0/8.4/0.0 [0.0-0.1]/0 [0-0]   1.7/14.2/0.0/0 [0-0]
six zones close together           first-timer  1.3      11.0  0.2   9.8     20.9 [16.3-24.5]   yes    9      7.1/11.5/0.5 [0.0-7.0]/1 [0-72]  12.0/11.7/0.2 [0.0-0.7]/0 [0-2]  1.7/14.3/0.1/0 [0-5]
twelve zones, airstrip at one end  skilled      2.5      22.1  0.2   7.4     29.6 [22.5-33.9]   no     12     11.1/11.2/0.0 [0.0-0.1]/0 [0-0]  11.5/11.2/0.0 [0.0-0.1]/0 [0-0]  2.3/19.0/0.0/0 [0-3]
twelve zones, airstrip at one end  first-timer  2.8      21.9  0.2   10.4    32.5 [26.3-37.3]   no     12     8.3/15.6/0.4 [0.0-8.4]/1 [0-83]  10.8/15.6/0.2 [0.0-0.9]/0 [0-3]  2.3/19.0/0.8/2 [0-24]
twelve zones, tour vehicles        skilled      2.5      9.5   0.2   6.5     16.3 [11.0-19.0]   yes    12     11.1/11.2/0.0 [0.0-0.1]/0 [0-0]  11.5/11.2/0.0 [0.0-0.1]/0 [0-0]  2.3/19.0/0.0/0 [0-3]
twelve zones, tour vehicles        first-timer  2.8      7.7   0.2   9.5     17.3 [13.2-20.4]   yes    12     8.3/15.6/0.4 [0.0-8.4]/1 [0-83]  10.8/15.6/0.2 [0.0-0.9]/0 [0-3]  2.3/19.0/0.8/2 [0-24]

minutes: walk / jobs / fights of the night; 15-25: the night lands in 15 to 25 minutes. packs: pairs met.
kill = 05's one hit, one raptor; turn = 06 7a item 4, a hit turns the animal and its pack. left = rounds left;
men = mean men lost [spread]; lost = nights lost of 100 [spread]. town: the run for the town instead (rule kill).
Fitted: all-in pace sk 1.4 m/s, ft 1.3; hit sk 1.00, ft 0.53; pass sk 0.54, ft 0.35; landings a fought pack ft 0.12; man share 0.44; in-zone 240 m; sprint 4.5 m/s.
```

Reading it. Six zones close together hold a night of 15 to 25 minutes on foot. Twelve zones with the airstrip at one
end do not: their legs are 2.5 to 2.8 km. Tour vehicles on the same island bring it back to 16 to 17 minutes. On every
island 'turn' leaves the first-timer more rounds than 'kill' and narrows the men's spread; the skilled player loses no
man under either. The town run is 14 to 19 minutes on these islands, and on the twelve-zone island on foot it is shorter
than the airstrip's tour.

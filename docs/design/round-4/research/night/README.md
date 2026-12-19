# The night's proxy: one estimate every design uses

Round 4's research, 2026-12-19. The owner ruled that every hostile animal of the night is one the park owns.
`proxy.mjs` estimates the night a park gives from the park's facts, so that five designs' claims can be laid side
by side. What the night needs, and the measured tables behind it, are in [`need.md`](need.md).

| File | What it is |
|---|---|
| `proxy.mjs` | `nightOf(parkFacts)`: the band's counts, the rounds, men and nights lost for both scripted players with a spread, and 05's targets met. Stand-alone: Node's `fs` only, nothing from `src/`. |
| `grid.json` | The measured rows the estimate interpolates (51 runs, 40 night seeds a park, six parks). Written by `calibrate.mjs`. |
| `facts.json` | Today's six parks as facts in the schema below (the three reference parks and the three six-round parks, night seed 1). Written by `calibrate.mjs`. |
| `calibrate.mjs` | Plays the round-3 synthesis with the owner's rulings patched in and writes the two files above. About 4 minutes, one process. |

Run `node proxy.mjs` for the table below, or `node proxy.mjs my-parks.json` (one object or an array). From a design's
`sim.mjs`: `import { nightOf } from '../../research/night/proxy.mjs'`.

## The input, field by field

One object a park. Metres throughout. Distances are straight lines from cell centre to cell centre, as the band
measures them (24 m cells).

- `name`: a label.
- `walkM`: the band's walk: from the control room's door through the K jobs the band picks to the shelter's door
  (05 rule 12). Your own sim must pick it the band's way, or use your park's door-to-jobs-to-shelter length. R99
  wants 1,500 to 2,100.
- `packs[]`: every raptor the park owns that is out at night, in groups. A group is the raptors of one pen or of one
  open ground. Raptors behind a moat, and tame or held animals, are not listed.
  - `raptors`: how many. The band splits a group into packs of two at most (rule 12).
  - `ground`: `"pen"` or `"open"`. A pen's raptors come out at its back gate, all within one earshot. An open
    ground's are spread over it.
  - `groundCells`: the ground's size in 24 m cells (a 3 by 3 pen is 9). With the number of packs it sets how
    crowded the pairs are: 4 cells a pair or more is roomy (pairs about 48 m apart), 1 cell a pair is crowded (24 m).
  - `fromDoorM`: from the control room's door to the group. The door's pair is taken from the group nearest it.
  - `fromWalkM`: from the group's nearest raptors to the nearest point of the walk.
  - `depthM` (optional, open ground): how far the ground runs back from the walk. Its pairs are spread evenly from
    `fromWalkM` to `fromWalkM + depthM`. Leave it out for a pen or a small ground: all its pairs stand at `fromWalkM`.
  - `lit` (optional): read and kept, not used. The grid's packs stand on unlit ground.
- `large[]`: large animals out at night, other than the big one: `species`, `fromDoorM`, `fromWalkM`, `held` (true
  if a moat holds it). Reported only: the targets list counts those within 24 m of the walk.
- `pens[]` (optional): `species`, `hunter`, `large`, `out`, `raptors`. Reported only.
- `stations[]`: every station, built or supplied: `fromDoorM`, `fromWalkM`, `armoury`. Racks go to stations 96 m
  or more from the door (all of them if none is), an armoury's at a double share.
- `racks` (optional): the rounds on each rack, if the park sets them itself (06's lodge). Without it, rule 12 sets
  them from the raptors awake.

Options: `nightOf(facts, { packMost: 3 })` plays packs of three in place of rule 12's two.

### What comes back

`owned`, `doorPair` (two of the park's own), `awake`, `asleep` (held by the band), `inReach` (awake within 48 m of
the walk, the door's pair included), `beyond` (awake and out of reach), `packsInReach`, `packSize` (mean pack in
reach), `crowd` (0 roomy to 1 crowded), `middle` and `count` (the band's), `rounds` (in the night, the rifle's 6
included), `racks`, `roundsPerAwake`, `roundsPerInReach`; for `skilled` and `firstTimer`: `men` (median men lost on a
first night) with `menRange`, `menMean` with `menMeanRange`, `lostOf100` (first nights lost) with `lostRange`, `kills`,
`quietS` (longest stretch with nothing at stake); `targets[]` (`name`, `met`: true, false or null for not modelled),
`met` of `judged`, and `notes`. Each range is the lowest and highest of the six parks at the same facts.

## A worked example: `late-30 beside`

Invented. The park owns 30 raptors on two open grounds beside a 1,700 m walk, with today's compact's four stations.

```json
{ "name": "late-30 beside", "walkM": 1700,
  "packs": [
    { "name": "safari ground", "raptors": 18, "ground": "open", "groundCells": 36, "fromDoorM": 260, "fromWalkM": 12, "depthM": 36 },
    { "name": "hunt ground", "raptors": 12, "ground": "open", "groundCells": 24, "fromDoorM": 620, "fromWalkM": 12, "depthM": 36 } ],
  "large": [ { "species": "triceratops", "fromDoorM": 102, "fromWalkM": 24 } ],
  "stations": [ { "fromDoorM": 268, "fromWalkM": 48, "armoury": true }, { "fromDoorM": 129, "fromWalkM": 48, "armoury": false },
                { "fromDoorM": 297, "fromWalkM": 140, "armoury": false }, { "fromDoorM": 349, "fromWalkM": 24, "armoury": false } ] }
```

(`proxy.mjs`'s own copy carries all four of compact's large animals and its pens.) Step by step:

1. The door's pair comes from the safari ground, nearer the door (260 m against 620). It keeps 16: 8 pairs spread
   from 12 to 48 m off the walk. The hunt ground's 12 are 6 pairs, also 12 to 48 m off. Every pair is in reach.
2. The band's count: own 28, middle 1,700 / 40 = 43, count 28 + 0.3 x (43 - 28) = 33. The park owns fewer than its
   count, so nothing sleeps, and the band may not add. Awake 30, in reach 30.
3. Rounds: 1.6 x 30 = 48. The rifle holds 6; the racks hold 12, 8, 12 and 10 (the armoury's share is cut to 12 and
   its overflow goes on along the walk).
4. The estimate: 30 in reach lies a third of the way from the grid's 28 to its 34 (pairs, roomy). First-timer: 12.9
   and 15.8 first nights lost of 100 give 13.9, with the six parks ranging 0 to 47; men lost, mean 0.96 and 1.34
   give 1.1, median 0. Skilled: 0.3 lost of 100, men 0. Kills 6 and 8. Quiet stretch 110 and 175 s.
5. Targets: met 10 of 12 judged. Missed: the first-timer's median men lost (0, target 1 or 2) and the quiet stretch
   (175 s, target 90). Not judged: large animals stunned.

## The table `node proxy.mjs` prints

On 2026-12-19, grid.json from `node calibrate.mjs` (40 seeds). The three reference parks are today's (the IPO's cut,
`round-3/research/parks-ipo/`, read through the band at night seed 1). `late-20` and `late-30` are the two invented
late parks; the three rows under them are `late-30` with its grounds placed otherwise.

```
park             owned  awake  sleep  reach  size  rounds  rd/aw  sk men   sk lost/100  ft men   ft lost/100  ft kills  quiet s  met
compact          4      4      0      2      2     14      3.5    0 (0.0)  0 [0-0]      0 (0.1)  1 [0-5]      4         281      8/12
sprawling        4      4      0      2      2     14      3.5    0 (0.0)  0 [0-0]      0 (0.1)  1 [0-5]      4         281      8/12
exposed          8      8      0      2      2     14      1.8    0 (0.0)  0 [0-0]      0 (0.1)  1 [0-5]      4         281      8/12
late-20          20     20     0      8      2     32      1.6    0 (0.0)  0 [0-0]      0 (0.2)  1 [0-2]      5         300      8/12
late-30          30     30     0      10     2     48      1.6    0 (0.0)  0 [0-0]      0 (0.3)  0 [0-3]      5         306      8/12
late-30 along    30     30     0      16     2     48      1.6    0 (0.0)  0 [0-0]      0 (0.4)  3 [0-5]      6         254      8/12
late-30 beside   30     30     0      30     2     48      1.6    0 (0.1)  0 [0-2]      0 (1.1)  14 [0-47]    8         175      10/12
late-30 crowded  30     30     0      16     2     48      1.6    0 (0.0)  0 [0-0]      0 (0.4)  3 [2-5]      6         277      9/12

men = median men lost on a first night (mean in brackets); lost/100 = first nights lost of 100 [lowest-highest of the six parks];
quiet s = the longer of the two players' longest stretch with nothing at stake.
```

- Today's reference parks own 4, 4 and 8 raptors out at night (one or two loose raptor pens each, read as packs of
  two). With the door's pair taken, none of the rest sleeps within 48 m of the walk. Under the ruling their night
  is two raptors at the door and a walk with nothing in it.
- `late-20` and `late-30` put each ground's gate on the walk with the ground running 4 to 6 cells back from it. Most
  of their raptors sleep out of reach: 8 and 10 in reach, a night as thin as today's.
- The same 30 within 48 m of the walk (`beside`) is the only row that reaches the floor of first nights lost and the
  kills. Crowding 30 onto 20 cells (`crowded`) changes little at 16 in reach; it costs more as the count in reach
  grows (need.md, table D).

How each estimate is derived and how wrong it can be is at the top of `proxy.mjs`. In short: the counts and rounds
are rule 12, exact; men and nights lost are the design round's simulation, not the game, and good for ordering
parks rather than for absolute numbers. No one has played a night with packs on open ground.

# What the night needs from a park

Round 4's research, 2026-12-19. The owner: "we need the hostile dinosaur pool to draw from the pool of dinosaurs in
your park." So every raptor of the night is one the park owns, and the band may no longer add any. This file says what
a park must hold for 05's night to meet its targets, what too few and too many do, and what nobody has measured. It
proposes nothing for the day. The estimate every design uses is `proxy.mjs` ([README](README.md)).

Labels. *core*: the game's own rules, measured by the core lane (05 section 9). *sim*: the round-3 synthesis
(`round-3/synthesis/sim.mjs`) on today's six parks (`round-3/research/parks-ipo/`), 100 seeds a row. *grid*: the same
synthesis with the owner's three rulings of 2026-12-19 patched in, 40 night seeds a park on the same six parks, pooled
(`node calibrate.mjs`, about 4 minutes, one process; it writes `grid.json`). *rule*: arithmetic on rule 12 and BAND_05.
*guess*: mine. Every *grid* and *sim* number is the design round's model, not the game (section 8).

## 1. The targets, as amended

From 05 section 8 and the owner's ruling (R140, Addendum 14 and 15 in `asks/oracle.md`):

- The rifle at the door with 6 rounds; it holds 12; no rack over 12; rounds never raised to make the night kinder.
- The player takes one hit of their own. A man is spent only on a hit that lands on a hurt player.
- Men lost on a first night: skilled 0 or 1, first-timer 1 or 2. (`src/core/data/measure.ts` still holds 0-2 and 2-4.)
- First nights lost of 100: skilled 5 or fewer, first-timer 20 or fewer. 05 section 9 (c) also reads under 3 as too easy.
- Large animals are stunned and damaged, not killed. Kills: skilled 6 or more, first-timer 3 or more.
- No stretch over 90 s with nothing at stake. The walk 1,500 to 2,100 m (R99).

## 2. What a park must hold

| What | Needed | Label and where |
|---|---|---|
| Raptors awake within 48 m of the walk, the door's pair included | 22 to 34. Under 17 the first-timer loses under 3 of 100; under 22 the skilled player kills under 6; over 40, over 20 lost | *grid*, tables A to D |
| Packs | Pairs, as rule 12 has them. Threes: no more than 28 in reach; fours: no more than 22 | *grid*, table C |
| Spacing | Pairs about 48 m apart (4 cells of ground a pair). At 24 m apart, no more than 28 in reach | *grid*, table D |
| Distance from the walk | Within 48 m, one earshot. A pack farther off is never met, shot or called | *grid*, table E; rules 4 to 6 |
| Ground | The grid's packs sleep on unlit open ground beside the walk, where a raptor gives 1.5 s and sees 18 m | *grid*; 05 rule 2 |
| Large animals | Not varied: today's parks have 3 to 5 out, each by its pen's front, 0 to 12 m off | *built*; band.ts |
| Racks | (1.6 x awake - 6) / 12, rounded up, stations 96 m or more from the door: 3 for 22 awake, 4 for 34, 5 for 40 | *rule* |
| Rounds against raptors | 1.6 a raptor awake, 14 at least. Four racks and the rifle hold 54, so past 34 awake a raptor gets fewer | *rule* |
| The walk | 1,500 to 2,100 m. The band's middle is walk / 40: 38 to 52 raptors | R99; *rule* |

The count that matters is raptors in reach of the walk, not raptors owned. A park owning 30 on deep grounds whose
gates touch the walk holds 10 in reach and gets today's thin night (`node proxy.mjs`, row `late-30`). The same 30
beside the walk holds 30 in reach (row `late-30 beside`).

## 3. The band now: it holds back, it cannot add

Rule 12 without its two adding hands (core nine's brief, step 1) does two things. Its count is own + 0.3 x (middle -
own), with the middle one raptor per 40 m of walk. Over the count, the park's packs farthest from the walk sleep all
night. Rounds follow the raptors awake. *rule*: a pack sleeps only when own - 2 >= count, that is when the park owns
about 7 more than the middle: 45 to 60 raptors (door's pair aside) on a walk of 1,500 to 2,100 m. Below that every
raptor a park owns is awake, wherever it lives. *grid*: pairs placed 52 left 2 asleep, threes 52 left 3; nothing
else in the grid slept. So the band shapes nothing on a park of 20 to 40. It cannot add because the owner ruled so,
and it no longer pulls a thin park up: the night of a park with 6 raptors is a night with 6.

Two side effects, *rule*. Raptors awake but beyond reach still draw 1.6 rounds each, so a park whose grounds lie far
from the walk is a park with full racks and nothing to shoot (table E: the skilled player ends with 10 to 12 rounds,
target 4). And the band splits a pen's packs into pairs (`packMost` 2) where the cut counts a pen as packs of three
(`src/core/frontback/cut.ts`: `count: packs * FODDER.packSize`, 3): a raptor pen of two packs owns 6 by day and sends 4
by night.

## 4. Too few

Table A, *grid* and *sim* (`node calibrate.mjs`, rows `today`, `today+hit`, `owned`). In reach = awake within 48 m of
the walk. Lost = first nights lost of 100, pooled over six parks (lowest-highest park). Men = mean / median of parks.

| Run | In reach | Awake | Rounds | Sk lost | Sk rounds left | Sk kills | Ft lost | Ft men | Ft hits | Ft kills | Quiet s (sk / ft) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Today: rule 12 adds, every landing a man | 13 | 17 | 27 | 0.0 | 5 | 9 | 4.2 (0-8) | 1.58 / 1 | - | 9 | 122 / 143 |
| Today, with the player's own hit | 13 | 17 | 27 | 0.0 | 5 | 9 | 0.4 (0-3) | 0.22 / 0 | 1.7 | 9 | 122 / 140 |
| What today's parks own, own hit, adds nothing | 2 | 6 | 14 | 0.0 | 9 | 2 | 0.8 (0-5) | 0.12 / 0 | 1.0 | 4 | 197 / 281 |
| Pairs on open ground, 10 in reach | 10 | 10 | 16 | 0.0 | 8 | 4 | 0.4 (0-3) | 0.25 / 0 | 1.4 | 5 | 251 / 306 |
| Pairs, 16 in reach | 16 | 16 | 26 | 0.0 | 7 | 4 | 2.9 (0-5) | 0.40 / 0 | 1.8 | 6 | 254 / 252 |

Today's three reference parks own 4, 4 and 8 raptors out at night as the band reads them, and six-careful-60 none
(`facts.json`). Under the ruling their night is the door's pair and a walk with nothing in it: the skilled player
kills 2, the quiet stretch is 3 to 5 minutes, and nobody loses. Below 16 in reach the first-timer loses under 3 nights
of 100, the skilled player kills fewer than 6 and ends with 7 to 9 rounds. The *core* says the same of the band's own
counts: at pull 0.3 (05 section 9 item 13; `node tools/core-band.ts cost --ref --from 1 --to 60 --nights 50 --set
...`, then `sum`) the careful park was served 13 at the median (10 to 18), the optimiser 18, the follower 19, the
reference parks 18 to 20, and 88 of 180 parks lost fewer than 3 first nights of 100; at pull 0.5, served 22 to 25, 23
parks lost more than 20 and 27 fewer than 3. Quiet stretches grew from 133 to 201 s on the careful park.

## 5. Too many

Table B, *grid*, pairs 48 m apart within reach (rows `ground n<N> s2 near`). Ft dry: the first-timer's first nights in
which the rifle ran dry (05's target: half or more).

| In reach | Rounds | Sk lost | Sk men | Sk kills | Ft lost | Ft men | Ft hits | Ft dry | Quiet s (sk / ft) |
|---|---|---|---|---|---|---|---|---|---|
| 22 | 35 | 0.0 | 0.06 | 6 | 5.8 (0-23) | 0.75 / 0 | 2.5 | 50% | 170 / 240 |
| 28 | 45 | 0.4 | 0.14 | 6 | 12.9 (0-43) | 0.96 / 0 | 3.0 | 58% | 111 / 178 |
| 34 | 54 | 0.0 | 0.11 | 6 | 15.8 (0-55) | 1.34 / 0 | 3.7 | 71% | 107 / 171 |
| 38 (40 placed) | 54 | 0.4 | 0.12 | 7 | 20.8 (3-53) | 1.63 / 0 | 4.3 | 73% | 101 / 152 |
| 38 (46 placed) | 54 | 0.0 | 0.11 | 8 | 29.6 (5-50) | 1.79 / 1 | 4.7 | 78% | 101 / 151 |

Table C, *grid*: the first-timer's first nights lost of 100 by pack size (rows `s2`, `s3`, `s4 near`).

| In reach | Pairs | Threes | Fours |
|---|---|---|---|
| 16 | 2.9 | 4.2 | 5.0 |
| 22 | 5.8 | 10.8 | 16.3 |
| 28 | 12.9 | 18.8 | 24.2 |
| 34 | 15.8 | 23.8 | 34.2 |
| 40 | 20.8 | 34.2 | 40.4 |

Table D, *grid*: pairs 48 m apart against 24 m apart (rows `s2 near` and `s2 near tight`), first-timer lost of 100.

| In reach | 48 m apart | 24 m apart |
|---|---|---|
| 22 | 5.8 | 9.6 |
| 28 | 12.9 | 20.0 |
| 34 | 15.8 | 27.5 |
| 40 | 20.8 | 31.7 |

Table E, *grid*: the same raptors 50 to 100 m from the walk (rows `far`): 2 in reach (the door's pair) at every count
from 10 to 40; first-timer lost 0 to 3.3 of 100; the skilled player kills 0 to 2 and ends with 10 to 12 rounds.

Past about 34 in reach, more raptors buy lost nights and nothing else the targets ask for: the skilled player's kills
stay at 6 to 8, the quiet stretch at 97 to 107 s, and the racks are full (54 rounds) so each new raptor brings no
round. Packs of three or four reach 20 lost of 100 at 22 to 28 in reach: more raptors come at once, and only the
first of a pack stands in view for the longer window (rule 2). Pairs crowded 24 m apart reach it at 28, because a horn
or a broken truce calls every pack within 48 m (rules 4 and 6). 05 section 9 item 3 measured the same on the
band's own packs: in threes the follower first-timer lost 51 of 100 against 23. One park in six carries most of it:
six-follower-1 loses 43 to 55 of 100 at 28 to 34 in reach where the others lose 0 to 20. A park's ground decides as
much as its count; 05 section 9 found the same on 180 parks (a park's cost "is a property of its ground").

## 6. The player's own hit and the men-lost targets

Table A's first two rows: with the band as it is, the own hit takes the first-timer from 1.58 men lost (mean) and 4.2
lost nights of 100 to 0.22 and 0.4. *grid*: the first-timer takes 1.4 to 4.8 hits a night; most land on a player who
has mended. Men are then lost mainly on nights that go wrong (a dry rifle, a broken truce), so the median is 0 on
every row of pairs up to 40 in reach, and reaches 1 only where lost nights pass 20 of 100. By the median, the
first-timer's target of 1 or 2 men and its target of 20 lost nights or fewer are not met together on any row of the
grid played with the own hit. By the mean, 1 to 1.8 men falls at 29 to 40 in reach (pairs). The skilled player meets 0
or 1 men and 5 lost nights or fewer on every row. Whether the target means the median (the oracle's table) or the mean
is the owner's side's to say; `proxy.mjs` judges the median and prints both.

## 7. What the strangers said

Four strangers played the night at a real frame rate on build `80d13720` (before 05: relays, saves, 25 rounds, packs
of three; local-1 and local-2's rifle never fired, by the tool's fault). What bears on numbers and open ground:

- On the open ground between places: "Arrow led over long dark open grass toward a far "V" over a white light bar.
  40 s of running and the bar hardly grew." (`docs/play/night-local-1/notes.md:30`); "Long walk to the next chevron
  across open grass and a bush: a light bar on a far building that took ~60 s to reach" (`docs/play/night-local-2/notes.md:26`);
  "Open grass, palm trees, lamps with banners. A small white bar at the horizon ahead that never seems to get closer.
  Small dark animal in the grass once. Nothing attacks. I feel lost but the arrow keeps me going."
  (`docs/play/night-local-3/notes.md:15`); "Out in the park I ran in 4 to 10 s bursts with my eyes shut, in effect. Nothing
  ever caught me while I was running in the open." (`docs/play/night-local-4/README.md:57`).
- On range: "Close in, yes. At 2 to 10 m I could see the creature, turn onto it and kill it (067, 141.jpg). At 20 m,
  no." (`docs/play/night-local-4/README.md:53`). R135 has since mended the aim at 20 m.
- On rounds against raptors: "Ammo, badly. 25 rounds, empty by 11:00 the first night (the strip went all gray), then
  rifle.dry with three creatures in my face." (`docs/play/night-local-4/README.md:30`); "A raptor took two to five hits. I
  emptied all 25 rounds in about six minutes, four of them into the relay box by mistake." (`docs/play/night-local-3/README.md:32`).
- On a pack's size: "Four small raptors with glowing orange eyes stood in a ring in my face for most of a minute, then
  one leapt." (`docs/play/night-local-1/README.md:15`); "Three raptors came through the trees at relay 3. One reared up at my
  left with its claws out ("animal.tell"). I saw it rear and kept shooting another one. My shot killed that one, and
  at the same moment the one that had reared killed me." (`docs/play/night-local-3/README.md:22`).
- On packs that let you pass: "Two pairs of pale green eyes low in the dark at 3:00 (`019.jpg`). They just happened,
  and they let me pass." (`docs/play/night-local-1/README.md:61`); "Purple pairs of eye-marks watching from the dark at the
  horizon, all night. They just happened." (`docs/play/night-local-3/README.md:45`).

## 8. What nobody has measured

- **The night has never been played on a park with packs on open ground**: not in the core, not by a stranger. The
  grid's open ground is today's parks' empty cells, its packs placed by a rule of mine (calibrate.mjs, `own`). Core
  nine is remaking the three test parks as late parks now; the oracle's first table on them is the first measure.
- No night has been played without the band's added raptors, in the core or by hand.
- The player's own hit is not built. The grid's version is mine: the next landing within 60 s of the last, and before
  a station, spends a man.
- Large animals stunned, not killed, is not built or simulated. The grid's large animals are today's parks'.
- A lit safari track through a ground (06 section 4) is not in the grid: its packs sleep on unlit ground.
- The sim and the core disagree. On today's night the core's first-timer lost 1 of 20 first nights on every row where
  the sim had 5 to 24 of 100, and with 05's switches on lost 11 and 15 of 20 on two parks where the sim had 7 and 18
  (`round-3/after-verb.md`). Gameplay found the sim reads every pack on the way as met where the night's bot never
  sees many (`asks/ready.md`, 01:31Z). Read every *grid* number as an ordering, good to about a factor of two.
- No row of the grid meets the 90 s quiet stretch: 97 s at the best, 150 s for the first-timer. Today's rule 12 met it
  nowhere either (122 to 143 s, table A). Raptors in reach shorten it; nothing measured here closes it.

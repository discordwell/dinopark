# Where the map's night's minutes go

The way lane, round three, steps 2 and 3. Tool: `node tools/way-nights.ts --who <profile> --seeds <seeds> --rows`, the
three scripted map readers (`MAP_READERS`: first-timer, skilled, slow) on compact, sprawling and exposed, played to the
end by the rules alone. No screen and no real-time agent play was used for any number here.

## How a second is counted

Every second from the checkpoint's end is put in the first of these that holds (`WAY_MEASURE` in
`src/core/data/mapNight.ts`; `WayRow.split` in `tools/way-nights.ts`):

1. **fight**: within 3 s of a shot, a dry press, a hurt, a hit, a grab, a growl, a windup, a leap or a charge.
2. **held**: a job's lever is being held.
3. **map**: the map is up (standing, or walking with it up).
4. **toward**: walking, and the walk to some ring not yet crossed got shorter by 0.3 of the metres walked.
5. **rack**: walking, no ring got nearer, and the walk to the nearest rack with rounds got shorter by as much.
6. **wrong**: walking, and the walk to every ring left got longer by as much.
7. **sideways**: any other walking second.
8. **rest**: standing with the map down, inside, or held by a moment of the night.

**shortest** is the walk between the places the player went, in its own order (the post, each ring found or crossed,
the radio, the gate), at a walk (3 m/s). That is the night's length if nothing else cost time.

## The table: mean minutes a night

| Run | Player | Nights | Night | toward | rack | wrong | sideways | map | fight | held | rest | shortest |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| before (round two's rules and reader) | first-timer | 9 | 29.5 | 17.9 | - | 0.7 | 4.0 | 4.2 | 1.4 | 0.2 | 0.6 | 13.3 |
| before | skilled | 9 | 34.8 | 24.8 | - | 0.9 | 2.4 | 5.2 | 0.8 | 0.3 | 0.1 | 15.6 |
| before | slow | 9 | 34.0 | 22.1 | - | 0.9 | 2.1 | 6.5 | 1.4 | 0.2 | 0.3 | 14.1 |
| before, reader mended | first-timer | 9 | 32.7 | 19.3 | - | 1.9 | 3.9 | 4.7 | 1.7 | 0.2 | 0.5 | 13.0 |
| before, reader mended | skilled | 9 | 35.5 | 24.4 | - | 1.1 | 2.9 | 5.3 | 0.7 | 0.3 | 0.4 | 13.3 |
| before, reader mended | slow | 9 | 36.7 | 23.6 | - | 1.5 | 1.7 | 7.1 | 1.7 | 0.3 | 0.4 | 13.2 |
| **after** | first-timer | 18 | **16.6** | 10.4 | 0.4 | 0.3 | 1.6 | 2.3 | 0.9 | 0.2 | 0.3 | 8.5 |
| **after** | skilled | 18 | **20.5** | 12.8 | 1.4 | 0.7 | 1.4 | 3.1 | 0.5 | 0.2 | 0.1 | 8.4 |
| **after** | slow | 18 | **24.4** | 14.1 | 1.9 | 0.5 | 1.0 | 4.8 | 1.2 | 0.2 | 0.3 | 8.2 |

The before runs use seeds 1 to 3. They had no rack column yet, so rack trips are inside toward, wrong and sideways
there. The after run is at 81703ae8 (control comes back facing wide of the pair, round three's step 1) with seeds 1 to 6,
and all 54 of its nights end (`--check`). Lost nights a night after: first-timer 0.28, skilled 0, slow 0.33; men lost a
night: 2.22, 0.06, 2.11.

"Reader mended" is e067b773. The scripted reader dropped its belief and its chosen job on every step that answered
before its map reading. It then knew where it stood without reading, and turned for another job. On exposed seed 4,
the skilled reader walked 631 m toward a job 208 m away. The mend makes the scripted nights a little longer and more
honest. It changes nothing in the game.

Per park after (night minutes, mean of 6): first-timer 13.8 / 17.6 / 18.4, skilled 24.4 / 19.9 / 17.2, slow 24.0 /
27.1 / 21.9 (compact / sprawling / exposed). Per night: the first-timer is inside 15 to 25 minutes on 12 of 18 nights
(6 under, none over); the skilled player on 14 of 18 (2 under, 2 over); the slow player on 9 of 18 (8 over). The
first-timer on compact is under the band, at 13.8.

## What is the map's cost and what is distance

- **Distance is most of it.** Before, the shortest walk between the places alone was 13.0 to 15.6 minutes. That was
  over half the 15-to-25 band before anything else was counted. The night rang every job (5 or 6), and walking toward
  a ring took 17.9 to 24.8 minutes.
- **The map's own cost is the smaller part.** With the map up: 4.2 to 6.5 minutes before (12 to 19% of the night) and
  2.3 to 4.8 after (14 to 20%). This is the reading in the dark (8.8 s per 100 m walked; 20 s after a run). It scales
  with the metres walked, so it fell with the distance and kept its share. Wrong and sideways walking is also partly
  the map's cost, because the player walks on a circle, not a dot. It was 2.8 to 5.8 minutes before and 1.5 to 2.1
  after.
- **The rest is the scripted players, not the map.** Toward is still about 1.3 to 1.6 times the shortest walk. The
  causes are the night's slower ground, the restarts after a lost night (the first-timer and slow player lose 0.2 to
  0.7 a night), and rack trips. On compact seed 2, the skilled player walked 1959 m to reach a job 338 m away. Its
  belief stayed within 1 to 3 m the whole time, but it left the way for rounds. The gameplay lane's rack-on-the-way
  (R172 (3), not on main yet) should shorten this.

## The lever that moved, and what it bought

| Lever | Before | After | Undo |
|---|---|---|---|
| `MAP_LIE.rung`: how many jobs the lockdown rings, and how far apart they are | every job (5 or 6) | the jobs least out of the way from the airstrip's radio to the town's gate, added one at a time while the walk radio, jobs, gate stays within 1300 m; at least 2 | `rung: null` |

What it gives on today's parks: 3 jobs on compact and exposed, 4 on sprawling. Over 63 parks: 2 jobs on 5, 3 on 36,
4 on 21, 5 on 1. The shortest walk fell from 13.0 to 15.6 minutes to 8.2 to 8.5. The night fell from 29.5 to 34.8
minutes (32.7 to 36.7 with the mended reader) to 16.6 to 24.4. The jobs that are not rung still stand as levers, but
they open nothing (`level.doorRelays` under the map's night).

A fixed count was tried first, with the mended reader and 6 seeds. Three jobs put the first-timer at 15.0 minutes
(median 13.0, 10 of 18 nights under 15). Four jobs put the first-timer at 25.6 and the skilled player at 25.9. On
compact, four jobs make the walk 1790 m against 820 m for three. A metre budget follows the park, and a count does not.

The other levers were not moved: how fast the circle tightens in the dark and after a run, what a lit sign settles,
and where the all-night lamps stand. The map's cost already kept its share. Moving those levers would also move R183's
reading shares, which this round must keep.

## R183's shares after

`node tools/way-reads.ts --who <w> --seeds 1,2,3,4,5,6` at the gate's head. These are the forked readings from the
loosest circle with a hunter within 60 m that end before they are done (hurt, let go on a growl, or knocked down):

Measured at 81703ae8.

| Readings | Open: ended early | Fence at the back: ended early |
|---|---|---|
| first-timer, hunter within 60 m | 13% (26 of 196) | 2% (1 of 52) |
| slow, within 60 m | 11% (91 of 828) | 2% (1 of 60) |
| skilled, within 60 m | 4% (14 of 343) | 3% (1 of 29) |
| all three, within 60 m | 10% (131 of 1367) | 2% (3 of 141) |
| all three, the pair within 30 m | 32% (97 of 300) | 7% (2 of 29) |

Round two (all jobs, at 527d2f6a) had 16% and 7% within 60 m, and 47% and 27% within 30 m. The bearings did not
change, and the readings are the same decision as before. With the pair within 30 m, R183 (4)'s targets hold: at least
one in four in the open, and under one in ten with a fence at the back. Over every reading within 60 m, the open share
is below one in four, as it was in round two. That share fell from 16% because the rung jobs lie on the way from the
airstrip to the gate, so fewer readings start with a pack close by. There are 1367 open forks now against 1764 before.

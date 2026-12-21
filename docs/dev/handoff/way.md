# Handoff: way (the map's night's rules)

Written by the way lane at the end of its third round, 2026-12-20. The lane owns the rules of the map's night
(`&way=map` on the test door): the held map's circle and fan, the rings, the lie (the airstrip's wrecks and radio,
the lockdown, the town's locked gate), the jobs the gate waits for, the lamps that burn all night, and the scripted
map readers that measure it.

## Goal

The owner's night: you come out of the tunnel at a checkpoint with a pistol and a paper map that does not show where
you are. The map rings the airstrip and the town. The ride out is wrecked and the radio says why. The town's gate is
locked down. The sensors (today's jobs stand in for them) are ringed. Pull them and leave by the town's gate. His
words are in `docs/owner-notes.md` ("The way out is the town", "Jeeps, tamed mounts, blood and the growl"). The
design is `docs/design/08-finding-your-way-out.md`. The rulings are R173 to R191 in
`docs/design/03-rulings-from-the-owner.md`.

## Branch and head

`lane/way`, head named in the lane's last line of `asks/ready.md` on `coordinator/state`. Everything on main up to
`a05b14fb` is published. Round three's commits (listed below) were asked for the gate at the end of the round.

## Where the code is

- `src/core/breach/mapNight.ts`: `withWay` lays the level (`wayLevelOf`, `jobsRung`, `mendApproaches`, the lamps,
  `backAtTheCheckpoint`), `stepLie` runs the lie, `stepBearings` and `drawnBearings` are the circle and the fan.
- `src/core/data/mapNight.ts`: every number, each with its undo (`BEARINGS`, `MAP_LIE`, `CHECKPOINT`, `RADIO`,
  `LOCKDOWN`, `WAY_MEASURE`).
- `src/core/breach/wayLamps.ts`: the walk lamps that burn all night, and the lamp at each ringed job.
- `src/core/breach/wayApproach.ts`: no place reached only round the back (`approaches`, `mendApproaches`),
  and `leavings` (what stops a straight walk from the post).
- `src/core/scripted/mapReader.ts` (what a reader believes and walks to) and `breachBot.ts` (`BotMind.way`).
- `src/core/view/wayView.ts`: what the rules hand the picture (`WayView`, `MapNightView`).

## What is done, and how you know

- **Control comes back facing out** past the booth's front, wide of the night's animals (`CHECKPOINT.face`).
  `tools/way-facing.test.ts`; `node tools/way-leave.ts` says 0 of 63 parks face something.
- **The night's length.** `MAP_LIE.rung`: the lockdown rings only the jobs least out of the way while the tour from
  the radio through them to the gate stays within 1300 m (never fewer than 2). Measured by
  `node tools/way-nights.ts --seeds 1,2,3,4,5,6 --check` (scripted readers, 54 nights, all end): at the lane's
  last head (job lamps and main's rack changes in) first-timer 15.4 min, skilled 16.3, slow 17.4 (means of the three
  parks); at `81703ae8`, before those, 16.6, 20.5, 24.4; before the rung 29.5, 34.0, 34.8. Where the minutes go is
  in `docs/design/round-8/map-minutes.md` (its tables are at `81703ae8`).
- **No pocket.** `tools/way-pockets.ts` and its test: every place walked to from the post walks back to every
  ring, on 63 parks.
- **The lie turns with a sound and his words (R191 (2)).** An untried radio calls by itself at the lockdown's
  moment: a `radio` event from its place and his line in `WayView.answer`. The radio in reach shows E.
  `src/core/breach/lie.test.ts`.
- **A ring's job can be seen from its ring (Addendum 33 item 1, R191 (1), choice (b)).** Each job the gate waits
  for keeps the walk lamp nearest its box burning all night (`MAP_LIE.jobLamps`). From at least 95% of the open
  ground within 50 m of the box (the ring as the paper draws it), a lamp within 30 m of the box is in sight.
  `src/core/breach/jobLamps.test.ts`. Choice (a), a ring no wider than sight (30 m), was not made: the ring is
  the picture's (`pencilPlace`, 16 sheet pixels at about 6 m a pixel), and the rings were already centred on the
  job's box.
- **The morning's card** under the map's night says "You got out through the town's gate." (mine, not his).

## What is half done or not done

- **Item 10, the oval and the fan.** Ruled and done on 2026-12-20 (R198, the coordinating session's): the error is
  carried from raise to raise (`Bearings.off`, `turn`; `BEARINGS.wander`). What this item said before that: `drawnBearings` draws a fresh error each time the
  bearings loosen (it is seeded by `bearings.grewAt`), so each raise of the map after walking shows a new oval and
  a fan that may lie on the other side. At the loosest fan (90 degrees each side) the middle line can swing by up
  to 144 degrees with no turn. Turns 25 to 45 degrees off a narrowed fan are the design (the truth lies 0.25 to
  0.8 of the half angle off the middle line, R174). A fix keeps the error's side and angle across small loosenings.
  That changes R174's picture, so it waits for a ruling.
- **Item 8, the fan across deep water.** The fan is the way you face, never a route. The paper leaves out rails,
  barriers and walls (look's paper, now no lane's). `node tools/way-leave.ts`: 18 of 126 straight lines from the
  post to a first ring meet water, 8 within 30 m.
- **Item 13, the picnic table in the helicopter** is the walk's dressing: `walkNight` never sees the way's
  frame entities (booth, wrecks, gate). On sprawling a parasol stands 1.1 m from wreck 0's middle. Look's code.
- **The way's things have no colliders**: done on 2026-12-20 (R199): `WAY_BODIES`, `src/core/breach/wayBodies.ts`.
- **The opening door from `ParkState.bunkerDoor`** and **`AnimalTickInput.helpless`**: neither was on main in
  round three.
- **On sprawling the town's gate stands among a viewing platform's legs** (the cell outside the visitor centre's
  door holds view 39).

## The next three steps

1. Replay the three step-mode nights (`docs/play/night-step-11` to `-13`, their `steps.txt`) on the head with the
   job lamps and the radio's call, then let his side play them again (R191's order).
2. A ruling on the fan's re-drawn error (item 10), then keep its side across loosenings.
3. Colliders for the booth, the wrecks and the gate, and the walk's dressing kept clear of them.

## Learned, and written nowhere else

- The scripted night numbers move with the bot. A fix to `breachBot.ts` `nextMind` (it dropped `BotMind.way`)
  changed every reader's walk. Measure before and after any change there.
- The whole suite on the rented workers fails on time limits at load 20 and above. Run it under the shared lock on
  the coordinating machine.
- `fieldTo` keys its memo on the goal to the centimetre. The play lane measured the first-timer several times
  slower since fields are warmed between calls (its guess, not measured, is a goal that moves each tick).

## The picture's half of R194 to R199 (look round thirty-two, 2026-12-20)

What the rules hand the picture is now drawn (`docs/dev/handoff/look.md`, round thirty-two): the names by the two first
rings and at the places (the airfield's board on the rules' posts, the town's on its gate), "Radio:" and "You:" before
the said lines, the paper's fences from the park as built (`MapNightView.blocks`, a new field the view computes in
`src/core/view/paperBlocks.ts`; the wrecks never drawn), and the bank rail on the water's edge. The rules were not
changed. `tools/words.test.ts` plays the map's night on each test park (`watchNight(..., 'map')`), about 30 s.

## The fix round: R200 and R201 (2026-12-20)

A cold check of R194 to R199 found the town's path still failed: on sprawling the gate counted as seen side-on 41 m out
with only an end wall in view, and at the gate the radio spoke at once and crossed an airfield the player never saw.

- **R200 (ruling G).** The gate is found only when its name on the lintel reads from the front (`gateNameInView` in
  `wayBodies.ts`, `PLACE_SIGNS.gateName`: within 30 m, at most 60 degrees off square-on, both ends of the name in the
  frame, held half a second) or on standing at it (`atTheGate`, park side). Found, it brings the lockdown's moment at once:
  the character's line and the job rings, no radio, no cross. The radio is the airfield's alone; told at the gate, it
  brings only its words and the cross there. `inView` is now the wrecks' alone. Tests: `seen.test.ts`, `lie.test.ts`.
- **R201 (ruling H).** On the paper a printed name stands clear of your circle and fan (`bearingInk` in the kit's
  `pencil.ts`, `printName` and `drawPencil` in `mapFace.ts`); look's page says how.
- **Measured** (`tools/play/batch.ts --policy=firstTimer --way=map`, three parks, seeds 1 to 10): 30 of 30 nights turn and
  end, as before. Compact and exposed (airfield first) did not move. Sprawling (town first): turned at a median 1.59
  minutes (1.12 before), the longest 3.94 (seed 8: the reader came round the gate's back, which finds nothing now, and
  stood there twice believing it had arrived); the reader was not changed.
- **Not done.** On sprawling a station's 24 m cell stands square in front of the gate, and a player in that cell counts as
  inside a refuge, where no sight finds anything (R195's rule): walking straight up to the gate there finds it only on
  reaching it. The name is read in the rules from two points (its ends); a lamp's banner the rules do not know can hide a
  word (seen in step mode from the right wing of sprawling's gate: "TOWN" read, "GATE" half behind a banner).


## Map night round three, rules half: R202 to R206 (2026-12-21)

Three step-mode players on 127fec71 (`docs/play/night-step-31` to `-33`) named the goal, reached the nearer place and
took the twist; then none reached an ending: none could say what a sensor looks like, the rings were wider than sight,
the gate on exposed was circled from behind, their own mark could not be read, and "Press M" showed with the map up.
The rulings are R202 to R206 (the coordinating session's). This round did the rules; the picture stage comes after it.

- **R202 (I), the sensors named and signed.** `sensorSigns` lays a sign behind each rung job's box (`PLACE_SIGNS
  .sensorInside`: its posts inside the case's back face, so nothing new stops a walk; facing the box's front; colliders
  from `signPosts`), inside `withWay` only.
  `WayView.signs` carries `place: 'sensor'`, `job`, `lit` (a sensor's from the lockdown's moment; the others always)
  and `faces` (the yaws of the faces that carry the words: four for a board, the lintel's two for the town);
  each job's ring carries `name: 'Sensor'` and stands at its sign. A lit sensor sign settles the circle (`signNear`'s
  `sensorsNamed`). `src/core/breach/sensorSigns.test.ts`.
- **R203 (J), rings no wider than sight.** `PLACE_SIGNS.ringMetres` (30) goes to the picture as
  `MapNightView.rings[].radius` in site cells; every ring is at its sign. `src/core/breach/ringSight.ts` measures a ring
  (`node tools/way-rings.ts [--rows] [--metres=50]`); `src/core/testing/wayRings.ts` holds floors over the reference
  and built parks. Fixed by class: four-faced boards (`boardFaces`), the town's name on the lintel's back
  (`gateNameBack`), the airfield's sign 12 m out (`airfieldOut`). Medians read from, before / after: airfield 19% /
  86%, town 14% / 58%, sensor 25% / 100%. Not fixed: careful 46 (a station in the gate's cell, 0%), and the town's ring
  beside its gate, where the gate is in sight but its name edge-on.
- **R204 (K).** Nothing for the rules: the picture places names against the rings only.
- **R205 (L), the mark goes with you.** Replayed nights 31, 32 and 33 with the bearings recorded: between raises the
  mark moved with the player (the "did not move" of night 31 is the drawing: a long fan tail, a small circle); walking
  with the map up it stood still on night 33 because a loose circle closing carried its middle back, and setting off
  from a read it jumped to the walking tightest; night 32's "jitter" on a 32 s walk with it up was not in the rules (the
  middle went on 2 to 3 m a second with the walk), but the loose ring redrawn as it closed and the fan's line swinging
  as it narrowed. `BEARINGS.walkingUp`: loosen to the walking tightest as a walk loosens, close by no
  more than 0.5 m a metre walked. `tools/play/bearings.ts` now measures both (walking 2 s with it up, the middle went
  0.93 / 0.28 of your metres before, median / 10th, and 0.98 / 0.72 after). The fan's half angle saturates (57 to 90
  degrees from minute 3 of night 31): turns with the map down widen it faster than 2 s raises in the dark narrow it. Not
  changed (08's numbers); the picture must still tell a 90 degree fan from the circle.
- **R206 (M), M brings the map up.** Control comes back with the map down; `handsTheMapUp` and `handedUp` are gone;
  `MapNightView.pressM` (from control's return to the first raise) is when the key line may show, `lesson` the first
  raise's. `src/game/app/mapKey.test.ts`.

Measured on the scripted first-timer (`tools/play/batch.ts --policy=firstTimer --places=compact,sprawling,exposed
--seeds=1-10 --way=map`): 30 of 30 nights turn the first plan and 30 of 30 end, before and after; the mean night 13.88
minutes before, 14.15 after. One night moved far: compact seed 6, 11.7 to 22.9 minutes, because a raise beside job 0's
sign at the airfield, just after the lockdown, settled the circle (R202) and the reader's walk then went another way and
wandered (with the sensor's settle switched off it is 11.3). The reader was not changed.

What the picture stage must do: draw each ring at `radius`; draw the sensor's board (the airfield's board and letters,
the word on four faces, a second board crossing the first on the same posts, dark until `lit`) and the airfield's
board on four faces; the town's name on the lintel's back; names that do not move (R204); a mark that no ring looks
like, the same in the margin's key, no old strokes, its fan readable at 90 degrees (R205); the key line from `pressM`
only, his line on both, the scene's paper lowered as control returns (R206).

The picture half (look's page has it whole): each sensor's sign is the airfield's board raised over its box into its mast's
empty slot, dark until lit; boards cross on their posts with each word split at the middle; the town's name is on the
lintel's back; each ring is as wide on the paper as on the ground; names are placed by the rings alone and your mark is
drawn over them; your mark is a shaded circle and a solid band in a blue of its own, the margin's key the same; his line
and the key line show while `pressM`, his line and the margin on the first raise, and the scene's paper is seen going down
as control returns (`pressM` now waits for it: `paperGoingDown` in `wayView.ts`). The rings' and signs' numbers are the rules' (`PLACE_SIGNS`); nothing in this half changes a rule.
For the rules side to know: the words check now glimpses each test park once control is back and the paper down
(`waitingAtTheDoor` in `tools/nightEye.ts`), since the scripted players raise the map on the first tick and never see
the key line; a pen's viewing platform beside a job's box hides half its board from the box's front (the box faces the
platform), which `ringSight` does not count (the platform's deck stops no sight in the rules).

## Map night round four, signs and paper: R208 to R211 (2026-12-21, branch `home/map-night-3`)

A cold check of round three: crossing boards garbled the word from moderate angles, the town's gate showed a grey slab
from its ends, awnings and the like hid a sensor's board, the player's mark vanished under a ring's cross and on the
river, names jumped at the lockdown and plates could not be told apart where rings sit together. Rulings R208 to R211
(the coordinating session's). The rules half:

- **R208 (O), one closed box.** `signFaces` models a board sign as a square box (`PLACE_SIGNS.board`, `boardHalf`): four
  faces, each the whole word, its words `boardHalf` out. The town's name has four faces (`gateNameFaces`: lintel front
  and back, each end wall, `gateEnd`). Sight to words passes over low things that stop sight where the rising ray is
  already above them (`clearToWords`: a station's jeep and crate, a wreck), as the raised boxes do on screen. The
  airfield's box keeps clear of buildings (careful 68). A sensor within 16 m of the airfield's sign is `beside` (its box
  low). `beforeTheGatesName` and `gateClearOutlines` say where nothing of the gate's own dressing stands.
- **R209 (P), the gate from whichever side.** `gateNameInView` reads any of the four faces
  (`PLACE_SIGNS.gateFoundFromEverySide`); still no radio and no cross at the gate.
- **R211 (R).** `MapNightView.places`: every place the night will ring by name, drawn or not.
- **The measure.** `tools/way-rings.ts` now reads the whole word (middle and both ends) on every face, the gate's ends
  included; `ringPoints` is exported. Read from, least / median over the 63 parks: town 0.82 / 0.87 (0.40 / 0.58
  before; careful 46 no longer let through), airfield 0.42 / 0.78, sensor 0.63 / 0.97. R203's crossing boards on the same
  measure: airfield 0.07 / 0.82, sensor 0.60 / 1.00. Floors (`wayRings.ts`, 4 m steps): town 0.75, airfield 0.35,
  sensor 0.55. `tools/sign-height.ts` measures what is drawn round the boards by height; the heights came from it.
- **The first-timer** (`tools/play/batch.ts`, three parks, ten seeds): 30 of 30 turn and 30 of 30 end, as before; mean
  14.36 minutes (14.15). Sprawling's gate is found side-on by its end's name (turn median 1.12 minutes, 1.59 before);
  seed 5 grew 5.8 minutes: found 41 m east of the gate, the reader then took the west sensors first and crossed the park
  for the last (its route, not a sign).

## Fences and the town's gate open: R213 and R214 (2026-12-21, branch `home/fences`)

Night-step-41 and -43 ended pressed against a ground's fence they could not see; night-step-42 stood 4.1 minutes at the
open town's gate taking it for shut. The rulings are R213 and R214 (the coordinating session's).

- **The measure.** `src/core/testing/headlong.ts`: a walker that heads for a ringed place by its bearing with the game's
  own walk and turns along the face that stops it, knowing nothing of the gates; `held` is the longest time without
  getting 3 m nearer. `node tools/way-held.ts [--before] [--rows]` runs it over the 63 way parks; the test
  (`headlong.test.ts`) reproduces both traps on the night before R214 and holds a 60 s floor at a ground's fence from
  every ground cell of the three test parks. Longest hold at a ground's
  fence, before / after: compact 295 / 16 s, sprawling 292 / 11, exposed 292 / 32; over the 63 parks, walks from inside a
  ground held there a minute or more 4031 / 380. Held a minute or more by anything: 5377 / 1974 (now water, buildings and
  stations; the walker turns no corner).
- **A ground's way out (R214).** `groundWaysOut` in `wayApproach.ts`: a gate where a walker inside comes to rest on its way
  to each ringed place, only where open ground lies either side (`WAY_APPROACH.waysOut`).
- **The town's gate (R214).** `gateWay.ts`: its way (gap and 14 m both sides, `TOWN_GATE.way`) keeps clear of what the night
  lays, and a viewing platform in it is not built (`WayLevel.cleared`). Open, its leaves go from sight and two lamps light
  it (`TOWN_GATE.open`). Walked into while locked: the `blocked` event's `locked`, "the town's gate: locked fast".
  `node tools/way-gate.ts`: 54 of 63 clear.
- **The way out is the whole gap (R214).** The open gate's leaves keep their body, undrawn; `outAtTheGate` now ends the
  night anywhere across the gap (`TOWN_GATE.gap`), not only within 4 m of its middle.
- **For whoever changes the animals.** The new gates (470 on the 63 way parks: compact 11, sprawling 7, exposed 8) are
  gaps in the walking grid too, under the map's night only, so animals path through them.
- **Not done.** Of the walks still held at a ground's fence most press one with water behind it (no gate can stand there).
  The held paper does not show the new gates: a gate is about one of its pixels, a 16 m gap was tried and could not be
  seen, and nothing reads `MapNightView.ways`. On 6 built parks a pen's fence runs across the town gate's front 12 m out,
  on 4 a burning walk lamp's post stands 5.4 m off it on its middle line, and careful 46's station stands in its cell.

## Map night round six, the stations and the sight to a word (2026-12-21, branch `home/left-6`)

- **R217, the counter.** `NIGHT_BODIES.counter`, id `stationBody:<cell>#counter`. The hut's footprint is solid to the
  walking grid (`hutFootprints`, `buildNavGrid`'s `solids`), not to a walker. Anything that asks the grid about a point in
  a hut (a station's middle is one) must go through `nextPoint` or `costFrom`, which start at its door (`outOfHut`,
  `doorstepOf`); a field's goal there ends 3.5 m in front of it (`goalCell`). Today's night has the counter too.
- **R218, the sight to a word.** `clearToWords` also stops at what is drawn overhead (`overhead.ts`), read from the
  colliders (`view:<id>:leg:`, `body:table:`, `groundFence:`): if those ids or the ground fences' art change, change it
  there. The town's gate is found by the same sight. Read from, least / median over the 63 parks: the town's name 0.73 / 0.86 (0.82 / 0.87 as it was counted), the airfield's 0.42 / 0.77 (as before), a sensor's 0.63 / 0.92 (0.63 / 0.97). Careful 36 and
  56 are named (`RING_CHECK.behindAPlatform`).
- **The first-timer**, three parks, ten seeds: the map's night 30 of 30 end, in 13.77 minutes on average, 45 hurts, 5 men lost; the plain night 30 of 30 end, in 13.54 minutes, 97 hurts, 32 men lost, 2 deaths.

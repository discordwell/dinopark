# Handoff: look (the first-person picture of the night)

Written by the look lane at the end of its last run, round thirty-one, 2026-12-20.

## Goal

The night is played in first person; this lane owns what the player sees: the held paper map and its pencil, the
hands and guns, the HUD (faces, brass, the lesson's plate, key pictures), lamps and the red at the screen's edge.
Its rule is that each thing on screen is either explained by the game or plainly a thing of the place.

The owner's words it serves, in `docs/owner-notes.md`: "The map, the air, and the coward's way out, 2026-12-19"
(the held isometric map), "How the game teaches, 2026-12-19", "How agents play, the map key, running costs,
2026-12-20" (the M key's words), and "Jeeps, tamed mounts, blood and the growl, 2026-12-19" (red is blood).

## Branch and head

`lane/look`, head at the commit that adds this page (one commit past `8167565f`, docs only). Not on main; asked for
the gate, not yet gated. Main is merged in it as of `e13eb966`.

## Done, and how you know

- Step 2, the map's teaching (`c5f34f5e`, `97df8b57`, `2cd0e0db`): the lesson's plate prints his line and, on its
  own bold line, `LESSON.key`; the plate sits under the faces row; a man's scene with the map up hangs the night
  sheet; out of the door the handed paper is a real raise in the rules (a press lowers it). Tests:
  `src/game/fp/lesson.test.ts`, `heldMap.test.ts`, `mapKey.test.ts`.
- Step 5 (`b22f2684`, `e6539b75`, `4a5e3e60`, `b671612e`): no board on the map shelter; the radio on a crate with
  its E just over it; a pencil aeroplane and house by the airfield's and town's rings (`pencilOrder.test.ts`); every
  water-to-land edge in deep blue (`MAP_FACE.shore`).
- Step 6 (`e6001b91`, `46d6f4ca`): the held pistol and glove toned after the kit's paper lift; held p95 under the
  brightest animal's body (113) on aim, dry, fire and walk (`tools/look/luma.ts --diff`).
- Addendum 33: item 7 (`f69ee356`, the again line), item 2 (`7d9e103f`, the radio's answer in the plate), items 1/3
  in part (`93c925de`: each job keeps its beacon's mast and lamp, no badge, `BEACON_PLAIN`; `mapNight.test.ts`
  counts a badged beacon only), items 9/11 at the door (`3ba019c9`: the first press of M after the checkpoint's
  scene, at any moment, changes what is drawn; the actors' `it.fails` turned `it` in `src/game/app/mapKey.test.ts`).
- Step 3, the red wash off today's night (merged from `look/red-off` once the growl was published):
  `RED_WASH.today` false, `docs/play/HOW.md` 681 words, `screenMarks.ts` takes a `wash` argument so `hud.test.ts`
  still proves the wash when on.
- Step 4, the blind pass (nothing built): 36 places, three sheets, 108 pictures read in one shuffled order by
  `tools/look/map-read.ts` and scored by `map-score.ts`. Metres off, median/worst, ten seconds in: today's sheet
  20/45, today's plus range rings 21/47, the plan view 16/25 (degrees 7/119, 7/119, 3/21). The trial sheets are on
  branches `look/trial-scale` and `look/trial-plan`. The plan view stays out until the owner answers (R174).
- The whole suite at `8167565f`: `npx vitest run --maxWorkers=6`: 346 files, 2793 passed, 7 skipped, none failed.
  At `3ba019c9` (only a test file differs): `pnpm build` ok, `node tools/save-check.ts` all checks passed,
  `pnpm check:opening` exit 0. Earlier runs on a loaded worker failed `testDoor.test.ts` on its 30 s limit alone.
- `tools/play/look.test.ts` belongs to the play lane; look edited it so its claw and glow counts follow `RED_WASH`.

## Half done

- Item 9's presses deep in the night that did nothing (`docs/play/night-step-11/steps.txt` line 552, a 12-tick M
  while walking near a rail): not replayed; the door's fault above is mended, this one may be another.
- A stranger's dark-red ball filling the view (`docs/play/nights-b/frames/n3-025` on branch `lane/proofpb`): not
  identified; it needs a saved state at that frame and `tools/look/what-is.ts`.

## Next three steps

1. R191 (1) whole: the job's lamp seen from anywhere inside its ring as drawn (about 50 m all round, past the
   30 m fog); way adds a check over the built parks once it is on main.
2. Item 8: rails, barriers and walls on the paper; then replay item 9's line 552 with gameplay.
3. R191 (5): both guns on screen, the one not in hand dimmed.

## Brief, asks, and what is written nowhere else

Brief: the coordinator's `lane-look31-brief`. Open asks: way (the lockdown carrying the radio's lines; colliders
for the booth, wrecks and gate, footprints sent), art (look-alike huts, barriers, blank signpost boards, the
shield's cross), gameplay (the rules' frame half-width: 4:3, 33 degrees).

- `tools/look/far.ts` joins its out dir to the repo root: give it a relative path.
- `tools/look/keys-frames.ts` takes the map's night's key moments, the radio answering included; `pistol-frames.ts`
  takes each frame with and without the held pieces for `luma.ts --diff`.
- The blind pass: `map-read.ts` per sheet, then shuffle the sheets' pictures together and read them without the
  truth; the player is the centre of the pencil's circle, not the fan's narrow end.
- A full suite on a loaded worker takes about 50 minutes; `testDoor.test.ts` can time out there and pass alone.

## Round thirty-two: the map's night's picture (2026-12-20, branch `home/map-night`)

The picture's half of rulings R194 to R199 (the coordinating session's), after three step-mode players
(`docs/play/night-step-21` to `-23`) found no goal on the map's night. Each item was seen on the real screen in step
mode (`hand.ts --step`, frames kept with the session that ran the round, not in the repository).

- **Names on the paper (R194).** A ring with `MapNightView.rings[].name` has the name printed by it on a paper plate in
  the map's ink (`PENCIL.name`, `printName` in `mapFace.ts`), over, under or beside its ring, whichever covers none of the
  other rings and not your circle; the aeroplane and house drawings come back only when `PLACE_SIGNS.names` is null.
  Every cross is drawn over every ring (a job's ring at the lockdown hid the airfield's cross).
- **Names at the places (R194).** `prop.sign.place`, a board on the rules' two posts with the name on both faces, and two
  boards on the town gate's lintel (`gate.containment`), the name carried as the entity's variant
  (`src/core/view/placeName.ts`). Letters are the lintel's metal masters (`lettering`, now with a stroke in metres), lit
  and held through the fog by `tile.interlock`. Read from 30 m head on (exposed), 20 m both faces, 10 m.
  `tile.counterSign` letters went grey at 30 m, and letters 2 mm off the board sank into it at 20 m.
- **Who speaks (R196, R197).** The plate writes `SAID_BY` ("Radio:", "You:") before each said line (`saidOf` is now
  `src/core/view/said.ts`). A said line during the lesson goes under the lesson: a first raise while the radio spoke hid
  his words.
- **The margin's mark.** "about here" and "facing about so" draw the paper's own mark with the kit's `pencilBearing`
  (ring alone; ring and fan), at the paper's projection and pressure, in the inks as the held paper prints them
  (`LESSON_MARGIN`). The kit's `pencilMargin` scraps are unused.
- **What stops a walk on the paper (R199).** `MapNightView.blocks` (`src/core/view/paperBlocks.ts`): fences with their
  gates, glass, buildings' walls, the site's edge, the booth, the town's gate, from the park as built (every pen held,
  every ground shut), printed in `MAP_FACE.block`. Never the wrecks: the owner's map is "the park in a pristine state".
- **The water's edge (R199).** `BANK_RAIL.out` 0.4 to 0.16: the rail's water face is the edge, so a walk stops at the
  rail, not inside it. A rail at the stop line is under the eye and out of the frame; it is seen on the way in (2 m).
- **Words.** `tools/words.test.ts` now plays the map's night on each test park and judges its words
  (`MAP_NIGHT_WORDS_JUDGED`); its pictures and rows are not in the check yet.
- **Frames again.** Build, `node tools/look/map-night-states.ts --calm` (the build empties `dist/look-states`), serve
  `dist/` with `vite preview`, then in `hand.ts --step`: `op=goto&u=?state=look-states/map-night-<park>-<moment>.json`, a
  click, a step. Moments: `out`, `sign-30|20|10`, `sign-back-*`, `gate-*`, `apron` (walk 2 s, wait 8 s: the radio, the
  cross, then the line and the rings), `radio`, `water*`.

Not done: no cold player has seen this; the 30 m reading is head on, and from a steep angle or behind a lamp post the
airfield's name does not read; the town's name from inside the gate's 10 m is above the frame; the map's night's
pictures are not judged by the words check; the names on the paper move when a ring is drawn beside them.

## The fix round: R201, a name never covers your mark (2026-12-20, branch `home/map-night`)

Standing at the airfield's sign facing east, "Airfield" stood over the fan (the cold check's frame 203 against 205).
`printName` now takes your mark's lead (`bearingInk`, worked out from the same strokes `pencilBearing` draws) and, of its
four places, takes one clear of it by `PENCIL.name.markClear` before it weighs the other rings; where none is clear,
`drawPencil` draws your mark again over the plate. Seen in step mode at compact's airfield, the map held through a full
turn: the name moves over, beside or under the ring and never covers the fan. Its cost: a plate may now stand over part
of a job's ring where the place clear of both was taken by the fan (sprawling, after the gate's moment).
`tools/look/map-night-states.ts` has three new moments: `gate-side` (41 m side-on to the gate, where the cold check
stood), `gate-told-apron` (the apron after the gate's moment) and `sign-near` (3 m before the airfield's sign).


## Map night round three, the picture: R202 to R206 (2026-12-21, branch `home/map-night-3`)

After three step-mode players on 127fec71 (`docs/play/night-step-31` to `-33`) could not say what a sensor looks like,
stood inside rings with nothing in sight, could not tell their own mark from the rings, and saw the key line with the map
up. The rules half is in way's page. Each item below was seen on the real screen in step mode; the frames are kept with
the session that ran the round, not in the repository.

- **SENSOR at each sensor (R202).** `prop.sign.place` for each sensor sign, the airfield's board and letters, its board
  raised over its box into the slot the job's mast leaves (`BOARD.overBoxY`, 4.1 to 6.3 m: over the lens, under the upper
  mast), dark with no letters until `WayView.signs[].lit`. The variant carries how a sign stands past its letters
  (`placeVariant(name, { dark, overBox })`, `placeSign`). A banner post keeps 9 m off every place's sign (one 3.6 m out
  stood over a sensor's middle letters). From 20 m on eight sides of six sensors: the whole word in 36 views of 48.
  What still hides it: a pen's viewing platform beside the box, from its front (the box's front faces the platform).
- **Four faces, the lintel's back (R203).** A second board crosses the first on the same posts; each word is split at the
  board's middle (`BOARD.gap`) so the crossing board stands in the gap, and from between two faces the halves meet at the
  corner and read as one word; the boards' ends are capped in ink (an edge-on lit stroke read as a stop, AIRF.IELD). The
  town's name is on the lintel's back as well. AIRFIELD read at 45, 90, 135 and 180 degrees off its front, TOWN GATE from
  behind at 20 and 30 m, on the three parks.
- **Rings as wide as the ground (R203).** `pencilRing`: the hand's lap and cross stretched to the ground circle at
  `MapNightView.rings[].radius` (30 m: 12.5 by 6.2 sheet pixels; a sheet pixel is about 4.3 screen pixels), in a finer
  lead (`RING`). "Sensor" is printed by each job's ring.
- **Names that stay (R204).** `namePlace` takes the first of over, under, either side and the four corners that covers no
  other ring (each kept `PENCIL.name.apart` off; a ring within `same` pixels is the same place: compact's first sensor on
  the airfield's apron), no name printed before it and neither of the hands' grips (`PENCIL.name.grips`: a name at the
  sheet's edge was under the right hand); nothing of your mark. `printName` prints it there. Your mark is drawn again over
  every plate, clipped to it. Six names on sprawling stood at the same pixels on three raises from three places.
- **Your mark (R205).** `pencilBearing` in a ballpoint blue of its own (`#6398e9`, which the night print shows as
  `#2050d0`; the lead printed a navy next to the rings' black): the circle shaded with strokes inside one firm edge, the
  paper between them, at least 3 sheet pixels across its half height; the fan a solid band 1.5 pixels out from that edge,
  4 (90 degrees) to 6 (narrow) deep, never under 4 across its far end; one pass, nothing twice. The circle goes under the
  rings and the band over them (facing a place near you the band lay under its ring). The margin's two drawings are the
  same (`LESSON_MARGIN.printed` the new blue as printed, `fanReach` 6). On a 30 s walk with the map up (compact, from the
  checkpoint) the mark's blue went on 2 screen pixels a second and nothing stayed behind.
- **The key line (R206).** `pressMHtml` (his line and the key line) while `pressM`; `lessonHtml` (his line and the
  margin, no key line) on the first raise. The scene's paper goes down over half a second as control returns
  (`paperGoingDown`, its rise played back, the pistol's `lower` played back), entity `held:map:down`; `pressM` waits until
  it is down (shown from the first tick, the line stood under a paper still all but up).
- **Frames again.** `node tools/look/map-night-states.ts --calm` now also writes `<park>-door` (the door's tick, before any
  raise) and, after the gate's moment, `<park>-sensor-<job>-edge` (2 m inside its ring, in front of its face) and
  `-10`, and `<park>-sensor-<job>-dark-10` before the lockdown. A state's bearings can be set by hand in its JSON
  (`breach.mapNight.bearings`) to stage the mark at any size; a raise within 5 m of a named thing settles it.
- **The site's edge.** Not changed: it carries the guest rail along every land cell (`siteEdge`, round twelve; seen in
  night-step-31's frames at the west edge). Night-step-33's "invisible wall ... with trees beyond" at minute 10 was 41 m
  from the edge, against a forest cell's trunks (`trunk:511:1`, 1.7 m off at the nearest recorded row).

Not done: no cold player has seen this round. Names are placed again when the rings change: at the lockdown a ring drawn
beside a first name moves it (on the test parks "Town gate" on compact, "Airfield" on exposed, both on sprawling); one on
the same spot does not. The paper is busy on sprawling (six names). A sensor's board is half hidden from in front of a pen's
viewing platform. Whether every tree trunk's collider has its trunk drawn was not checked.

## Map night round four, signs and paper: R208 to R211 (2026-12-21, branch `home/map-night-3`)

After a cold check of round three (crossing boards garbled the word, the gate's ends were blank, the mark vanished at a
sign and on the river, names jumped at the lockdown, plates could not be told apart where rings sit together). Each item
was seen on the real screen in step mode; the frames are kept with the session that ran the round.

- **One closed box (R208).** `prop.sign.place` is a square box on its two posts, as wide on each side as its word
  (`boardHalf`), the word lit whole on all four sides; the airfield's at 7 m, a sensor's at 6.5 m, compact's first
  sensor (beside the airfield's) low at 3.3 m (`PLACE_SIGNS.board.y`, the variant's `beside`). The heights came from
  `tools/sign-height.ts`. The gate carries TOWN over GATE on each end wall (`endPlate`). No walk lamp, banner post or
  walk's life before the gate's names (`gateClearOutlines`, `nightLife`'s keep-out in `SceneryView.life`, `bannerPosts`' keep-out).
- **Shot at every ring of the three test parks, 16 directions, 26 m and 12 m out, the words aimed 8 degrees over the
  middle:** the whole word reads at game size in 187 of 245 shots at 26 m (part of it in 45, none in 13) and 214 of 251 at
  12 m (16, 21). What stands in the way: at 26 m a banner post or a palm's trunk near you, a feeding deck's frame, and a
  kiosk, a station or a sunshade right beside you (none of them has a body in the rules yet); at 12 m a feeding deck's
  roof over you, the four spots beside the gate's end walls (its names edge-on), compact's low SENSOR box in your face on
  its near side, and on sprawling a feeding deck that stands on the gate's own spot.
- **Your mark (R210).** The circle's edge has the paper halo the band had (`MARK.ringHalo`), and the whole mark is drawn
  after the rings, the crosses and the plates; a plate's words it lies over are printed again over it with a 1-pixel
  paper edge (`reprintLetters`). Seen: on the river at the first raise on compact and exposed (a white rim on the river's
  blue), settled 1.5 m from a lit sensor sign's back on compact (over the airfield's crossed ring and the sensor's),
  compact and exposed, and staged over a Sensor plate (every letter reads, the mark's ring round them).
- **Names for the night (R211).** `namePlaces` against `MapNightView.places`: each plate's edge on its ring's lead, or
  tied by a short stroke; compact's airfield ring drawn at 0.6 inside the first sensor's (`nestedRings`), its plate
  outside the outer ring and tied in. Seen: Airfield and Town gate at the same pixels before and after the lockdown on
  the three parks; exposed's Town gate over its ring and the neighbouring sensor's plate under its own.

Not done: at a sign the settled mark is about as big as a ring and covers the ring and its cross (the place's plate
stays beside it). Compact's nested pair prints as one thick ring at the paper's size; the plates touch and tie into it
from either side. On compact's near side, 12 m from the airfield's sign, the low SENSOR box stands at eye level.

## Map night round five, the paper and the signs (2026-12-21, branch `home/map-night-5`)

After the cold check of round four. Each item was seen on the real screen in step mode at game size; the frames are kept
with the session that ran the round.

- **No plate printed cut.** The held face prints at 186.9 by 118.6 of the night print's pixels; the 192 by 122 sheet lost
  four rows and six columns to the nearest sampling (sprawling's west Sensor printed "Sanenr"). `MAP_FACE.sheet` is now
  186 by 118 (`heldMap.test.ts`, `src/testing/heldSheet.ts`). A plate never lies on another plate or under a grip
  (`farTies`); `namesOnTheParks.test.ts` checks every plate over the 63 way parks.
- **Two places on one spot** are two rings side by side, 1.6 of a ring's half width apart (`sideBySide`), not nested.
- **Your mark over a plate** is a light wash of its ink (`MARK_TINT`) inside its own edge, the words whole in the map's
  ink over it (`markOverPlate`); **over a ring** the ring's lead and its cross are drawn again inside the mark.
- **Two signs within reach** (`besideMetres`): the airfield's box goes onto the nearest sensor's mast, over its box at
  9 m (compact); a sensor's box by the town's gate stands at 9 m (four built parks). `signShape.test.ts` measures every pair.
- **The metal letters' I** is one upright (`lettering.test.ts`): at a slant its bars printed on one side, a J.

Not done: on crowded built parks a plate still stands within the 2-pixel margin round another ring (24 to 44 of the 63
parks' plates, measured with 5 to 6 pixels a letter); it never lies on another plate or under a grip.

## Fences seen, gates lit (R213, R214; 2026-12-21, branch `home/fences`)

- **A fence from where it stops you (R213).** A pen's and a ground's wire fence draw their wire in the light you carry
  (`RAIL_CAP.wire`, `createFenceWire` in `src/game/scene/railCap.ts`): a diamond mesh (an electric pen's strands) from the
  ground to the pale cap, which now stands at the fence's top band, 2.45 m (`RAIL_CAP.tops`). Seen in step mode where
  night-step-41 and -43 stood (`node tools/look/fence-states.ts --calm`): mesh filling the frame, 10 m back a fence as
  tall as it is.
- **A ground's gate (R214)** stands two 3.6 m posts with a pale lamp on each, dimmed by the fog past 10 m (`RAIL_CAP.gatePost`, `gatePosts`).
- **The town's gate open (R214).** gate.containment open draws no leaves, lights two lamps under its lintel (in
  `MOVING_LIGHTS`), and carries the lintel's signal glass on each end wall (`TOWN_GATE.open`).
- **The walk's rail (R213)** stops no walk and was drawn as the park's edge is, which does: under the map's night each bay
  lies torn down between its posts (`WALK_RAIL`, the art of `NIGHT_RAIL.torn`), so the one torn rail that marked where an
  animal got out no longer stands out there. `gone` and `standing` are the other two settings.
- **The bump (R213)** is the thing's own sound and words (`BUMP.as`; the rows in `src/soundpage/night.ts`).

## Map night round six, the stations, the hands and the signs (2026-12-21, branch `home/left-6`)

After the cold check of round five and `night-step-41` to `-43`. Rulings R216 to R218; each item was seen on the real
screen in step mode, the frames kept with the session that ran the round.

- **A station's windows say rounds (R216).** `station.security` variant 100 + n: n of 0 draws every window dark, near
  (`brassRack`, `frosted`) and far (`frontage.ts` `SHUT`); eaves, shield, door and lamp stay lit. Nothing new on the sheet.
- **The hands (R218).** `PISTOL_HELD.restDrop`; `createArming` plays on a change of gun, never after the map.
- **The HUD (R218).** A said line is low while the map is down (`.lesson.low`); a row of rounds starts with `gunMark`, its
  spent rounds grey rounds (`SPENT`).
- **Box signs (R218).** `wordCells` lays the letters, an I in half a place; the box and the rules' faces are unchanged.
- **The lawn (R218).** `ground.park` at night is `GROUND_TILES` squares a side. One quad drew over what stood on it at
  some places and not 0.16 m away; no large flat quad should be laid under the eye at night.

Not done: a pen's own fence can hide a word and is not counted; from behind a feeding deck a sensor's word is still
hidden (counted now); no cold player has seen this round.

## The way out's last moment, its card, and breath (R222 to R224; 2026-12-22, branch `home/way-out`)

After `night-step-51` to `-53`, all three out on foot. Each item was seen on the real screen in step mode; the frames are
kept with the session that ran the round.

- **The gate shuts behind you (R222).** `src/core/breach/gateLeave.ts` runs the last 3.3 or 4 seconds from
  `BreachState.leaving`; `WayView.leaving` carries the leaves. `gate.containment`'s two leaves are its variants `GATE_LEAF`,
  drawn as two entities (`way:gate:leaf:-1|1`) that slide, while the gate keeps its open pose for its lamps. The mouse does
  not turn the look meanwhile (`betweenTicks`). `fx.dust` was tried at the slam and the blow and left out: up close at
  night its puffs read as a heap of rocks. Moments: `node tools/look/gate-leave-states.ts`, then hold W.
- **The card (R223).** `cards.ending.town`; `panel`'s `front` draws over the shore and leaves out the right palm.
- **Breath (R224).** `FirstPersonView.breathing` is one clock for the sound (`winded.ts`) and the hands (`heave.ts`, on the
  eye group after the flinch). The camera never moves for it.
- **A letter's lines (the builder).** A title or sentence too wide for the sheet is set smaller as it is drawn
  (`LETTER_LINES`, `fittedSize` in `fbScreen.ts`), measured with the fonts the machine has; one that fits keeps its size.
  `node tools/look/letters.ts` shows every party's letter at 1280 by 720 and 1920 by 1080.

Not done: no cold player has met any of it, and nobody has listened to the gate or the breath with ears, only through the
table. At 6.5 m out the shut gate fills the frame, so its name is above it.

## What you look at tells the truth (R225 to R227; 2026-12-22, branch `home/look-7`)

After `night-step-51` to `-53` and the cold check of candidate 84. `node tools/look/truth-states.ts` stages every place below.

- **Words over the map (R225).** `lineLow` and `paperUp` in `hud.ts`: low only with no map in the frame.
- **Far looks (R226).** `selectFrontage` draws the near building and its far faces together from 14 m until the near one is
  lost in the fog; the faces' own pixels come in by `FAR_FRONT` against the print's 4x4 threshold (`bayer`). A quarter over a
  vertex's `paint.w` means "a station's own wall, cuts the fog" (`cutsTheFog`): read kinds with `Math.floor`. `SHUT` paints
  a station dark but for its shield; `WALL` is the shelter's walls by rule, not from the sheet.
- **The ground past 34 m (R226).** `air` in `illumination.ts` in place of `horizon` for the sky pass and every fogged
  surface, night.ts's too. A thing drawn past the far plane needs nothing of its own to stand on it.
- **Lights by variant.** An asset's lights take the variant drawn (`Fixtures`, `assetLights`): the empty station, the deck with
  no boom. `createMovingLights` keys on it, so a rack taken puts its station's lamps out.
- **Red (R227).** No fence, pen gate or deck carries a red light or the `fence` mark; the kit still has the mark (`signals.ts`).
- **Before a name (R227).** `WALK_LAMP.bare`, `noBoomAt`; `tools/way-rings.ts --lamps [--banners]` measures what a lamp hides.

- **A ground's fence (R227)** has two rails at its top by night where it had a solid band; `OVERHEAD.groundFence.rails` are them.

Not done: from right under a feeding deck a sensor's word is hidden by its floor. A trunk or a post 30 to 34 m off prints as mist over a far building behind it (night-step-52's 480.jpg, a pale strip down the shelter).
The far ground has no test but the frames.
## The keepers' way down and their room (2026-12-22, branch `home/room-art`)

Seen at `?park=compact&attack=door&way=map&room=1`, and in every zone of `&rooms=1` (home/rooms is merged in). The grey
stand-ins are gone. Every piece was looked at on the built page from fixed places by `tools/look/room-frames.ts`
(`--only words`, `--zone 1` for a zone of the night of rooms, `--signalled 0,2`, `--states` for step mode, `--art a=b` to
stand one asset in another's place), and the way in and out was walked by hand in step mode.

- **Two sets, chosen on the screen.** The design model and the builder each made the hatch, the tunnel and the all-clear for the
  same places; both were photographed at 1, 4 and 12 m. The hatch is the design model's (`zone.hatch`: massive, its window legible).
  The tunnel, its lamp, the ladder's foot and the all-clear are the builder's (`keeper.*`: signs that read, light, a machine
  whose rest, work and end differ from across the room), and from the design model's machine comes the red strip that goes as the
  words light. The rest of the room followed in the second hand, on `src/assets/looks/brochure/keeper.ts`. The gate (`gate.wicket`)
  and the mast (now with the siren's horns; variant 1 its lamp dark) are the design model's of 2026-12-20.
- **Where each piece stands** is `src/core/view/roomPieces.ts` (`ART` names them) for one room; a park with several calls it
  once a zone. The furniture's places are `src/core/breach/roomFurniture.ts` with `FURNITURE` in `src/core/data/roomArt.ts`: one
  rule for any room, clear of every mouth and of the all-clear, and the walk below goes round it (`ROOM.furnished`).
- **Light.** Under the ground the night's colour inks are kept (not the opening's paper print) and only the lamps down there
  light it (`NightFrame.below`, `ROOM_ART.light`): sodium in the tunnels, a wide amber shade in the hall, white in the
  treatment bay. `dyed` lets a coloured lamp's light take a surface's own colour; it is 0 outside, so the night above
  prints as it did. Nothing on the ground is drawn from below.
- **The all-clear** (`keeper.clear`). *At rest*: ALL CLEAR stands dark on a red strip over a model of the town's gate as the
  player saw it, TOWN GATE on its lintel, its leaves shut and barred by red bolts, one for each keeper room; the wall round it is red.
  *Being worked*: the crank goes round under your hand (three and a half turns), your room's bolt draws apart, and letter by letter
  the red goes and the words light; let go, it runs back. *Done*: no red; ALL CLEAR lit whole, the wall white; your bolt is gone,
  and with the last one drawn the little gate has swung open on the road and the town's lit windows.
- **The ladder.** Under `&room=1` the eye climbs and comes down it (`ladderEye`, `ROOM_ART.climb`): E from below takes it to the
  lid's window, which shows grass and rain or the head of what stands there, `watched`'s animal by kind. `&rooms=1` has its own way under the lid.
- **The hand** goes round with the wheel and the crank (`fp.hands`' `turn`, `ROOM_ART.grip`); on the ladder both hands are its own and the gun is out of the frame.
- **The doors** (`roomDoors.ts`) stand open for you and swing to behind you, by where you stand alone; `roomDoor` is their event.
- **Heard** (`KEEPER_SOUND`, `roomMoments`): the doors, the steel walk of a tunnel underfoot (`stepOn`'s `grille`), water, the bay's
  monitor and its sleeper's breath; the prototype's crank winds home/rooms' siren, heard at the machine and not from the mast over your head.
- **Cost** (compact, 288 x 180, draws / triangles, the grey room before and this one after): the ladder's foot 49 / 16.9k and
  6 / 3.0k; mid tunnel 104 / 24.4k and 41 / 16.3k; the room from its corners 104 to 160 / 25.7k to 31.9k and 55 to 63 / 19.7k to 23.4k;
  the all-clear from 12 m 53 / 24.0k and 28 / 8.1k; the hatch at 4 m 34 / 17.1k and 36 / 21.3k. Below is cheaper than it was, because the
  surface is no longer drawn from under it.

Not done: the dart rack stands behind a shut mesh (variant 1 is open), because no rule gives darts yet; the older `zone.floor`, `zone.wall`,
`zone.panel`, `zone.mouth`, `zone.bay`, `zone.rack` and `zone.ladder` are drawn only by `look-rooms.html`; no cold player has seen the room.

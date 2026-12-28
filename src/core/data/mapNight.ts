/**
 * The map's night (R173 to R175; docs/design/08-finding-your-way-out.md sections 2 to 4): its one table of constants.
 * Every number here is marked with whose it is: [his side's start] is 08's (the owner's side's filling, "a start to
 * tune"); [guess] is this lane's, where 08 gives none. Each says its undo. Read only under `BreachState.way` 'map'.
 */

/**
 * 08 section 2.3, the circle and the fan. [his side's start] for every number in the table and the sentence under it:
 *
 * |                  | Loosest | Tightest, walking | Tightest, standing | Loosest to tightest, standing |
 * | Circle (radius)  | 60 m    | 12 m              | 3 m                | 5 s                           |
 * | Fan (half angle) | 90°     | 30°               | 8°                 | 5 s                           |
 *
 * "With the map down, the circle grows by 1 m for each 8 m walked and the fan by 10° for each quarter turn; a run, a hit
 * or a grab loosens both at four times that rate." "Standing within 5 m of a thing whose name is on the map ... makes the
 * circle tight the moment the map is raised."
 */
export const BEARINGS = {
  loosest: { circleMetres: 60, fanDegrees: 90 },
  tightestWalking: { circleMetres: 12, fanDegrees: 30 },
  tightestStanding: { circleMetres: 3, fanDegrees: 8 },
  /**
   * Loosest to tightest, standing, with the map up, under a working lamp; walking it closes as fast, to the walking tightest.
   * R183 (2), the owner's side's ruling on the first measured nights: 10 s, not 08's 5 (in the dark, by `darkRate`, twice
   * that). Tuned toward R183 (4) by tools/way-reads.ts over 6 seeds (the readings forked from the loosest circle with a
   * hunter within 60 m that end before they are done, in the open / with a fence at the back, all three readers on the
   * three parks): 10 s 10% / 3% (1854 and 205 forks), 15 s 14% / 12% (1849, 209). Longer readings bring the open share up
   * slowly and the fence's past one in ten; within 30 m of the hunter the open share is 39% at 10 s. Kept at R183's 10:
   * the fence half holds, and no time reaches the open half (most hunters within 60 m never come during a reading).
   * Undo: 5.
   */
  tightenSeconds: 10,
  /**
   * R182 (4), 08 section 2.6 (his side's research, "inferred there"): in the dark the circle and the fan close at this
   * share of the speed under a working lamp (a lit walk cell, `litAt`). Undo: 1 (as fast everywhere).
   */
  darkRate: 0.5,
  /** With the map down: the circle grows 1 m for each `metresWalked` m walked (R183 (3): 4, not 08's 8. Undo: 8)... */
  metresWalked: 4,
  circleGrowsMetres: 1,
  /** ...and the fan 10 degrees for each quarter turn (90 degrees of yaw turned, either way). */
  quarterTurnDegrees: 90,
  fanGrowsDegrees: 10,
  /** On a road between two areas the fan opens no wider than this: the road says which way he faces (R375). */
  onRoadDegrees: 16,
  /** R386: and off that road, on the island's sheet, no wider than this. */
  offRoadDegrees: 34,
  /** A run, a hit or a grab loosens both at this many times the rate. */
  shakenRate: 4,
  /**
   * [guess] How long a hit or a grab (a man's scene) shakes you: walking and turning loosen at `shakenRate` for this
   * long after it. 08 gives a rate and no time; a hit is a moment. Undo: 0 (a hit does not loosen).
   */
  shakenSeconds: 10,
  /**
   * R183 (1): under the map's night a warning no longer knocks the map down (R81); the growl of R182 is the warning and the
   * player lets go. Only a hurt (anything that lands on you: a hurt, a man's scene) drops it. Undo: true (R81 as on today's
   * night, a warning near knocks it down, and a hurt does not).
   */
  warningKnocks: false,
  /** "A sign settles it": within this many metres of a named thing (WayLevel.named). */
  signMetres: 5,
  /**
   * [guess] R174: "The true place is inside the circle and not at its centre, and the true facing inside the fan and not
   * on its middle line." The truth lies between `truthLeast` and `truthMost` of the radius (and of the half angle) from
   * the middle. Undo: 0 and 0 (the circle centred on the truth, which 08 calls "a dot with decoration").
   */
  truthLeast: 0.25,
  truthMost: 0.8,
  /** 152 (playtest far-5: "off by about 60 degrees"): the fan's middle line lies off the true facing as if the fan were never wider than this, degrees to each side: rough at its loosest, and at most `truthMost` of it wrong. */
  facingOffDegrees: 45,
  /**
   * The coordinating session's ruling E (2026-12-20, R198): raising the map never by itself moves the circle or the fan.
   * Where the truth lies inside them (its share of the radius and the bearing from the middle; its share of the fan's
   * half angle, on one side or the other) is carried from raise to raise: it does not change while the map is up or
   * while you stand, so the middle closes on the truth as the circle tightens and the fan's line closes on your facing as
   * it narrows; it wanders only as the circle and fan grow, with metres walked and turns made with the map down (four
   * times as far on a run or shaken, as they grow). Each step is a random walk whose spread grows as the square root of
   * what was done: about `anglePerRootMetre` radians of the bearing and `sharePerRootMetre` of the share for each root
   * metre (after a 2 m step unseen the middle of a 36 m circle moves about 0.7 m; after 80 m the bearing has wandered
   * about 15 degrees, over a night's 2 km about 75), and `turnPerRootQuarter` of the fan's share for each root quarter
   * turn (about 2.5 degrees of a 30 degree fan for a quarter turn); the shares stay between truthLeast and truthMost (the fan's crosses from
   * one side to the other only while it is down and turning). Before it each loosening drew a fresh error: three step-mode
   * players saw the circle and the fan jump at each raise (way.md item 10; tools/play/bearings.ts measured a median 11.8 m
   * jump of the middle after walking under a metre). [guess] all three. Undo: none (R174's fresh draw at each loosening
   * is the code before 2026-12-20).
   */
  wander: { anglePerRootMetre: 0.05, sharePerRootMetre: 0.02, turnPerRootQuarter: 0.15 },
  /**
   * The coordinating session's ruling L (2026-12-21, R205): walking with the map up, the mark goes with you. Three
   * step-mode players (night-step-31 to -33) walked with it up and saw it stand still or jitter. Replayed, two causes: the
   * first step of a walk set the circle and the fan at once to the walking tightest (a circle closed to 3 m standing went
   * to 12 m in one tick, its middle out by up to 7 m and the fan's line by up to 18 degrees), and a loose circle closing
   * while you walk carried its middle back toward you, so with the error ahead of you it stood still (in the dark it
   * closes 2.9 m a second and its middle, at up to 0.8 of the radius off you, went back 2.3 m a second against your 3).
   * Now tighter than the walking tightest they loosen to it as a walk loosens them, and looser, the circle closes by no
   * more than `closesPerMetre` for each metre walked, so its middle goes on at least 1 - truthMost * closesPerMetre of
   * your pace. [guess] Undo: null (the walking tightest at once; closing at the reading's rate).
   */
  walkingUp: { closesPerMetre: 0.5 } as { readonly closesPerMetre: number } | null,
} as const

/**
 * R175 (1), 08 section 3.2: the checkpoint's scene. First person, no cut; control is held from the moment the bite's
 * scene has played (today's moment the rifle came to your hands, `armedAt` in src/core/breach/opening.ts) for `seconds`;
 * the hands take the pistol at `pistolAt` and the map at `mapAt`. From the door's shutting to the scene's end you do not
 * walk: nobody leaves the tunnel without the pistol and the map. The three are the accepted art's clips (art/checkpoint
 * c50660c6, docs/art/looks/brochure.md "One eye through both pickups"): `takePistol` 1.5 s, its grip at 0.5 s; then
 * `takeMap` 1.5 s, its grip 0.6 s in; after the walk to the counter. Undo: `seconds` 0 (the pistol and the map at today's
 * moment, no scene).
 */
export const CHECKPOINT = {
  /**
   * Actors' ask (asks/way.md 23:44Z, lane/actors 6c28835d): the eye walks round the booth's front to its counter before
   * the first grip, at about a walk's pace, so the clips' times stand after it: `pistolAt` = walk + 0.5, `mapAt` = walk +
   * 2.1, `seconds` = walk + 3. [guess] actors' 2.0. Undo: 0 (and 3, 0.5, 2.1).
   */
  walkSeconds: 2,
  seconds: 5,
  pistolAt: 2.5,
  mapAt: 4.1,
  /** Of these, from the pistol's grip until the hands are free for the map (the rest of `takePistol`): what loading the revolver takes the place of (R271, guardPostTimes). */
  freeAfterSeconds: 1,
  /**
   * Actors' ask (asks/way.md 23:44Z (2)): control comes back where the hands are, at the booth's counter looking in
   * (`back`, plan metres as `desk`; the yaw `level.opening.outward` + PI), so the view need not ease the eye 4.4 m round the
   * booth while you already have control. Undo: null (you stay where you stood, looking where you looked).
   */
  back: { u: 3.66, v: -2.95 } as { readonly u: number; readonly v: number } | null,
  /**
   * The brief of round three, step 1 (the way lane's frame 005 of round two: control came back facing the booth's back
   * wall, and the first walk went into it): at `back` you face open ground, toward the nearer ring (straight metres, as
   * the paper shows them): of the yaws `stepDegrees` apart within `mostDegrees` of the booth's front (so the booth is
   * beside or behind, never ahead), the one nearest the ring's bearing from which a walk of `clearSeconds` at
   * PLAYER.walk meets nothing that stops you (no wall, fence, water); none clear, the one that walks farthest. The steps
   * keep it a way to face, not a bearing: it is within `stepDegrees / 2` of the ring only when that way is open. And that
   * walk passes no animal of the night nearer than `pairMetres` where some clear way does (the way lane's step-mode night
   * on exposed, .audit/w3/hand/005 to 019: facing the nearer ring faced the feeding pair 24 m out, the first walk met it
   * at 18 s and both came). [guess] all four. Undo: null (looking in, at the counter, as actors asked at 23:44Z); pairMetres 0.
   */
  face: { mostDegrees: 60, stepDegrees: 15, clearSeconds: 5, pairMetres: 15 } as { readonly mostDegrees: number; readonly stepDegrees: number; readonly clearSeconds: number; readonly pairMetres: number } | null,
  /**
   * Where the checkpoint's booth stands (its base centre) in the opening's plan (src/core/data/opening.ts: `u` metres to
   * the right of a person walking in, `v` metres in from the door, negative outside): the accepted art's "each tunnel
   * door's base centre + [4, 0, 1.5], aligned with its +Z exit" (brochure.md "Placement and ownership"), which keeps the
   * doorway and the counter's approach clear. Undo: any point outside the door.
   */
  desk: { u: 4, v: -1.5 },
} as const

/**
 * 08 section 3.3, R175 (2): the pistol, and the rifle found. The owner, 2026-12-19 23:10Z: "I think that you have to find
 * a rifle at a weapon station. You get a pistol along with a map because there's a little guard post outside and in the
 * cutscene you pick both of them up." On today's parks a weapon station is a station with a rack (R175 (2)); the rifle
 * beside a man who died for the player (R175 (2), 08's first default) went with his answer.
 */
export const PISTOL = {
  /** "The night starts with a pistol and few rounds: 7" [his side's start]. Undo: AMMO.doorRifle (the rifle, 6 of 12). */
  rounds: 7,
  /** [guess] It holds what it starts with: a full magazine. Undo: 12 (as the rifle). */
  holds: 7,
  /**
   * R179 (1): "a rack's rounds are the rifle's, not the pistol's": a weapon station's rack gives the rifle with the rack's
   * rounds (AMMO.doorRifle.holds at most; what it has no room for stays in the rack), and the pistol is holstered with what
   * it held. Undo: false (a rack fills the pistol to `holds`, and no rifle is found).
   */
  rackGivesRifle: true,
} as const

/**
 * R175 (3), R178, 08 section 4: the first objective, and what is true.
 */
export const MAP_LIE = {
  /**
   * [guess] With MAP_LIE.seen null, the wrecks are found on coming within this many metres of the pad's middle with
   * nothing walled between (the night's fog is black by about 30 m); the town's gate was too, before R200. Undo: any
   * number; 0 never finds them.
   */
  findMetres: 30,
  /**
   * The coordinating session's ruling B (2026-12-20, R195): passing near without seeing is not finding. The airstrip's
   * first objective turns when a wreck has been seen, or when you have reached the radio (within PLAYER.useRangeMetres);
   * the town's gate when its name has been read from its front for as long (R200, PLACE_SIGNS.gateName), or you stand at
   * it (within MAP_LIE.gateReachMetres of WayLevel.town.at, on its park side). Seen: some point of it (each wall
   * end of its body, WAY_BODIES, and its middle) inside the frame (half NIGHT_PRINT.fovDegrees either side of your look,
   * the narrowest frame a window shows), no farther than `metres` (the fog's reach: NIGHT_PRINT.far is 34 m and the fog
   * is black by about 30), nothing but itself walled between, for `holdSeconds` together. A step-mode player on
   * sprawling (night-step-22) passed within 30 m of the pad walking past it and the objective turned with no wreck seen.
   * [guess] both numbers. Undo: null (the wrecks found on coming within `findMetres` of the pad's middle, nothing walled
   * between, as before 2026-12-20; the gate as R200 has it, held for no time).
   */
  seen: { metres: 30, holdSeconds: 0.5 } as { readonly metres: number; readonly holdSeconds: number } | null,
  /**
   * [guess] Addendum 33 item 1, R191 (1) (b): each job the gate waits for keeps the walk lamp nearest its box burning all
   * night (wayLamps.ts jobLamps), as the cut's walk lamps burn, so the ring's job shows past the fog. Undo: false.
   */
  jobLamps: true as boolean,
  /**
   * [guess] R178 (2), R196 (the coordinating session's ruling C, 2026-12-20): an untried radio calls by itself this long
   * after the wrecks are found, and its answer, his line, crosses the airstrip's ring. The lockdown's moment comes as the
   * radio's answer ends, pressed or not, so his words and the character's never stand on the screen together. R200
   * (ruling G): the radio is the airfield's alone; the town's gate found shut brings the lockdown's moment at once, with no
   * radio and no cross. Undo: 0 (the radio calls with the wrecks).
   */
  lockdownAfterSeconds: 8,
  /** Standing at a gate that is still shut he tells himself again what holds it, not oftener than this (playtest day-3, 2026-12-26). */
  gateStillSeconds: 90,
  /** [guess] The lockdown's moment holds the screen's attention this long (the hands ring the sensors). Undo: any number. */
  lockdownSeconds: 4,
  /**
   * [his side's start] 08 section 4: "the way out is the gate to town, once the sensors in every zone have been dealt
   * with"; today's jobs stand in for them. The gate opens when all but this many of the ringed jobs are pulled. Undo:
   * JOB.leftOver (today's K of M).
   */
  leftOver: 0,
  /**
   * Round three, step 3 (tools/way-nights.ts at round two's numbers: the shortest walk between the places a night sends
   * you, in the order the scripted players took them, was 11.5 to 15.7 minutes at a walk on its own, and a night 28 to 38):
   * the lockdown rings the jobs least out of the way from the airstrip's radio to the town's gate, one by one, while the
   * walk from the radio through them (each next the nearest) to the gate stays within `tourMetres`, and never fewer than
   * `least`; they are the sensors the gate waits for (`level.doorRelays` under the map's night; the other jobs stand as
   * levers that open nothing). 1300 m rings 3 jobs on compact (4 would make that walk 1790 m) and exposed, 4 on
   * sprawling; a fixed 3 put the first-timer's mean night at 15.0 minutes (median 13.0), a fixed 4 at 25.6 (6 seeds).
   * [guess] both. Undo: null (every job, as R178 (4) began).
   */
  rung: { tourMetres: 1300, least: 2 } as { readonly tourMetres: number; readonly least: number } | null,
  /** [guess] The town's gate opens over this many seconds from the last job's pull. Undo: 0 (at once). */
  gateOpenSeconds: 6,
  /** [guess] The night ends when you come this near the open gate's middle. Undo: PLAYER.useRangeMetres. */
  gateReachMetres: 4,
  /**
   * The wrecked helicopters on the pad, in the accepted art's apron frame (brochure.md "Placement and ownership"): the
   * apron's +Z faces the arriving player (from the pad's middle toward its stair's foot), +X is the apron's own left as
   * it faces them; each wreck at `x`, `z` metres from the pad's middle, its nose (+Z) turned `yaw` radians from the
   * apron's, positive as PlayerState.yaw turns: "0 rolled at [-7.5, 0, 0] yaw +1.09 and 1 nose down at [7.5, 0, 0] yaw
   * -1.19". The pair takes 29 x 14 m. The apron's middle is the shelter's step pushed `apronOutMetres` out from the
   * shelter (look's answer, asks/way.md 22:18Z: "move the apron out to the step: the shelter stays whole as the radio's
   * place, its walls block nothing new, and the wrecks are what you see first coming in"), so the way from the step's
   * middle to the door runs between the two. [guess] `apronOutMetres` (half the apron's 14 m depth). Undo: 0.
   */
  apronOutMetres: 7,
  wrecks: [
    { x: -7.5, z: 0, yaw: 1.09 },
    { x: 7.5, z: 0, yaw: -1.19 },
  ],
  /** [guess] No wreck's body lies nearer than this to a fence, metres: a person goes by, and its blades do not hang in the wire. */
  wireMetres: 2.4,
  /** [guess] How far one is moved for that, at the most. */
  shiftMetres: 9,
  /** [guess] And how near the radio and the pad's step one so moved may lie. */
  openMetres: 2.2,
  /** [guess] The radio stands this many metres out from the shelter's door, toward its step. Undo: any number. */
  radioOutMetres: 2,
} as const

/** A wall of a thing's body in its own frame: the segment `a`-`b` (`[x, z]` metres from its base centre, +Z its front or nose, +X as the art's) grown by half `thickness` on every side. */
export type BodyWall = { readonly a: readonly [number, number]; readonly b: readonly [number, number]; readonly thickness: number }

/** The four walls of a body that stands on the rectangle `x0..x1` by `z0..z1`, `thickness` thick, their outer faces on its edges. */
const outline = (x0: number, x1: number, z0: number, z1: number, thickness: number): readonly BodyWall[] => {
  const h = thickness / 2
  const [l, r, n, f] = [x0 + h, x1 - h, z0 + h, z1 - h]
  return [
    { a: [l, n], b: [r, n], thickness },
    { a: [r, n], b: [r, f], thickness },
    { a: [r, f], b: [l, f], thickness },
    { a: [l, f], b: [l, n], thickness },
  ]
}

/** The walls round a body from corner to corner, `thickness` thick. */
const ring = (corners: readonly (readonly [number, number])[], thickness: number): readonly BodyWall[] =>
  corners.map((a, i) => ({ a, b: corners[(i + 1) % corners.length]!, thickness }))

/**
 * The coordinating session's ruling R214 (2026-12-21; night-step-42: the gate opened at minute 10.8, and from minute 15.0
 * the player stood within 12 m of it for 4.1 minutes taking it for shut: "the two X-braced panels looked closed and E did
 * nothing. The way out was a dark gap under the GATE sign, half hidden by the red FEED platform and a barrier."): the town's
 * gate looks open from every side once open, and nothing stands in its way.
 * - `way`: the gate's way, its gap and the ground before and behind it: `half` metres either side of its middle (the gap is
 *   gate.containment's 10.5 m, WAY_BODIES.gate's leaves) and `out` metres out from it both ways (PLACE_SIGNS.gateClear's
 *   14). Nothing the night lays for the look stands in it (the guest rail, a bench, a plant, the walk's life), and a
 *   viewing platform that reaches into it is not built under the map's night (src/core/breach/gateWay.ts).
 * - `gap`: open, you are out wherever you walk into it: `half` metres either side of its middle and `deep` metres from its
 *   line (a walk is stopped 0.73 m from it by the leaves' own body, which stays when they open; MAP_LIE.gateReachMetres is
 *   round the middle alone, and within a metre of a pier you pressed against leaves no longer drawn). Undo: `deep` 0.
 * - `open`: open, the leaves are gone from sight (drawn nowhere: what locked looked like is gone) and two lamps under the
 *   lintel, `lamp` metres up and `off` metres out each way, light the way through at `power` (a walk lamp's is 11); the
 *   lintel's signal glass (amber locked, turquoise open) stands on each end wall too, `endSignal` metres up under the
 *   name, for from an end the lintel's is edge-on.
 * Undo: `way.out` 0 (nothing cleared), `open.leavesShown` true, `open.power` 0 and `open.endSignal` 0 (as before: the
 * leaves in the side bays, no light, the signal on the lintel alone).
 */
export const TOWN_GATE = {
  way: { half: 6, out: 14 },
  /** And nothing grows or lies on the town's road beyond it, that far either side of its middle and that far down it: seen through the open gate it is the way out. */
  road: { half: 3.5, metres: 60 },
  gap: { half: 5.25, deep: 1.1 },
  open: { leavesShown: false as boolean, lamp: 5.6, off: 1.6, power: 10, endSignal: 3.7 as number },
  /**
   * R335 (the coordinating session's, 2026-12-23), the one night. Three of four players stood in the open gate and did not know it: "I never saw the gate open for me". So the last
   * sensor lets go of it, and it opens when you come within `metres` of it in the open, before your eyes and loud enough for whatever hunts you, the town's lamps coming on down the road
   * beyond; and you are out where you walk over its line (`line` metres before it, where the shut leaves' body holds a foot), not somewhere before it. Undo: `on` false.
   */
  comes: { on: true as boolean, metres: 44, /** Hidden by something, not before he is this near. */ at: 18, /** He is out a step or two of his own past its line: "he went out by accident" (playtest far-3). */ past: 1.6, /** Its steel plates in the road, and the lintel over them, so far before and behind the line: there his boots ring and no rain falls on him. */ under: 1, /** One who has come round by the outside of the wall is out as he stands before it. */ beyond: 4 },
} as const

/**
 * 558 (2026-12-27, far-11, who mends lifts, of an area's great gate: "rolls shut 2 m behind me by itself. A gate that size would crush a man: no lamp, no bell before it moves. A LIFT DOOR HAS MORE MANNERS"): before its
 * leaves move, either way, the amber lamp on both faces of one pier turns and a bell strikes, at `strikes`: so many `seconds` before it opens to him, `shuts` before it closes behind him. The lamp turns on till they stand.
 * `lamp`: its place on the pier in the gate's frame, metres, how long a turn takes, and its light. It opens to him so much sooner that nobody waits longer (TOWN_GATE.comes, 2026-12-27: 44 and 18 metres, till then 36 and
 * 12). Undo: `seconds` and `shuts` 0, `strikes` none.
 */
export const GATE_WARNS = { seconds: 1.3, shuts: 0.9, strikes: [0, 0.55], lamp: { across: 6.05, out: 2.1, high: 3.4, /** So many times as large as one on a lorry, and its light so far out before it: of its own size it was a dot from where he comes, and lit nothing (on the page, 2026-12-27). */ large: 2, throws: 1.6, turnsSeconds: 1.2, power: 34 } } as const

/**
 * The coordinating session's ruling R222 (2026-12-22): the way out's last moment. night-step-52 wrote of the end: "A few
 * steps past the gate, mid stride, a card. No last look back, no chase". Through the town's gate the night is won and closes by
 * itself, no input asked and none heard, nothing able to hurt you: your walk goes on out of the gap, the leaves come together
 * behind you, you look back, and what was after you as you passed hits the other side. Seconds are from the pass.
 * - `seconds`: the night ends this long after it, `struck` with something after you, `quiet` with nothing.
 * - `walk`: you go on to `out` metres past the gate's line on the town's side, over `seconds`, from the pace you came at to a stop.
 * - `leaves`: they slide from the piers from `from` and meet at `to`.
 * - `look`: your eyes come level and along your way within `ahead`, and turn back to the gate from `from` to `to`, `pitch` radians up. Facing the park
 *   already (backing out, within `backing` radians of it), they stay on it.
 * - `after`: what counts as after you: the big one coming within `big` metres of the gate, or an animal awake to you within
 *   `pack`. `at`: when it hits the leaves; `jolt`: how far they give, metres, over how many `seconds`; at a large one's blow you start
 *   back `recoil` metres and the lamps under the lintel go out from and to (`dark`, seconds after it).
 * - `lamps`: the town's lamps, `along` its road ([across, out] in the gate's frame) down its open side, coming on one after
 *   another, `every` seconds, from the pass: ahead of you as you come out, on the gate as you look round. None is there before it.
 * - `free`: R335 (the coordinating session's, 2026-12-23), the one night: "my hands were taken away for the last steps, and the bright card came a second after
 *   the slam". He walks and looks as he likes, but not back in, no nearer to the line than `step` metres. The leaves come from
 *   and to these seconds; what is after him (the big one from `big` metres off) is at them at `hits`, the second time lower; then nothing but the rain and his breath in
 *   the dark; from `lampsFrom` the town's lamps, one every `every`; the picture goes to black over the last `fade` of `seconds`, and then the card:
 *   but only once he goes on along the road, `away` metres past the line. Whoever stands there and looks about, or turns back, is left to it (far-3, 2026-12-24).
 * Every number [guess]. Undo: `seconds` both 0 (the card on the tick you pass, as before 2026-12-22); `free.on` false.
 */
export const GATE_LEAVE = {
  seconds: { struck: 4, quiet: 3.3 },
  walk: { out: 6.5, seconds: 2.6 },
  leaves: { from: 0.9, to: 2 },
  look: { ahead: 0.45, from: 1.1, to: 1.9, pitch: 0.12, backing: 1.05 },
  after: { big: 30, pack: 20 },
  hit: { at: 2.75, jolt: { big: 0.75, pack: 0.12 }, seconds: 0.55, recoil: 0.45, dark: [[0, 0.12], [0.24, 0.3]] },
  free: { on: true as boolean, seconds: { struck: 11.5, quiet: 9.5 }, step: 1.1, away: 4.2, /** As far as he may go out there, and to each side, where nothing stands before that. */ road: { out: 58, half: 5.7 }, leaves: { from: 1.5, to: 3 }, big: 75, hits: [3.7, 5.6], lampsFrom: 7.4, every: 0.5, fade: 1.4 },
  lamps: { every: 0.17, along: [[-7, -13], [-7, -21], [-7, -29], [-7, -37], [-7, -50], [-7, -66]] as readonly (readonly [number, number])[] },
} as const

/**
 * The coordinating session's ruling F (2026-12-20, R199): what stands in the map's night's way has a body, as every
 * built thing does (src/level/geometry.ts): the checkpoint's booth, each wrecked helicopter and the town's gate stop a
 * walk and the animals, and the booth, the wrecks and the gate's shut leaves stop sight (src/core/breach/wayBodies.ts).
 * Each footprint is read from the accepted art's own geometry, in that asset's frame, as walls; what stands below the
 * knee (the booth's 17 cm kerb, a blade flat on the ground, the pad's paint) or above the head (the booth's roof, the
 * gate's lintel) is left out.
 * - `booth`: `station.checkpoint`'s body to its counter's front (X 1.8 each side, Z -0.99 to 1.06); the counter stays
 *   reachable at the scene's last eye (CHECKPOINT.back).
 * - `wrecks`: `vehicle.helicopter-wreck` variant 0 (rolled) and 1 (nose down), as MAP_LIE.wrecks lays them: the cabin
 *   with the skid it lies on, the torn boom to its fin (`brokenTail`), the fin's two halves and what else of it lies between
 *   the knee and the head. 2026-12-23: read from the drawn wreck between those heights; it was a rectangle round the
 *   cabin, up to a metre of nothing at its corners, and a fresh player was held there for half a minute. The long
 *   blades are left out: each stood out from the cabin or the boom at a narrow angle, and the scripted first-timer walked
 *   into the notch between a blade and the boom (compact, seed 7) and stood there for the rest of the night.
 * - `gate`: `gate.containment`: the two shut leaves across the carriageway (|X| under 5.25), the piers (X 6.25 each
 *   side, 2 m wide, Z 1.8 each way), the steel at the bays' backs (Z -1.18) and the end walls (X 11.61).
 * Undo: every list empty (nothing of the night's own stops a walk, as before 2026-12-20).
 */
export const WAY_BODIES = {
  booth: outline(-1.8, 1.8, -0.99, 1.06, 0.3),
  wrecks: [
    [
      ...ring([[-1, -2.3], [-1.45, -0.8], [-1.35, 0.9], [-0.9, 2.5], [0.2, 3.4], [1.1, 3.4], [2.25, 2.7], [2, -2.1]], 0.25),
      { a: [-1.94, -2.3], b: [-2.89, -6.04], thickness: 0.8 },
      { a: [-3.5, -4.2], b: [-2.6, -4.3], thickness: 0.7 },
      { a: [-1.9, -4.5], b: [-1.1, -4.6], thickness: 0.6 },
      { a: [-2.6, 2.5], b: [-3.1, 3.5], thickness: 0.4 },
    ],
    [
      ...ring([[-1.5, -2.4], [-1.85, -1.7], [-1.85, 0.8], [-1.35, 1.1], [-1.25, 2.4], [-0.6, 3.1], [0.1, 3.1], [0.9, 2.2], [1.15, 0.9], [1.3, -1.8]], 0.25),
      { a: [1.45, -2.3], b: [2.13, -6.1], thickness: 0.8 },
      { a: [0.5, 2.8], b: [1.1, 3.6], thickness: 0.25 },
      { a: [1.1, 3.6], b: [1.7, 4.7], thickness: 0.3 },
      { a: [0.5, -4.5], b: [1.3, -4.6], thickness: 0.7 },
      { a: [2.4, -4.3], b: [2.9, -4.3], thickness: 0.7 },
    ],
  ] as readonly (readonly BodyWall[])[],
  gate: [
    { a: [-5.25, 0], b: [5.25, 0], thickness: 0.75 },
    ...[-1, 1].flatMap((s): BodyWall[] => [
      { a: [s * 6.25, -0.85], b: [s * 6.25, 0.85], thickness: 2 },
      { a: [s * 6.9, -1.18], b: [s * 11.4, -1.18], thickness: 0.55 },
      { a: [s * 11.61, -1.12], b: [s * 11.61, 1.12], thickness: 0.78 },
    ]),
  ] as readonly BodyWall[],
  /** Where you stand at the town's gate (WayLevel.town.at): this far out from its middle on the park's side, past its leaves and piers. */
  gateFrontMetres: 2.6,
} as const

/**
 * The coordinating session's ruling A (2026-12-20, R194): the map prints the names of the two places it rings at the
 * start, as a park's own map would, and the same name stands on a sign at the place, lit, readable from where the map's
 * circle puts you when you think you have arrived. Three step-mode players read the unnamed cross as first aid and the
 * padlock as a shelter (night-step-21 to -23). Plain names only.
 * - `names`: the paper's and the sign's words. [guess] The place is the airfield, the owner's own word ("go straight to
 *   the airfield or into town"): `Airstrip` is the island's word, kept off what the plain page ships
 *   (src/game/island/islandPlainAddress.test.ts).
 * - The airfield's sign stands on the apron's middle line, facing the way you come, at the first of `airfieldOut` metres
 *   out from the apron's middle that stands on the site, has nothing that stops a walk within `clearMetres` and is walked
 *   to straight from the radio (else the apron's middle); the paper rings the airfield there. On two posts `postsApart` metres apart, each `postRadius` round. The town's name stands on its gate, facing the park.
 *   R203 (ruling J): 12 m first (9 before), out past the wrecks that hide it from its ring's far side; measured over the
 *   63 way parks, its ring's open ground with the sign in sight went from a median 82% to 85% (tools/way-rings.ts), and 12 m
 *   keeps it within 15 m of each wreck.
 * - `readMetres`: a sign is read from this far (the fog's reach, MAP_LIE.seen.metres). The circle's middle on a ring puts
 *   the true place within BEARINGS.truthMost of the radius of it, so a sign is read wherever a reading of 37 m or tighter
 *   puts you on its ring.
 * Each sign is a named thing: within BEARINGS.signMetres of it a raise settles the circle (08 section 2.3).
 * Undo: `names` null (no word on the paper or at the place, the airfield ringed at the pad's middle, as before 2026-12-20).
 * - `gateName`, the coordinating session's ruling G (2026-12-20, R200): the town's gate is found only from its front, where
 *   its name reads (src/core/breach/wayBodies.ts gateNameInView). The checker's walk on sprawling found it from its side
 *   41 m out, with only an end wall behind bunting in view. The name on its lintel, as gate.containment's boards stand:
 *   its face `out` metres from the gate's middle on the park's side, `halfWide` metres either side of its middle (the
 *   words' outer ends). It reads within `readMetres` of its middle, from no more than `offSquareDegrees` off square-on
 *   (beyond that its letters, lit boxes 0.85 m deep, are read edge-on). [guess] `offSquareDegrees`. Undo: the code before
 *   R200 (any point of the gate's body in view, as a wreck is seen).
 * - `names.sensor`, the coordinating session's ruling I (2026-12-21, R202): a ringed sensor is named and signed as the two
 *   first places are. "Sensor" is the character's own word in the lockdown's line, so the paper prints it by each ring
 *   the lockdown draws, and a board on two posts, the airfield's board and letters, stands at each sensor's box, rising
 *   from it, its two posts `sensorInside` metres inside the case's back face (behind the box they closed the way round
 *   its back on two built parks of 63: optimiser 27 and 59), over the thing E works, its face the box's front. Its
 *   letters are lit from the lockdown's moment (before it no word names a thing the night has not spoken of). Three
 *   step-mode players stood 13.5 to 77 m from a box inside its ring and could not say what a sensor looks like
 *   (night-step-31 to -33). Each sign is a named thing from that moment: within BEARINGS.signMetres a raise settles the
 *   circle. Undo: `names.sensor` null (no word by the job's ring, no sign at the box).
 * - `ringMetres`, the coordinating session's ruling J (2026-12-21, R203): every ring the paper draws reaches this far on
 *   the ground to each side of its middle, and its middle is its sign, so what the ring promises is found from inside
 *   it: sight in the fog reaches `readMetres`. The paper's ring was 16 sheet pixels, about 50 m to each side, and players
 *   stood 29 to 77 m from a box inside it seeing nothing. Undo: null (the picture's own size).
 *   From inside a ring its sign must be read, not only seen (src/core/breach/ringSight.ts), and a face is read from no
 *   more than `gateName.offSquareDegrees` off square-on. Measured over the 63 way parks (tools/way-rings.ts): a board
 *   lettered on its two faces, back to back, was read from a median 49% (the airfield) and 65% (a sensor) of its ring's
 *   open ground, though in sight from 83% and 99.9%: edge-on it is not read. So a board sign (the airfield's, a
 *   sensor's) carries its words on `boardFaces` faces, a second board crossing the first at its middle (each face a
 *   quarter turn on), carried on the same two posts. And the town's name, read only from the gate's front, was read from
 *   34% of its ring: the half behind the gate is the visitor center's side. `gateNameBack`: the name on the lintel's back
 *   too, as on its front (the gate is still found only from its front, R200). [guess] both. Undo: `boardFaces` 2,
 *   `gateNameBack` false. Amended by R208: the crossing boards are gone (`board`).
 * - `board`, the coordinating session's ruling O (2026-12-21, R208): a board sign (the airfield's, a sensor's) is one
 *   closed box, square, its four sides each carrying the whole word, nothing crossing or cutting anything. The crossing
 *   boards of R203 garbled the word from moderate angles (the cold check: at 23 degrees off a face AIRFIELD read "AI",
 *   a narrow "AIF", then "FIELD"; a lit sensor board from 15 m read "SE.", a sliver, "SOR"). A side is as wide as its
 *   word, `letterMetres` a letter and `endMetres` past each end (`boardHalf`), so from every direction one side is no
 *   more than 45 degrees off square-on; its letters `capMetres` to their cap. `y`: the box's middle over the ground, by
 *   place, set from what is drawn near the signs over the 63 way parks (tools/sign-height.ts: from every point of each
 *   ring's open ground where the rules read the sign, the eye 1.65 m up, whether its word clears each thing drawn with no
 *   body, as boxes read from its art): sunshades, kiosks' awnings and scoops, bunting and its swallowtails within 10 m
 *   of a sensor's sign hid its word from 7.9% of those points at a middle of 3.25 m, 2.2% at 4.5, 1.2% at R202's 5.21 m
 *   and 0.4% at 6.5; within 10 m of the airfield's, 5.9% at 3.25 m (its first board), 2.7% at 6.5 and 1.6% at 7. Trees
 *   round a sensor's sign (palms' crowns from 5.5 m) hide it from more as it rises (18% to 24% from 4.75 to 6.5 m) and a
 *   viewing platform's roof by you from less (5.9% to 5.2%). A sensor whose sign stands within `besideMetres` of the
 *   airfield's (compact's first, 8.5 m from it: one of the 63 parks) stands its box low, at `y.beside`, so from every side
 *   the one is seen over or under the other (at the same heights the sensor's box hid the airfield's from 4 of 16
 *   directions 26 m out). Undo: the code before R208.
 *   Map night round five (the cold check of round four, frames 288 to 291 at compact's airfield 12 m out: the low sensor's
 *   box filled the view at eye level, its edge-on letters crossed AIRFIELD's second face, and from three sides it hid the
 *   airfield's word whole): two signs within `besideMetres` share what they stand on. The airfield's box stands on the
 *   nearest such sensor's mast, over that sensor's box (`y.beside`), the narrower box under the wider, so from no side
 *   does the one hide the other. A sensor's sign within `besideMetres` of the town's gate (behind it on four built parks,
 *   11.2 m from its middle) stands its box as high, over the sight from the ring to the name on the gate's back (at
 *   6.5 m it hid the whole name from three of 16 directions 26 m out, at 7.8 m from two, at 8 m from none). Undo:
 *   `beside` 3.3 for a sensor by the airfield's sign, none by the gate (mapNight.ts sensorSigns, withSensorSigns).
 * - `gateEnd`, R208: the town's name on the outer face of each of the gate's end walls too, `out` metres from its middle
 *   along it, in two lines, `halfWide` metres either side of the face's middle (the words' outer ends): from either end,
 *   26 m out and inside its ring, the cold check saw a grey slab and no name. `gateNameEnds` false: no name there.
 *   `foot` (here and on `gateName`): how high the lowest letter's foot stands (gate.containment's NAME and END), so
 *   sight to the words passes over what stops sight but stands lower (the cover by a station, a jeep or a crate: a
 *   four-faced box's words are read from the ends of each word, and a station's jeep by the airfield's sign stood
 *   between, in two dimensions, a third of its ring and its words 4.6 m up).
 * - `gateClear`, R208: nothing of the gate's own dressing (a walk lamp's post, a banner's) stands in front of a name: none
 *   within `ahead` metres out from a face that carries it, nor within `aside` metres past either end of its words
 *   (night-step-33 read "TOWN G.TE" behind the post of a walk lamp 5.4 m behind the gate's middle; on compact a walk
 *   lamp stood in the gate's own pier); a banner's post, which stands where it can along the walk, keeps `bannerAside`
 *   past an end's words (from 26 m and 40 degrees off an end, one 6 m out and 5.4 m aside covered it on compact and
 *   exposed; the walk lamps stand where their cells put them, and `bannerAside` for them would take 233 off the 63
 *   parks). [mine] Undo: `ahead` 0.
 * - `gateFoundFromEverySide`, the coordinating session's ruling P (2026-12-21, R209): with its name readable from its
 *   ends and back as from its front, the town's gate is found as every other place is: its name read from whichever
 *   side (or standing at it). R200's reason, that a side view showed nothing to read, no longer holds. Undo: false (found
 *   from its front only, R200).
 */
export const PLACE_SIGNS = {
  names: { airfield: 'Airfield', town: 'Town gate', sensor: 'Sensor' } as { readonly airfield: string; readonly town: string; readonly sensor: string | null } | null,
  sensorInside: 0.15,
  ringMetres: 30 as number | null,
  board: { letterMetres: 0.92, endMetres: 0.27, capMetres: 1.3, y: { airfield: 7, sensor: 6.5, beside: 9 }, besideMetres: 16 },
  gateNameBack: true as boolean,
  gateNameEnds: true as boolean,
  gateFoundFromEverySide: true as boolean,
  airfieldOut: [12, 9, 6, 3, 0],
  clearMetres: 1.5,
  postsApart: 1.6,
  postRadius: 0.1,
  readMetres: 30,
  gateName: { out: 2.05, halfWide: 6, offSquareDegrees: 60, foot: 6.3 },
  gateEnd: { out: 12.1, halfWide: 1.3, foot: 4.8 },
  gateClear: { ahead: 14, aside: 3, bannerAside: 6 },
} as const

/** R208 (O): a board sign's box's middle over the ground, metres (PLACE_SIGNS.board.y): the airfield's over a sensor's on its mast, a sensor's by the gate high. */
export const boardY = (sign: { readonly place: 'airfield' | 'sensor'; readonly beside?: boolean }): number => (sign.beside === true ? PLACE_SIGNS.board.y.beside : PLACE_SIGNS.board.y[sign.place])

/** R208 (O): how far a board sign's box reaches from its middle to each side, metres: its word's letters and an end past each. */
export const boardHalf = (name: string): number => (name.length * PLACE_SIGNS.board.letterMetres) / 2 + PLACE_SIGNS.board.endMetres

/**
 * The coordinating session's ask at the bodies' rejoin (2026-12-21, R212 with R208): R208 kept the town gate's own lamps,
 * banners and walk's life from in front of its names (PLACE_SIGNS.gateClear); a check of the screen then found, on
 * exposed, a palm 8 m before the AIRFIELD sign whose crown, unseen against the night sky, garbled the word from the whole
 * north side, and fronds cutting the R of a sensor's sign. Nothing drawn for the park's look that can hide a place's name
 * stands where it can hide it from where the name is read (in front of a face, within PLACE_SIGNS.readMetres, no more
 * than gateName.offSquareDegrees off square-on): the plants of the verges and the meadow, the walk's life, the banners
 * and the walk lamps (but one the cut leaves burning all night). What the park built stays: its buildings, stations,
 * platforms, pens and what grows inside them, its forests. `on: false` undoes it.
 *
 * R227 (the coordinating session's, 2026-12-22; night-step-52's 635.jpg): the lamp left burning is the one nearest the
 * sensor's box, so its banner stood before the very name it lights the way to ("The banner on a lamp hides the sign. I had
 * been within a few steps of it for a minute"). A lamp that stays where its banner can hide a name, and a station's own
 * lamp there, stands with no banner (WALK_LAMP.bare); `prop.lamp bare` is what is left of it.
 *
 * `parts`: what of each thing can hide a word, per unit of its scale, as discs round its foot: [half wide, foot, top],
 * metres, read from its art (src/assets/looks/brochure/assets; tools/sign-height.ts HIDES). A thing whose part rises from
 * the ground hides a word from anyone just behind it, as far out as the word is read; a raised part (a crown, a canopy,
 * a lantern) only as far out as a sight that reaches the word's top passes under it (src/core/breach/ringSight.ts
 * `hidesAName`). Posts and trunks, thinner than a letter, are left to R208's own rule.
 */
export const WORDS_CLEAR = {
  on: true as boolean,
  parts: {
    // A palm's crown, a sea almond's, a clump of heliconia.
    'plant.areca': [[2.5, 5.5, 8.5]],
    'plant.sea-almond': [[4.25, 3.5, 7.5]],
    'plant.heliconia': [[2, 0, 4.8]],
    // The kiosk with its scoop, the sunshade's canopy, a pair of flags with their bunting, the Pip signpost's board.
    'prop.ices': [[2.5, 0, 5.38]],
    'prop.parasol': [[2.19, 2.36, 3.27]],
    'prop.flags': [[2.47, 1.45, 5.2]],
    'prop.sign.pip': [[0.75, 2.5, 3.5]],
    // A lamp's or a banner's post: its banner and its lantern.
    'prop.lamp': [[0.82, 2.75, 5.14], [0.3, 5.5, 7]],
    'prop.lamp bare': [[0.3, 5.5, 7]],
  } as Readonly<Record<string, readonly (readonly [number, number, number])[]>>,
} as const

/** A box of a drawn thing in its own frame (+Z its front), metres: [x, z, wide, deep, foot, top]. */
export type OverheadBox = readonly [number, number, number, number, number, number]

/**
 * The coordinating session's ruling R218 (2026-12-21): what is drawn over the ground with no body as tall as it is drawn,
 * for the sight to a place's words (src/core/breach/overhead.ts), read from the night's art
 * (src/assets/looks/brochure/assets): a feeding deck's floor, its derrick's tower and its boom; a viewing platform's
 * floor, its stairs and its striped roof; a sunshade's canopy; the two rails along the top of a
 * wire ground fence (one solid band until R227). Their rails (a post a metre, two bars) are read through. A pen's own fence is not here (the level does not
 * say which kind it is), nor what grows in a pen. `lost`: letters less than this share of whose height is covered still
 * read. [mine] `on: false` undoes it.
 */
export const OVERHEAD = {
  on: true as boolean,
  lost: 1 / 3,
  /**
   * R227 (the coordinating session's, 2026-12-22; the cold check's frames 610, 619 and 632: from behind a feeding deck the
   * word SENSOR was "still broken" by its feed boom): a deck that stands within this many metres of a place's sign carries no
   * boom under the map's night, nor the tower the boom stands on (`deck`'s first box, its floor, is what is left; the art's
   * own variant, FEED_DECK.noBoom). A name is read from 30 m; the rest is half a name's width and half a deck. Undo: 0.
   */
  boomClearMetres: 45,
  deck: [[0, 0, 10.83, 5.5, 2.2, 2.8], [-3.89, 0.81, 0.98, 1.06, 2.6, 4.83], [-3.06, 1.17, 4.9, 2.1, 4.5, 5.02]] as readonly OverheadBox[],
  viewing: [[0, 0, 13, 4.76, 5.39, 6.65], [0, 0, 12.46, 4.38, 2.42, 2.9], [7.04, 0, 1.68, 3.6, 0, 2.83], [-7.04, 0, 1.68, 3.6, 0, 2.83]] as readonly OverheadBox[],
  sunshade: [[0, 0, 4.38, 4.38, 2.36, 3.27]] as readonly OverheadBox[],
  groundFence: { deep: 0.3, rails: [[2.14, 2.26], [2.83, 2.95]] },
} as const

/**
 * R178 (1): the radio at the airstrip answers a press with one of his two lines: with an aviary, the first; on a storm
 * night, the second. The island of areas has an aviary once the cliffs are ours (R275); every other night is a storm night.
 */
export const RADIO = {
  // The owner, 2026-12-19 22:45Z (docs/owner-notes.md, "The way out is the town"; R178 (1)): his two lines, kept as he wrote them.
  aviary: 'Oh we had to turn back',
  storm: 'The storm is just too nasty.',
  /** [guess] How long the answer plays before the radio takes another press. Undo: any number. */
  answerSeconds: 4,
  /** [guess] R191 (2): the radio in reach shows E like every other thing in reach, this high over its foot (KEYCAP_AT's kind). Undo: any number. */
  keyAtMetres: 1.2,
} as const

/**
 * R178 (2) and the coordinating session's ruling D (2026-12-20, R197): when the sensors are ringed, the character says
 * the line that explains them. The owner has not given its words. `draftLine` is a DRAFT, NOT THE OWNER'S WORDS: the
 * coordinating session's, the one sent to his side, shown only under the map's night (reached only from the test door,
 * `&way=map`). This is the one switch: `draft` false takes the line off (the moment wordless, as before 2026-12-20); his
 * words, when he gives them, replace `draftLine` here and nowhere else.
 */
export const LOCKDOWN = {
  draft: true as boolean,
  // DRAFT, not the owner's words: the coordinating session's of 2026-12-20 (ruling D). Replace with his when he gives them.
  draftLine: 'The road to town. Locked down: the town insisted on it. The sensors hold it shut, one in each zone. I can reach those.',
  /**
   * home/rooms, 2026-12-22 (R236), and R447 of 2026-12-27: on the one night what holds the gate is each zone's sensor, whose wires are in the keepers' room under its pens, so the draft names that and the
   * way to it. DRAFT likewise, the builder's; the owner's words behind it: "reach behind a terminal and rip out some wiring, disconnecting the sensor" and "you pretty much have to go through a pen".
   */
  draftRooms: "The town gate, then. It stays shut as long as the sensors say something is loose. They are in the keepers' rooms, under the pens. I have to go in through a pen.",
  /** The same, found out at the town's own gate. */
  draftRoomsAtTheGate: "Locked. It stays shut as long as the sensors say something is loose. They are in the keepers' rooms, under the pens. I have to go in through a pen.",
  /** [guess] The line stands this long from the lockdown's moment (22 words). Undo: MAP_LIE.lockdownSeconds. */
  lineSeconds: 8,
} as const

/** The character's line at the lockdown's moment (LOCKDOWN), or null: the moment wordless. */
export const lockdownLine = (rooms = false, at: 'town' | 'airfield' = 'airfield'): string | null => (LOCKDOWN.draft ? (!rooms ? LOCKDOWN.draftLine : at === 'town' ? LOCKDOWN.draftRoomsAtTheGate : LOCKDOWN.draftRooms) : null)

/**
 * R175 (1), 08 section 2.5: the lesson, shown once, the first time the map is up after the checkpoint.
 */
export const LESSON = {
  // The owner, 2026-12-19 (docs/owner-notes.md, "The map, the air, and the coward's way out"; R175 (1): shown once, word
  // for word): his line, kept as he wrote it.
  line: "You built this park... you do remember how to find your way around, don't you? If you ever get lost, you can look at the map for a bit to get your bearings.",
  // R186 (1), Addendum 31 (the owner, 2026-12-20: "Map tutorial should say to press M to bring up the map."): on its own
  // line under his, this wording, his side's (08 section 2.5); the instruction to say it is his. M raises and lowers the
  // map (src/game/tech/input.ts MAP_KEYS); Tab stays a second key that no screen names.
  key: 'Press M to bring up the map.',
  /**
   * [his side's start] 08 section 2.5: the margin's two drawings, a few words each: by the circle, and by the fan. By the circle it was "about here" until 2026-12-26: three players took the ring for the
   * raptor, for what the keepers' room lies in, and for how far he is heard (day-4, far-7: 267, 286, 304, 318, 328). It is where he believes he is (BEARINGS): he is somewhere in it.
   */
  margin: { circle: "I'm somewhere in here", fan: 'facing about so' },
  /** And they stand there once more, on the first raise so many seconds after that one: the first is the busiest look of the night. Undo: 1e9. */
  secondAfter: 20,
  /** [guess] The line stays while that first raise lasts, at most this long. Undo: any number. */
  mostSeconds: 12,
  /**
   * 2026-12-23: in the night with nothing over the picture his line and the key's stand so long from control's return (they stayed until M was pressed, minutes
   * for some), and once more where he has not raised the map: from `againAfterSeconds` on, when he has been about one place for `lostSeconds` with nothing
   * after him. His words are as they were. Undo: `asksSeconds` 1e9.
   */
  asksSeconds: 15,
  againAfterSeconds: 45,
  lostSeconds: 8,
} as const
/** How a scripted player reads the map under the map's night (src/core/scripted/mapReader.ts). [guess] all, this lane's. */
export interface MapReader {
  /** It reads again after walking this many metres since the last reading. */
  readonly legMetres: number
  /** It holds the map up until the circle's radius is this small... */
  readonly readToMetres: number
  /** ...or for this long, whichever comes first... */
  readonly readMostSeconds: number
  /**
   * ...but it does not walk on a circle looser than this: it reads on until it is (a person who sees they could be
   * anywhere waits). Found by tools/way-nights.ts at R183's numbers: a first-timer's 3 s in the dark took a loosest circle
   * to 51 m, its 80 m legs grew it back, and it was lost for good on three nights of nine (compact 3, sprawling 3,
   * exposed 1); the slow player's 10 s cap on one (compact 3).
   */
  readonly lostMetres: number
  /** It clicks for the points of interest at its first reading (else it knows only the racks it has seen). */
  readonly clicksPoints: boolean
  /** It reads again when it has walked this many metres of asked travel into something without moving. */
  readonly stuckMetres: number
  /**
   * It reads again this long after its last reading, however far it walked: sliding along a wall it walks few metres and
   * is never stopped for long, and a person still sees they are getting nowhere (found by tools/way-nights.ts: exposed,
   * seed 1, the first-timer slid along a fence for 57 minutes).
   */
  readonly readEverySeconds: number
  /**
   * A warning near knocks the map down until the key is let go (R81): it lets go and tries again this long after. Found by
   * tools/way-nights.ts: compact, seed 3, the slow player held the key through a knock for 50 minutes.
   */
  readonly knockedWaitSeconds: number
  /** Within this many metres of its goal, with nothing walled between, it sees the goal and walks to it by eye. */
  readonly seesGoalMetres: number
}

/**
 * [guess] The three map readers of tools/way-nights.ts: the skilled player reads to the standing tightest and walks short
 * legs; the first-timer gives the map three seconds, takes what it shows and walks long legs; the slow player reads to
 * the tightest and walks the shortest legs. Undo: any numbers; they describe players, not the game.
 */
export const MAP_READERS = {
  skilled: { legMetres: 45, readToMetres: 3.5, readMostSeconds: 8, lostMetres: 20, clicksPoints: true, stuckMetres: 3, readEverySeconds: 25, knockedWaitSeconds: 2, seesGoalMetres: 15 },
  firstTimer: { legMetres: 80, readToMetres: 15, readMostSeconds: 3, lostMetres: 30, clicksPoints: false, stuckMetres: 6, readEverySeconds: 45, knockedWaitSeconds: 4, seesGoalMetres: 10 },
  slow: { legMetres: 30, readToMetres: 3.5, readMostSeconds: 10, lostMetres: 25, clicksPoints: true, stuckMetres: 3, readEverySeconds: 20, knockedWaitSeconds: 2, seesGoalMetres: 15 },
} as const satisfies Readonly<Record<string, MapReader>>

/**
 * [guess] What tools/way-nights.ts measures by (R182 (4)): a hurt taken within `backToFenceMetres` of a wall, fence or
 * building's side counts as with the back to a fence, else in the open; the circle counts as at its loosest when it is
 * within `loosestShare` of BEARINGS.loosest.circleMetres; the seeds each park and profile plays. Undo: any; they are the
 * instrument's, not the game's.
 */
export const WAY_MEASURE = {
  backToFenceMetres: 2,
  loosestShare: 0.9,
  seeds: [1, 2, 3],
  /**
   * tools/way-reads.ts (R182 (4)): at each reading a scripted player began with a hunter pack's animal alive within
   * `pairNearMetres`, the night is forked and the player reads there from the loosest circle, standing, map up, for at
   * most `forkSeconds`: did it finish (the standing tightest), let go on a growl (R183 (1)), was the map knocked down (R81), was it hurt.
   */
  pairNearMetres: 60,
  /** Past the darkest reading's length (BEARINGS.tightenSeconds / BEARINGS.darkRate), so a fork that is not cut short finishes. */
  forkSeconds: BEARINGS.tightenSeconds / BEARINGS.darkRate + 5,
  /**
   * tools/way-nights.ts's split of a night's minutes (round three, step 2): a second counts as fighting within
   * `fightSeconds` of a shot, a dry press, a hurt, a man's or the player's hit, a grab, a growl (`tell`), a windup, a leap
   * or a charge; a walking second (map down, at least `walkingMetres` walked) is toward a ring when the walk to some
   * ring left shortened by `towardShare` of the metres walked, else toward a rack when the walk to the nearest rack with
   * rounds shortened by as much, wrong when the walk to every ring left grew by as much, else sideways.
   */
  fightSeconds: 3,
  walkingMetres: 0.5,
  towardShare: 0.3,
} as const

/**
 * [guess] What the map's night's checks over parks run on (src/core/testing/wayParks.ts; Addendum 30, R182 (2), (5)):
 * `built` built parks beside the three reference parks (the coordinator's "at least 60"); on each built park the check
 * of vague, never wrong reads `readSeconds` of night (the reference parks, a whole night). Undo: any; the instrument's.
 */
export const WAY_PARKS = { built: 60, readSeconds: 60 } as const


/**
 * [guess] tools/way-approach.ts and the check over parks (src/core/testing/wayApproach.ts; Addendum 30 (2)): a walker on
 * the map's straight line to a place is near at `nearMetres` (MAP_LIE.findMetres, where the fog lets it see the place);
 * its approach is hidden when the walk from there is more than `mostRatio` times the straight metres and more than
 * `leastMetres` longer. Undo: any; the instrument's and the cut's mend's (src/core/breach/wayApproach.ts).
 */
export const WAY_APPROACH = {
  nearMetres: 30,
  mostRatio: 2,
  leastMetres: 20,
  /** Within this many metres of the place, a straight line on open ground has reached it (a lever's reach, PLAYER.relayReachMetres, and a station's door). */
  reachMetres: 5,
  /** [guess] The cut's mend (mendApproaches) looks again this many times at most after leaving bays down. Undo: 0 (no mend). */
  mendPasses: 3,
  /**
   * The coordinating session's ruling R214 (2026-12-21; night-step-41 and -43: two players held 6.8 and 5.3 minutes inside a
   * ground's fence on the side facing the sensor, 77 m and 41 m from it): a ground's way out where a walker inside comes to
   * the fence on its way to a ringed place (groundWaysOut in src/core/breach/wayApproach.ts). Each straight run of a ground's
   * fence with a ringed place on its outside stands a gate at the point of the run nearest that place, unless a way through
   * stands within `nearMetres` of it along the run or the run's end there is open; the gate's gap `LEVEL_WORLD.gateWidth`,
   * its two leaves each at least `leafMetres`, as near that point as open ground lies either side of the gap all across
   * (a fence with water behind it has none). Measured with the headlong walker (tools/way-held.ts, the 63 way parks,
   * src/core/testing/headlong.test.ts). Undo: `on` false (only the approaches' gates, as before).
   */
  waysOut: { on: true as boolean, nearMetres: 12, leafMetres: 1.5 },
} as const

/**
 * R182 (5) (Addendum 29): every ringed place and weapon station stands within `nearMetres` of something `metres` high or
 * more that the map's picture draws and the skyline shows (a building or tower of the scenery; no tree, lamp or fence).
 * Look's numbers (tools/look/landmarks.ts TALL, its [mine]), held over parks by src/core/testing/wayTall.ts. Undo: look's.
 */
export const WAY_TALL = { metres: 5, nearMetres: 24 } as const

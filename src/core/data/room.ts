/**
 * The keepers' rooms under every zone's pens on the one night (src/contract/room.ts; docs/design/09-zones-and-screens.md,
 * docs/design/round-13/night-rules.md): one table of constants. Every number is marked with whose it is: [09] the design round's
 * (09 and the 08 it keeps), [art] the size `art/rooms` gave its piece (a0f70f61), [guess] the builder's
 * where neither gives one. Each says its undo. Read only under `BreachLevel.rooms`.
 */
import { PLAYER } from './breach.ts'

/** The room, its tunnels and hatches, in world metres. */
export const ROOM = {
  /**
   * [art] zone.floor's 24 x 20 m (art/rooms a0f70f61): "Size it for the player to cross in six to ten seconds" (the art
   * brief), 8 and 7 s at PLAYER.walk. Half sizes along x and z. Undo: any; the room is a box this big.
   */
  half: { x: 12, z: 10 },
  /** [guess] The room's floor and the tunnels' lie this far under the ground (the view's eye goes down by it). Undo: any above the room's own height. */
  floorDepthMetres: 6,
  /** [09] 08 section 5.3's tunnel; [guess] its width, the opening's tunnel's 2.4 m (OPENING_PLAN). Undo: any wider than the player. */
  tunnelWidthMetres: 2.9,
  /**
   * [guess] The hatch stands this far in from the pen's fence, at the side of the pen nearest the room ("Three pens back
   * onto a low concrete block, each with a keeper's gate and a round steel hatch", 09 section 2). Undo: any under half a pen.
   */
  hatchInsetMetres: 7,
  /** home/rooms: the block the hatch stands on stops a walk this far round its middle; the mast's foot likewise. [guess] Undo: 0. */
  hatchBodyMetres: 0.9,
  /** [art] The concrete block behind a hatch, its lid's rest: how far behind the middle, how wide and how deep. */
  hatchBlock: { behindMetres: 1.45, wideMetres: 4, deepMetres: 0.7 },
  /** A ladder's rungs stand this far behind the middle of its shaft (keeper.shaft). */
  rungsMetres: 0.8,
  /** A ladder's foot or a tunnel's door, with a pen's name on it, is read from so near. */
  namedMetres: 3,
  mastBodyMetres: 0.6,
  /** [guess] The hatch, its wheel and the lever are worked from within this many metres (the rack's, PLAYER.useRangeMetres). Undo: any. */
  reachMetres: PLAYER.useRangeMetres,
  /** [09] rule 2, 08 section 5.3: "Turning the wheel takes time, about 3 seconds". It keeps its turn when let go. Undo: 0 (a press opens it). */
  /** E let go within so long of going down at a wheel was a press, and they turn it to its end by themselves (far-4, 1012 to 1018 and 744: a gate wanted a press and a hatch wanted E held: "that cost me seconds twice"). */
  // 592 (day-6: a press of 0.4 seconds at the straw chute's rope counted as held and let go of, and nothing came of it): 0.7, it was 0.4.
  tapSeconds: 0.7,
  wheelSeconds: 3,
  /**
   * 2026-12-23 (one-2, 545 to 550: E pressed at a hatch in the middle of the picture, a step too far off, a raptor behind him): the wheel is taken from
   * this far, and the hands bring you up to `wheelStandMetres` from the hatch's middle as they turn it.
   */
  wheelReachMetres: 3.8,
  /**
   * 2026-12-24 (new-2, 1433 to 1438: three seconds of E at a hatch, a step too far off, with two coming; the siren, 12 s; far-2 the same at the jeep, the ammo box and the seat): E held with nothing
   * in reach, he takes the last step himself to what would be, so many metres ahead and so many to one side. Farther off E does nothing. Undo: `metres` [].
   */
  stepToUse: { metres: [0.4, 0.8, 1.2, 1.6] as readonly number[], aside: [0, -0.5, 0.5, -1, 1] as readonly number[] },
  /** 2026-12-23: 2 m, until there the wheel and the hands on it were out at the bottom of a level look. */
  wheelStandMetres: 2.35,
  /**
   * [guess] With the wheel turned the hatch opens a hand's width first (09 rule 2: "it opens a hand's width to listen"); E
   * still held this long after, or pressed again, takes you down the ladder (from below: up it). Undo: 0 (straight through).
   */
  ajarSeconds: 1,
  /** Branch home/room-art: the room's furniture (roomFurniture.ts) stands in the way of a walk. Undo: false (it is drawn and walked through). */
  furnished: true as boolean,
  /** [guess] Where you come up: this far from the hatch, into the pen. Undo: any clear of the hatch. */
  upStepMetres: 2.1,
  /**
   * [guess] Where you stand to throw the lever: this far before the wall its panel stands against. The hand's walk
   * (2026-12-20): at 1.5 m the panel filled the frame. Branch home/room-art, 2026-12-22: 2.2 to 3, so the crank, the
   * town's gate over it and its words are in one frame of the hands that work it. Undo: none (a place is needed).
   */
  leverOffWallMetres: 3,
  /** Branch home/room-art: the all-clear's crank is worked from within this many metres of the way from that place to its wheel (it was reachMetres, 3, of the place alone: from the bench beside it, and not from the wheel's own side). Undo: reachMetres. */
  /** 2026-12-23 (two-1, 1028: ten seconds at it with no hand; two-3, 501): and from farther, for the hands bring you up to it as they do to a wheel, to `machineStandMetres` of the crank. */
  machineReachMetres: 2.4,
  machineStandMetres: 0.35,
  /**
   * [art] The lever's panel (zone.panel, 3 x 4 x 1.84; its stand-in 1.4 deep), against the wall, across and out from it:
   * nobody walks into it (the step-mode walk, 2026-12-20, frame 271: a hand walked 1.4 m into it and saw only grey).
   * Branch home/room-art, 2026-12-22: the all-clear in its place, 1.4 to 1.9 deep: its crank's handle stands 1.5 m out, and an
   * arm's length from it the gate it holds is still whole in the frame. Undo: none while the panel is drawn.
   */
  panel: { acrossMetres: 3, deepMetres: 1.9 },
  /**
   * [guess] 09 rule 7's window: from below, a living animal within this many metres of a hatch is at its window (the
   * head, breath on the glass); none, grass and rain. Undo: 0 (the window always shows grass).
   */
  windowMetres: 5,
} as const

/** The keeper's gate in each pen's fence (09 rule 2). */
export const KEEPER_GATE = {
  /** 541 (2026-12-27, far-11: "pushed at it 2 s, it did not give at all though it hangs in a frame"): shut, its leaf gives so far to one who walks into it, radians, and shakes on its latch by so much at first. */
  gives: { radians: 0.05, shakes: 0.028, reachMetres: 0.75 },
  /** [art] gate.wicket's man-sized leaf in its 8 m bay (art/rooms a0f70f61): the gap in the fence it shuts. Undo: any under the bay. */
  widthMetres: 1.6,
  /** [guess] E within this many metres of its middle, either side, puts you through it, a step past it. Undo: any. */
  reachMetres: 2.5,
  stepMetres: 1.2,
  /** [guess] It is never laid within this many metres of the pen's big gate's middle along the same fence. Undo: 0. */
  clearOfGateMetres: 8,
  /** R371: on the journey, nor so near a viewing deck's legs and stairs: he looked for it under them (far-5, 162; the gate stood some 8 m along). */
  clearOfDeckMetres: 11,
  /** [guess] It shows open this long after you go through it (then shut behind you). Undo: any. */
  openSeconds: 1.2,
} as const

/** The animals of a pen on their round (09 rule 3). */
export const HOLDER = {
  /** [guess] The second of a pair walks this far behind the first. Undo: 0 (side by side as they feed). */
  gapMetres: 3,
} as const

/**
 * lane/room, 2026-12-20: where the room's keys and its gate's fence are drawn (src/core/view/roomView.ts); how its tunnels,
 * lamps, doors and furniture are laid is ROOM_ART's and FURNITURE's (roomArt.ts). Heights are metres above the floor.
 */
export const ROOM_LOOK = {
  /** [art] The keeper's gate's whole span (gate.wicket, 8 m): the drawn fence stops either side of it. */
  wicketSpanMetres: 8,
  /**
   * [guess] The lever's E on the panel's face this high above the floor: just over the grip (zone.panel's grip pivot,
   * Y 1.41; "beside the wheel, gun or grip", the art's), near the eye, so it stays in the frame of a player against the
   * panel (at 2.4 m it went over the frame's top, the step-mode walk, frame 271). Branch home/room-art: 1.55 to 1.18, on
   * the crank's rim, under the gate it holds. Undo: any the frame holds.
   */
  leverKeyMetres: 1.18,
  /** [guess] The wheel's E this high above the pen's ground (the hatch's wheel is at 0.8 m). */
  wheelKeyMetres: 1.1,
  /** home/rooms: a hatch, a keeper's gate or a mast is drawn this near you (the night's fog is black by about 30 m); the gate's E this high; a mast's lamp this high (prop.mast). */
  seenMetres: 64,
  gateKeyMetres: 1.25,
  mastLampMetres: 26.7,
  /** home/rooms: the heat lamp over a pen's bed: its height, and its warm light. */
  bedLampMetres: 2.3,
  bedLampColour: 0xffa25a,
  bedLampPower: 1.6,
  /**
   * 2026-12-23: the lamp on a hatch's block (zone.hatch), so high over the pen's ground and so far behind the lid: the brightest thing in a
   * pen, and white where the bed's is a dull ember, for a player told "There. The hatch" went to the lit bed. It lights you within
   * `hatchLitMetres`, for the animals as for the picture (wayLamps.ts).
   */
  hatchLampMetres: 2.4,
  hatchLampBack: 1.05,
  /** 542: and so far aside, at the corner of its block: behind the hinge it stood in the lid's way, which never came to its height for it. */
  hatchLampAside: 1.5,
  /** 547: the kettle on its glowing plate, where a room has one, sings a little: every so many seconds, so loud, heard so far, metres. */
  kettle: { everySeconds: 2.15, volume: 0.22, metres: 9 },
  hatchLampPower: 4.6,
  hatchLitMetres: 3,
  lampColour: 0xf4f8ff,
} as const

// ---------------------------------------------------------------- every zone's room (home/rooms, 2026-12-22, R234 to R236)

/**
 * R234: how a park's pens make zones (src/core/breach/zones.ts). A zone for every `pensPerZone` pens, no fewer than `least`
 * and no more than `most`, and never one of fewer than `leastPens` pens (a room with one way in has no other way out): so
 * a park of six pens or more has three to five zones; four or five pens make two, two or three make one. Each room takes
 * ROOM's footprint, tunnels and hatch as the prototype has them: home/room-art reads the one table. [mine] all.
 */
export const ZONES = {
  pensPerZone: 3,
  least: 3,
  most: 5,
  leastPens: 2,
  mostPens: 5,
  /** A park whose zones lie far apart has fewer: while the straight way from the airstrip through them to the town's gate is longer than this. */
  tourMetres: 1250,
  /** The pencil's loop runs this far outside the zone's pens, its corners cut this long. */
  loopOutMetres: 9,
  loopCornerMetres: 22,
  /** Points tried along a fence for its keeper's gate, this far apart; its outside is ground the night's door can be walked to from. */
  gateStepMetres: 3,
} as const

/**
 * R279: the zone of an area's heart (contract/houses.ts): its own stall, and the pens nearest its mast, so that its room is come to
 * from inside it and from round it. Pens farther than `reachMetres` (to their middles) are other zones', and it takes no more than `most`. [mine]
 */
export const HEART_ZONE = { reachMetres: 190, most: 3, /** A pair kept in a stall is brought from no farther than this. */ pairMetres: 420, /** What is kept in a stall walks this far inside its walls. */ insetMetres: 1.6 } as const

/**
 * R235: what spends the night in each pen (zones.ts `holdsOf`). Every zone has at least two ways in that differ in kind, and at
 * most one pen that is open to anyone (`out` or `kept`); `openShare` of a night's zones may have one, so no zone is known to be
 * free before it is looked at. [mine]
 */
export const PEN_WAYS = {
  openShare: 0.5,
  /** A pair of hunters on its round: metres a second, how far inside the fence, and the stop at each corner to listen. */
  /** `leastRoundMetres`: a pair that slept or ate and has less of a round than this lies down again once it is let be (far-3, 2026-12-24). Undo: 0. */
  pair: { pace: 3.2, insetMetres: 10, stopSeconds: 4, leastRoundMetres: 40 },
  /** A large animal on its round, well inside its fence. */
  large: { pace: 3, insetMetres: 22, stopSeconds: 4 },
  /** A sleeper lies this far from the hatch, a feeder's kill this far, beside it along the fence: under its heat lamp it is seen from outside. */
  liesMetres: 7,
  feedsMetres: 10,
  /** Under a bed's heat lamp one stands lit this near. */
  bedLitMetres: 4,
  /** Asleep, two lie this far apart. */
  apartMetres: 2.4,
} as const

/**
 * R235: what the animals of a pen see and hear of you inside it (src/core/breach/animals/holders.ts). Outside its fence they mind
 * nobody. A pair sees and hears as every prowling pair does (PROWLERS); a large animal sees `largeMetres`, half crouched. Each thing you do carries `metres` and stirs a sleeping or
 * feeding animal by `share` (a second, or at once for a gate and a lid) at no distance, falling to nothing at `metres`;
 * left in quiet it settles by `settlesPerSecond`. At `stirsAt` it sighs and shifts, which is the warning; at 1 it is up. One
 * awake on its round comes to look at a gate or a wheel it hears. A wheel turned crouched turns `quietWheel` as fast and
 * carries less. A shot, and the siren, wake every animal of the zone's pens. [mine] all; undo: any.
 */
export const KEEPER_EARS = {
  largeMetres: 18,
  walk: { metres: 9, share: 0.35 },
  run: { metres: 28, share: 1.2 },
  crouch: { metres: 2.5, share: 0.2 },
  gate: { metres: 18, share: 0.6 },
  wheel: { metres: 16, share: 0.5 },
  wheelQuiet: { metres: 8, share: 0.16 },
  lid: { metres: 10, share: 0.12 },
  quietWheel: 0.5,
  settlesPerSecond: 0.04,
  stirsAt: 0.45,
  stirsAgainSeconds: 3,
  /** A round into a large animal of a pen stuns it (GUARD_SCENE's stun and rise), and it then keeps to the far corner for this long. */
  stunnedKeepsAwaySeconds: 40,
} as const

/**
 * R236: the all-clear. A siren wound by hand: E held at the machine turns its crank, its note climbs, and wound for
 * `seconds` it holds the steady note by itself for `holdsSeconds`, which is what an all-clear is; let go before that it runs
 * down `fallsShare` as fast as it climbed. It is heard over the room from `heardFromSeconds` of winding on: every
 * `callSeconds` it calls the nearest pair within `earshotMetres` of the mast to the mast (as a horn calls, RELAY_SEARCH), and
 * the animals of the zone's own pens go to stand over their hatches for `hatchSeconds` after it. `answerSeconds` after the steady
 * note begins the bolt of the town's gate that this room held drops on the machine's own little gate, seen and heard there. [mine] all.
 */
export const ALL_CLEAR = {
  seconds: 10,
  fallsShare: 0.5,
  heardFromSeconds: 1.5,
  callSeconds: 3.5,
  earshotMetres: 96,
  holdsSeconds: 6,
  /**
   * 2026-12-24 (far-3: "they never leave"; it was 22 for all alike, gone before anyone had walked a tunnel to them): each stays its own time after the last of the siren, no two
   * hatches of a room alike, and goes: one heard overhead is worth a wait, and never a long one.
   */
  hatchSeconds: [26, 62],
  /** 2026-12-23: soon enough that you still stand before the machine whose little gate drops the bolt (it was 3, and from the town). */
  answerSeconds: 1.5,
  /** Playtest day-3, 2026-12-26: he wound six of the ten seconds, saw the bolt drawn apart, and walked three quarters of the landing to a gate that stayed shut and said nothing. The bolt strains
   * by `strains` of its way while he winds and springs apart in `springs` seconds as it holds; who lets go tells himself what it wants, not oftener than `bidEvery` seconds. */
  strains: 0.08,
  springs: 0.3,
  bidEvery: 20,
} as const

/** R235, 09 rule 7: an animal awake to you, or searching within `searchMetres`, as you go down waits at that hatch, `offMetres` from it, this long. [09] about 3 minutes. */
/** `sure`: how sure a pair that lay at the hatch is of you as you come up beside it (PairMind.sure): short of coming, so it warns first. */
export const HATCH_WATCH = { seconds: 180, searchMetres: 24, offMetres: 2.6, sure: 0.6 } as const

/**
 * The moves the hands and feet make by themselves, seconds: through a keeper's gate, down and up a ladder, up it to look and back. [mine] Undo: 0 (at once).
 * 2026-12-23: down was 1.6, half as long as the rungs are heard; it is over the rim and then down.
 */
export const ROOM_MOVES = { gate: 0.8, down: 2.4, up: 0.7, peek: 1, back: 0.7 } as const

/**
 * 540 (2026-12-27, far-11: "TOO SHORT: I wanted to look down that shaft with wet palms, and was at the bottom before I had looked"): the first time in a night he goes down, one thing after the other, seconds: the
 * `lid` over, over the `rim`, and down the `ladder` hand under hand, so many `rungs`, resting on each for the last share `rests` of it. His look is his own till the last `turns` of it, in which he comes round to
 * the tunnel. Nothing can reach him from the first of it on. Undo: `on` false.
 */
export const FIRST_DOWN = { on: true, lid: 1.5, rim: 0.8, ladder: 3, rungs: 7, rests: 0.3, turns: 1.1 } as const

/**
 * On a ladder you are in its shaft and nowhere else (2026-12-23: the way down cut slantwise through the shaft's wall, and a player saw it from
 * outside, in black): the share of going down that takes you over the hatch's rim to the middle of the shaft, the rest straight down;
 * of going up to look, to the ladder's foot. `sideMetres`: come at from behind, the lid standing open there is gone round this far out.
 */
export const LADDER = { rimShare: 1 / 3, footShare: 0.3, sideMetres: 1.45 } as const

/** Looking out from under the lid: the eye's height over the pen's ground, and how far up or down of level it can look, radians (looking at the ladder as you climb, you would else see only the ground at your chin). [mine] */
export const HATCH_PEEK = { eyeMetres: 0.5, pitchMost: 0.1 } as const

/**
 * R266: when each thing is first met (src/core/breach/firstTimes.ts), within `degrees` of the middle of your look. `low`: a calm hunter
 * you see `over` its feet, this far off: nearer and it is no time to talk, farther and the fog has it. `hatch`: a hatch in plain sight,
 * within `degrees` of its own of the middle of your look and nearer to it than any lit bed. `eye` (R348, the coordinating session's, 2026-12-24): after so many `misses` from the hip at an
 * animal seen within `metres` and `degrees` of the look, and no later than `withinSeconds` after the last of them, once nothing hunts you. Undo: `misses` Infinity.
 */
export const FIRST_TIMES = { /** 594: so long after his hand has closed on it he says what a bandage is; not of one taken longer ago than twice that and a half. */ rollSeconds: 0.7, degrees: 30, low: { metres: [16, 30] as readonly [number, number], over: 1 }, hatch: { metres: 15, over: 1, degrees: 16 }, eye: { misses: 2, metres: 30, degrees: 20, over: 0.6, withinSeconds: 45 } } as const

/** 342, 361: how one of his men is heard of before any has come for him (breach/menHeard.ts): so many seconds of his night after the roll call, or after the one before; with nothing after him for `calm` seconds, no hunter nearer than `clear` metres, and not so soon after he has woken. [guess] all. */
export const MEN_HEARD = { after: [150, 420, 600, 720], calm: 15, clear: 30, woke: 25 } as const

/** R234, R266: what is written by a zone's loop on the paper: the thing itself, as you say it at the lockdown. [mine] */
export const ZONE_NAME = "Keepers' room"

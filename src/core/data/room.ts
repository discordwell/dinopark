/**
 * Prototype 1 of docs/design/09-zones-and-screens.md (section 14 step 7): one zone's room behind the map's night
 * (src/contract/room.ts). Its one table of constants. Every number is marked with whose it is: [09] the design round's
 * (09 and the 08 it keeps), [art] the size `art/rooms` gave its piece (a0f70f61, not yet accepted), [guess] this lane's
 * where neither gives one. Each says its undo. Read only under `BreachLevel.room`.
 */
import { PLAYER } from './breach.ts'

/** Which part of the site is the zone, and where its room goes. */
export const ROOM_ZONE = {
  /**
   * [09] section 4: "A test park is four quarters, each room under its pens' middle." The site cut into this many zones
   * across and down; the prototype's one zone is the quarter whose pens (by their middles) are most, ties to the quarter
   * nearest the night's door. Undo: any split; 1 and 1 makes the whole site one zone.
   */
  across: 2,
  down: 2,
} as const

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
  tunnelWidthMetres: 2.4,
  /**
   * [guess] The hatch stands this far in from the pen's fence, at the side of the pen nearest the room ("Three pens back
   * onto a low concrete block, each with a keeper's gate and a round steel hatch", 09 section 2). Undo: any under half a pen.
   */
  hatchInsetMetres: 7,
  /** home/rooms: the block the hatch stands on stops a walk this far round its middle; the mast's foot likewise. [guess] Undo: 0. (`&room=1` has neither.) */
  hatchBodyMetres: 0.9,
  mastBodyMetres: 0.6,
  /** [guess] The hatch, its wheel and the lever are worked from within this many metres (the rack's, PLAYER.useRangeMetres). Undo: any. */
  reachMetres: PLAYER.useRangeMetres,
  /** [09] rule 2, 08 section 5.3: "Turning the wheel takes time, about 3 seconds". It keeps its turn when let go. Undo: 0 (a press opens it). */
  wheelSeconds: 3,
  /**
   * [guess] With the wheel turned the hatch opens a hand's width first (09 rule 2: "it opens a hand's width to listen"); E
   * still held this long after, or pressed again, takes you down the ladder (from below: up it). Undo: 0 (straight through).
   */
  ajarSeconds: 1,
  /** [09] rule 8: "The sensor: a lever held 3 s." Undo: any. */
  leverSeconds: 3,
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
  /** Branch home/room-art: the all-clear's crank is worked from within this many metres of that place (it was reachMetres, 3: from the bench beside it). Undo: reachMetres. */
  machineReachMetres: 1.7,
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
  /** [art] gate.wicket's man-sized leaf in its 8 m bay (art/rooms a0f70f61): the gap in the fence it shuts. Undo: any under the bay. */
  widthMetres: 1.6,
  /** [guess] E within this many metres of its middle, either side, puts you through it, a step past it. Undo: any. */
  reachMetres: 2.5,
  stepMetres: 1.2,
  /** [guess] It is never laid within this many metres of the pen's big gate's middle along the same fence. Undo: 0. */
  clearOfGateMetres: 8,
  /** [guess] It shows open this long after you go through it (then shut behind you). Undo: any. */
  openSeconds: 1.2,
} as const

/** The held pen's pair (09 rule 3). */
export const HOLDER = {
  /** [09] rule 3: "The holder walks its fence, a round of about 50 s (raptors) or 70 s (large animals)." Undo: today's stay at home. */
  roundSeconds: { pack: 50, large: 70 },
  /** [guess] The round runs this far inside the fence. Undo: any under half a pen. */
  insetMetres: 4,
  /** [guess] The second of the pair walks this far behind the first. Undo: 0 (side by side as they feed). */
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
  lampColour: 0xf4f8ff,
} as const

// ---------------------------------------------------------------- every zone's room (home/rooms, 2026-12-22: `&rooms=1`, R234 to R236)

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
  pair: { pace: 3.2, insetMetres: 10, stopSeconds: 4 },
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
 * the animals of the zone's own pens go to stand over their hatches until `hatchSeconds` after it. The town's gate
 * answers `answerSeconds` after the steady note begins. [mine] all.
 */
export const ALL_CLEAR = {
  seconds: 10,
  fallsShare: 0.5,
  heardFromSeconds: 1.5,
  callSeconds: 3.5,
  earshotMetres: 96,
  holdsSeconds: 6,
  hatchSeconds: 22,
  answerSeconds: 3,
  /** ... and is heard from its own side, as far off as this at most: its bolts are heavy, and the night is quiet for them. */
  answerFromMetres: 34,
} as const

/** R235, 09 rule 7: an animal awake to you, or searching within `searchMetres`, as you go down waits at that hatch, `offMetres` from it, this long. [09] about 3 minutes. */
/** `sure`: how sure a pair that lay at the hatch is of you as you come up beside it (PairMind.sure): short of coming, so it warns first. */
export const HATCH_WATCH = { seconds: 180, searchMetres: 24, offMetres: 2.6, sure: 0.6 } as const

/** The moves the hands and feet make by themselves, seconds: through a keeper's gate, down and up a ladder, up it to look and back. [mine] Undo: 0 (at once). */
export const ROOM_MOVES = { gate: 0.8, down: 1.6, up: 0.7, peek: 1, back: 0.7 } as const

/** Looking out from under the lid: the eye's height over the pen's ground, and how far up or down of level it can look, radians (looking at the ladder as you climb, you would else see only the ground at your chin). [mine] */
export const HATCH_PEEK = { eyeMetres: 0.5, pitchMost: 0.1 } as const

/** R234: what the paper calls a zone's ring, and the plate on its keeper's gates: the thing itself. [mine] */
export const ZONE_NAME = 'Keepers'

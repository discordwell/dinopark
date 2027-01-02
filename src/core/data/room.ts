/**
 * The keepers' rooms under every zone's pens on the one night (src/contract/room.ts; notes/design/09-zones-and-screens.md,
 * notes/design/round-13/night-rules.md): one table of constants. Every number is marked with whose it is: [09] the design round's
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
  /** [guess] The hatch, its handle and the terminal are worked from within this many metres (the rack's, PLAYER.useRangeMetres). Undo: any. */
  reachMetres: PLAYER.useRangeMetres,
  /**
   * [09] rule 2, 08 section 5.3: "Turning the wheel takes time, about 3 seconds". It keeps its turn when let go. Undo: 0 (a press opens it). Since R447 it is a handle sunk in the lid (ROOM_ART.grip.handle), as long and as loud; `wheel`
   * here, in the rules' names and in every kept game (`zones[].wheels`) is that handle.
   */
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
  /**
   * A hall's terminal (data/terminal.ts) answers from within this many metres of the way from that place to its front, and his feet bring him up to it.
   * 2026-12-23 (two-1, 1028: ten seconds at the machine with no hand; two-3, 501).
   */
  machineReachMetres: 2.4,
  /**
   * The floor the terminal and what stands to either side of it take, against the wall, across and out from it (keeper.terminal, keeper.beside): nobody walks into it. R447: 1.05 deep; the
   * siren's cabinet with its crank took 1.9. Undo: none while they are drawn.
   */
  panel: { acrossMetres: 3, deepMetres: 1.05 },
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
  /** Where his hand goes to a hall's terminal: the edge of its casing, so high over the floor. */
  leverKeyMetres: 1.2,
  /** [guess] The handle's E this high above the pen's ground (it lies at 0.8 m). */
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
   * 2026-12-23: the lamp by the way down (on a hatch's block till 2026-12-30), so high over the pen's ground: the brightest thing in a
   * pen, and white where the bed's is a dull ember, for a player told "There. The hatch" went to the lit bed. It lights you within
   * `hatchLitMetres`, for the animals as for the picture (wayLamps.ts).
   */
  hatchLampMetres: 2.4,
  /** 547: the kettle on its glowing plate, where a room has one, sings a little: every so many seconds, so loud, heard so far, metres. */
  kettle: { everySeconds: 2.15, volume: 0.22, metres: 9 },
  hatchLampPower: 4.6,
  hatchLitMetres: 3,
  lampColour: 0xf4f8ff,
} as const

/**
 * 2027-01-01, the owner's (2026-12-31: "we can make the door into the keeper's room a bit more obvious, like a sign that says "Keepers only beyond this point" and a light. Or just a subtle light over the door; that's what games usually do!"): the one small lamp over every door that
 * leads to a keepers' hall (breach/waysDown.ts), an ordinary one, in the colour of the tunnels'. Its light falls on the door and a little on the ground before it (looks/brochure/lights.ts `door`): one is to notice the door, and not the lamp. `hangs`: at each kind so far out from the
 * middle of it and so high over its floor; over a hut's board, which hangs over its door, so that it lights both, and there its light goes as far as a tunnel lamp's (view/waysDownView.ts).
 */
export const DOWN_LAMP = {
  power: 3.4, /** A hut's, which stands alone in the open: at 3.4 it was darker from ten metres than the lamp it took the place of (2027-01-01). */ hut: 7, /** Its lowest point so far under its bulb. */ foot: 0.08,
  hangs: {
    round: { out: 0.5, up: 2.95 }, bars: { out: 0.6, up: 2.3 }, door: { out: 0.95, up: 4.5 }, station: { out: 0.25, up: 2.45 },
    feed: { out: 0.3, up: 3.2 }, nest: { out: 0.3, up: 3.2 }, nets: { out: 0.3, up: 3 }, tunnel: { out: 0.36, up: 2.02 },
  },
} as const
/** keeper.down's variant for each, in the order of `hangs`. */
export const DOWN_ART = { round: 0, bars: 1, door: 2, station: 3, feed: 4, nest: 5, nets: 6, tunnel: 7 } as const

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
  /** `gratesSeconds`: it halts so long on an iron grate its round goes over, and one that something held up on its way there comes up with its round and is on it too. */
  large: { pace: 3, insetMetres: 22, stopSeconds: 4, gratesSeconds: 2 },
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
 * feeding animal by `share` (a second, or at once for a gate) at no distance, falling to nothing at `metres`;
 * left in quiet it settles by `settlesPerSecond`. At `stirsAt` it sighs and shifts, which is the warning; at 1 it is up. One
 * awake on its round comes to look at a gate it hears. A shot, and the horns, wake every animal of the zone's pens. [mine] all; undo: any.
 */
export const KEEPER_EARS = {
  largeMetres: 18,
  walk: { metres: 9, share: 0.35 },
  run: { metres: 28, share: 1.2 },
  crouch: { metres: 2.5, share: 0.2 },
  gate: { metres: 18, share: 0.6 },
  /** The bars of an arch, wound up. */
  arch: { metres: 26, share: 0.5 },
  settlesPerSecond: 0.04,
  stirsAt: 0.45,
  stirsAgainSeconds: 3,
  /** A round into a large animal of a pen stuns it (GUARD_SCENE's stun and rise), and it then keeps to the far corner for this long. */
  stunnedKeepsAwaySeconds: 40,
} as const

/** R235, 09 rule 7: an animal awake to you, or searching within `searchMetres`, as you go in by a round door waits at it, `offMetres` from it, this long. [09] about 3 minutes. */
/** `sure`: how sure a pair that lay at the door is of you as you come out beside it (PairMind.sure): short of coming, so it warns first. */
export const DOOR_WATCH = { seconds: 180, searchMetres: 24, offMetres: 2.6, sure: 0.6 } as const

/** The moves the hands and feet make by themselves, seconds: through a gate or a round door, under the bars of an arch, down the stair of a hall (longer the first time tonight: 540, "I wanted to look down that shaft with wet palms, and was at the bottom before I had looked") and up it. [mine] Undo: 0 (at once). */
export const ROOM_MOVES = { gate: 0.8, down: 2.4, firstDown: 4.2, up: 1.7, /** Over the earth under a hole in a tunnel. */ climb: 1.5 } as const
/**
 * Down a well: he steps over its middle first and then goes straight down, `steps` of the time for that, and by `turned` he looks the only way there is at its foot; up it the other way about. On one slant from the door to the
 * foot he went through the earth beside the well and saw a bare drum from without (look from outside, version 336).
 */
export const WELL = { steps: 0.24, turned: 0.45 } as const

/** The bars the alarm let down in the arch of a yard (the coordinating session, 2026-12-30: they open from inside alone, and he winds them up from below): the seconds of it, held; how far to either side of them one stands who winds them; and from how far his hand comes up at them, which is as far as at the door of a hall beside them (2027-01-01: one faced them 1.9 metres off, wrote "no hand comes up" and went 300 metres round). E held from there walks him up to them. [mine] */
export const ARCH = { seconds: 3.4, windsMetres: 1.5, reachMetres: 3, /** So much of the bars still hangs out of their slot when they are up (assets/gate.bars.ts). */ left: 0.06 } as const

/**
 * R266: when each thing is first met (src/core/breach/firstTimes.ts), within `degrees` of the middle of your look. `low`: a calm hunter
 * you see `over` its feet, this far off: nearer and it is no time to talk, farther and the fog has it. `eye` (R348, the coordinating session's, 2026-12-24): after so many `misses` from the hip at an
 * animal seen within `metres` and `degrees` of the look, and no later than `withinSeconds` after the last of them, once nothing hunts you. Undo: `misses` Infinity.
 */
export const FIRST_TIMES = { /** 594: so long after his hand has closed on it he says what a bandage is; not of one taken longer ago than twice that and a half. */ rollSeconds: 0.7, degrees: 30, low: { metres: [16, 30] as readonly [number, number], over: 1 }, eye: { misses: 2, metres: 30, degrees: 20, over: 0.6, withinSeconds: 45 } } as const

/** 342, 361: how one of his men is heard of before any has come for him (breach/menHeard.ts): so many seconds of his night after the roll call, or after the one before; with nothing after him for `calm` seconds, no hunter nearer than `clear` metres, and not so soon after he has woken. [guess] all. */
export const MEN_HEARD = { after: [150, 420, 600, 720], calm: 15, clear: 30, woke: 25 } as const

/** R234, R266: what he writes on the paper where the way down to a zone's room is: the thing itself, as you say it at the lockdown. [mine] */
export const ZONE_NAME = "Keepers' room"

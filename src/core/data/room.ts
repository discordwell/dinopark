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
  /** [guess] Where you come up: this far from the hatch, into the pen. Undo: any clear of the hatch. */
  upStepMetres: 1.5,
  /**
   * [guess] Where you stand to throw the lever: this far before the wall its panel stands against. The hand's walk
   * (2026-12-20): at 1.5 m the panel filled the frame. Branch home/room-art, 2026-12-22: 2.2 to 2.8, so the crank, the
   * town's gate over it and its words are in one frame of the hands that work it. Undo: none (a place is needed).
   */
  leverOffWallMetres: 2.8,
  /**
   * [art] The lever's panel (zone.panel, 3 x 4 x 1.84; its stand-in 1.4 deep), against the wall, across and out from it:
   * nobody walks into it (the step-mode walk, 2026-12-20, frame 271: a hand walked 1.4 m into it and saw only grey).
   * Undo: none while the panel is drawn.
   */
  panel: { acrossMetres: 3, deepMetres: 1.4 },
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
 * lane/room, 2026-12-20: how prototype 1's grey stand-ins are laid (src/core/view/roomView.ts). Heights are metres above the
 * room's floor (ROOM.floorDepthMetres under the ground); widths are the stand-ins' own (the asset list's standin.room.*).
 */
export const ROOM_LOOK = {
  /** [art] The tunnel's inside height and width (standin.room.tunnel). */
  tunnelHeightMetres: 3,
  tunnelWidthMetres: 3.2,
  /** [guess] How far a tunnel runs on past its ladder to its blind end. Undo: 0 (the cap at the ladder). */
  pastLadderMetres: 1.5,
  /** [art] The keeper's gate's whole span (gate.wicket, 8 m): the drawn fence stops either side of it. */
  wicketSpanMetres: 8,
  /**
   * [guess] The lever's E on the panel's face this high above the floor: just over the grip (zone.panel's grip pivot,
   * Y 1.41; "beside the wheel, gun or grip", the art's), near the eye, so it stays in the frame of a player against the
   * panel (at 2.4 m it went over the frame's top, the step-mode walk, frame 271). Branch home/room-art: 1.55 to 1.18, on
   * the crank's rim, under the gate it holds. Undo: any the frame holds.
   */
  leverKeyMetres: 1.18,
  /** [guess] The wheel's E this high above the pen's ground (the stand-in's wheel is at 0.8 m). */
  wheelKeyMetres: 1.1,
  /**
   * [guess] The room's lamps (the look's lamp model lights the stand-ins by them, reach 9 m): a grid `across` by `down`
   * over its floor, this high above it, and one every `tunnelEveryMetres` along each tunnel from its ladder; at most
   * `most` of them, the nearest you, for the look's 16 slots. The hand's walk (2026-12-20): two lamps left the room a dim
   * grey void round the eye's light.
   */
  lampMetres: 3.6,
  lampsAcross: 3,
  lampsDown: 2,
  tunnelEveryMetres: 7,
  most: 12,
  lampColour: 0xf4f8ff,
} as const

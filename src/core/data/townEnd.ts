/**
 * What lies past the town's gate on the night across the island (ruling R355): the way down out of it, the first of the town's street, its
 * first lamp and who stands by it. A playtester (far-4) had been promised a town with lit windows by the board of the last siren, ran out
 * through the gate and got ten seconds of dark road and a card: "I never saw a house, a light or a person."
 *
 * Places are in the gate's own frame as he goes out: `s` metres past its line, `side` metres to his right (negative: his left). Every
 * number a [guess] until somebody has walked it. Undo: `TOWN_END.on` false (the dark road and the card, as on 2026-12-24).
 */

/** What a house of the town is drawn as; its place in TOWN_HOUSES is the variant of `town.house`. */
export type TownMake = 'gable' | 'long' | 'balcony' | 'shop' | 'steps'

/** A window of a house's front, or its door: its middle from the front's middle (`x` to the right of who looks at it) and over the ground, its half width and half height, metres. */
export interface TownPane { readonly x: number; readonly y: number; readonly w: number; readonly h: number }

export interface TownHouse {
  readonly make: TownMake
  /** Half its front and half its depth, its eaves and its ridge over the ground at its foot. The front looks along +Z. */
  readonly half: { readonly x: number; readonly z: number }
  readonly eaves: number
  readonly ridge: number
  readonly windows: readonly TownPane[]
  readonly door: TownPane
}

export const TOWN_HOUSES: readonly TownHouse[] = [
  { make: 'gable', half: { x: 3, z: 4.4 }, eaves: 5, ridge: 7.6, windows: [{ x: -1.25, y: 1.55, w: 0.55, h: 0.7 }, { x: -1.2, y: 4.05, w: 0.5, h: 0.65 }, { x: 1.2, y: 4.05, w: 0.5, h: 0.65 }], door: { x: 1.2, y: 1.05, w: 0.5, h: 1.05 } },
  { make: 'long', half: { x: 5.4, z: 3 }, eaves: 2.9, ridge: 4.7, windows: [{ x: -3.6, y: 1.5, w: 0.65, h: 0.6 }, { x: -1.6, y: 1.5, w: 0.65, h: 0.6 }, { x: 3.4, y: 1.5, w: 0.65, h: 0.6 }], door: { x: 0.9, y: 1.05, w: 0.5, h: 1.05 } },
  { make: 'balcony', half: { x: 3.9, z: 3.8 }, eaves: 5.7, ridge: 7.5, windows: [{ x: -2.1, y: 1.5, w: 0.65, h: 0.7 }, { x: -2, y: 4.2, w: 0.5, h: 0.95 }, { x: 1.9, y: 4.2, w: 0.5, h: 0.95 }], door: { x: 1.3, y: 1.05, w: 0.5, h: 1.05 } },
  { make: 'shop', half: { x: 3.6, z: 4 }, eaves: 4.9, ridge: 5.5, windows: [{ x: -1.2, y: 1.45, w: 1.5, h: 0.8 }, { x: 1.4, y: 3.9, w: 0.55, h: 0.6 }], door: { x: 2.2, y: 1.05, w: 0.5, h: 1.05 } },
  { make: 'steps', half: { x: 2.8, z: 2.7 }, eaves: 4.2, ridge: 5.9, windows: [{ x: -1.1, y: 2.85, w: 0.5, h: 0.6 }], door: { x: 1.1, y: 2.35, w: 0.45, h: 1 } },
]

/** One end of a wall between two houses. */
export type TownCorner = { readonly end: 1 | -1 } | { readonly house: number; readonly x: 1 | -1 }

export const TOWN_END = {
  on: true as boolean,
  /** The middle of the way down, as [s, side]. It bends, so that the street comes round into sight and is no picture hung at its end. */
  way: [[0, 0], [12, 0], [27, 1.2], [48, 4], [64, 4.6], [78, 1.6], [91, -2.4], [104, -5.6], [116, -12], [128, -21]] as readonly (readonly [number, number])[],
  half: 2.9,
  /** Lanes off it, whose ground is as low as the street's: they make its floor as wide as a village. [s, side, down as a share of `falls.by`]. */
  lanes: [
    { half: 1.9, at: [[82, 1], [85, 13], [83, 25], [78, 33]], from: 1, to: 0.72 },
    { half: 1.9, at: [[94, -4], [96, -16], [91, -29]], from: 1, to: 0.8 },
    { half: 2.4, at: [[104, -4], [110, 6], [119, 10]], from: 1, to: 1 },
  ] as readonly { readonly half: number; readonly at: readonly (readonly [number, number])[]; readonly from: number; readonly to: number }[],
  /** It goes down between these, so far. */
  falls: { from: 12, to: 86, by: 8.6 },
  /** How far past the ground's edge the land is laid there, in place of ROAD_LIES.beyond.metres. */
  beyond: 130,
  /** Where no bank rises beside it, so that he sees down it: from here to there, each so wide, so far to each side. */
  open: { from: 16, to: 128, every: 9, radius: 9.5, aside: 12 },
  /** Dry stone walls along it to its first house: their ends, how far off the middle, how thick and how high. */
  walls: { from: 17, to: 68, off: 4.5, thick: 0.5, high: 0.95, bay: 3 },
  /** And the same stones close the gaps between its houses, from one's front corner (house, -1: the one on the left of who looks at it) to the next one's, or from the end of the way's own wall (`end`: 1 the right, -1 the left): the town is shut up for the night. */
  closed: [[{ end: 1 }, { house: 0, x: 1 }], [{ house: 0, x: -1 }, { house: 2, x: 1 }], [{ end: -1 }, { house: 1, x: -1 }], [{ house: 1, x: 1 }, { house: 3, x: -1 }], [{ house: 3, x: 1 }, { house: 5, x: -1 }]] as readonly (readonly [TownCorner, TownCorner])[],
  /** The houses: make, where, and `turn` (radians) from looking square across the way at him who comes: 0 looks back up the way at the gate, + to its own left. */
  houses: [
    { make: 'long', s: 72.5, side: 12.6, turn: -1.2 },
    { make: 'gable', s: 78, side: -7.4, turn: 1.15 },
    { make: 'balcony', s: 90.5, side: 9.4, turn: -1.1 },
    { make: 'shop', s: 91.5, side: -11.4, turn: 0.95 },
    { make: 'gable', s: 108, side: 0.6, turn: -0.12 },
    { make: 'balcony', s: 105, side: -14.6, turn: 0.75 },
    { make: 'steps', s: 84, side: 23.5, turn: -0.75 },
    { make: 'steps', s: 86, side: -24.5, turn: 0.7 },
    { make: 'long', s: 118, side: -5.5, turn: 0.1 },
    { make: 'shop', s: 116, side: 13, turn: -0.35 },
  ] as readonly { readonly make: TownMake; readonly s: number; readonly side: number; readonly turn: number }[],
  /** The lamps beside the way, which burn as the gate parts and go out as it slams, and are not lit again; how far off its middle. */
  lamps: { at: [13, 22, 32, 44, 57], off: 5.5, /** Seconds after he passed: as its leaves meet. */ out: 3 },
  /** Its first lamp, and where each of his men stands, by roster place: a few steps past it, so that its light is on their faces. Each keeps his own, so that where one is dead there is a gap. */
  lamp: { s: 92.5, side: 2.2 },
  stand: [[94.3, -0.6], [95.2, -2.3], [94, 1.1], [96.7, -1], [94.4, -4.3], [97, -3.7]] as readonly (readonly [number, number])[],

  /** Seconds from his passing to the first of it: after the slam, or after the last blow, there is nothing for so long. */
  dark: { quiet: 6.2, struck: 5.4 },
  /** His breath in it, as heavy as when he is a little out of it (BREATH_LEFT), till so long after the first window, and gone over so long. */
  breath: { heavy: 0.4, till: 2.5, fades: 6 },
  /** It waits until he looks that way, within so many radians, or has gone down so far with his back to it. */
  looks: { within: 0.95, orPast: 40 },
  /** The air opens over the hollow, from so long after the first window to so long after it, to so much (FirstPersonView.over). */
  opens: { from: 0.3, to: 7.5, over: 1.55 },
  /** Which windows are lit, seconds after the first: house, window. Somebody opens the shutters, one house after another, now that the sirens have given the all-clear. */
  windows: [[4, 1, 0], [2, 1, 1.9], [1, 1, 4.4], [6, 0, 5.3], [3, 1, 6.9], [0, 1, 7.6], [5, 2, 8.8], [7, 0, 9.4], [1, 0, 12.4]] as readonly (readonly [house: number, window: number, at: number])[],
  shutter: { seconds: 0.45, /** How loud each is made: the first is eighty metres off. */ volume: [2.4, 1.5, 1.1, 1, 0.8] },
  /** And the first lamp, which goes out again for these moments before it holds. */
  lampAt: 5.9,
  lampStutters: [[0.1, 0.34], [0.5, 0.6]] as readonly (readonly [number, number])[],
  /** They call their names as he comes this near the lamp, no sooner after it is lit than this. Between two names so long. */
  call: { metres: 28, after: 0.9, gap: 0.45 },
  /** Nobody left: the door of this house opens as he comes this near the lamp. */
  door: { house: 4, metres: 19, seconds: 0.9 },
  /** So near the lamp, in the street, he is in its light, and it grows dark, once the last but `left` of the names is said, or `since` seconds after the door; and wherever he has gone past it. */
  light: { metres: 7.6, aside: 5.5, left: 1, sinceDoor: 2.6 },
  /** To black over the first, and black for the rest, before the card. */
  fade: { black: 1.7, card: 3.1 },
  /** He goes no farther: the last of the street, and to each side of its middle where no house stands before that. */
  most: { s: 109, side: 7.5 },
} as const

/**
 * The night's two-legged animals in numbers: how each is built and how it holds itself in all it does. The night's look draws
 * them from these (src/game/horror: body.ts, species.ts, pose.ts), and a round meets the same body (src/core/breach/nightBody.ts),
 * so that what the picture shows under its middle is what is hit. Lengths are metres in the animal's own frame at scale 1, its
 * hips over the origin, its front +Z.
 */
import type { AssetName, ClipName } from '../../contract/asset-names.ts'
import type { PackSpecies, SpeciesId } from '../../contract/park.ts'

/**
 * How each doing holds the body, over its own hip height: `h` hips, `pitch` the back (nose down), `up` and `ahead` the skull's
 * hinge from where the body was cut, `lean` the hips' shift ahead. `still`: no breath, no sway.
 */
export interface Hold { readonly h: number; readonly pitch: number; readonly up: number; readonly ahead: number; readonly lean: number; readonly gape: number; readonly still: number; readonly arm: number; readonly tail: number }
export type HoldName = 'ease' | 'walk' | 'look' | 'warn' | 'coil' | 'run' | 'spring' | 'feed' | 'track' | 'scent' | 'stare' | 'guard' | 'call' | 'cry' | 'down'

/** A cross section of the body: how far along (z), how high over the hip (y), half its width, half its height. */
export type Ring = readonly [z: number, y: number, w: number, h: number]
export interface Frame {
  /** How much larger it is drawn than the day's animal: held this low, one of the day's size would look up at you. */
  readonly grow: number
  /** Nothing it eats is you: it feeds as it stands about, watches you come, and its eyes give your light nothing back. */
  readonly gentle?: true
  /** Hip height standing at ease, and half the gap between the hips. */
  readonly hip: number
  readonly hipX: number
  readonly leg: { readonly thigh: number; readonly shin: number; readonly meta: number; readonly toes: number; readonly thick: number }
  /** Tail's end to nape. */
  readonly spine: readonly Ring[]
  /** Which ring each spine bone sits at (tail's end first, the skull last; may fall between two). */
  readonly at: readonly number[]
  /** Where the skull hinges on the nape. */
  readonly hinge: readonly [y: number, z: number]
  /** How high that hinge is over the ground with the snout on it, the head bent down to its food or a scent: a share of the hip's height over 0.88 (nightBody.ts `bentOf`). */
  readonly snout: number
  /** How it holds itself where that is not a hunter's way (HOLDS). */
  readonly holds?: Readonly<Partial<Record<HoldName, Hold>>>
}

/** A hunter's holds; a kind's own (`Build.holds`) stand before them. */
export const HOLDS = {
  ease: { h: 0.93, pitch: 0.02, up: -0.12, ahead: 0.06, lean: 0, gape: 0, still: 0, arm: 0, tail: 0.02 },
  walk: { h: 0.88, pitch: 0.05, up: -0.2, ahead: 0.1, lean: 0.02, gape: 0, still: 0, arm: 0, tail: 0.03 },
  look: { h: 0.96, pitch: -0.05, up: 0.02, ahead: 0, lean: 0, gape: 0, still: 0.6, arm: 0, tail: 0.0 },
  warn: { h: 0.78, pitch: 0.12, up: -0.32, ahead: 0.04, lean: -0.03, gape: 0, still: 1, arm: 0, tail: 0.05 },
  coil: { h: 0.7, pitch: 0.16, up: -0.34, ahead: 0.04, lean: -0.15, gape: 0, still: 1, arm: 0.12, tail: 0.04 },
  run: { h: 0.88, pitch: 0.06, up: -0.24, ahead: 0.12, lean: 0.06, gape: 0.05, still: 0, arm: 0.1, tail: -0.02 },
  spring: { h: 0.86, pitch: 0.04, up: -0.3, ahead: 0.2, lean: 0.12, gape: 0.85, still: 0, arm: 1, tail: 0.05 },
  feed: { h: 0.78, pitch: 0.44, up: 0, ahead: 0, lean: -0.04, gape: 0.12, still: 0, arm: 0, tail: 0.3 },
  // What a hunter does that no day's clip has (R267): on your track, its head low and going from side to side; its nose on the ground where you
  // were; low and still, its eyes on a place; and over a hatch, its head down to the glass.
  track: { h: 0.84, pitch: 0.17, up: -0.42, ahead: 0.12, lean: 0.04, gape: 0, still: 0, arm: 0, tail: 0.08 },
  scent: { h: 0.8, pitch: 0.36, up: 0, ahead: 0, lean: -0.02, gape: 0, still: 0.4, arm: 0, tail: 0.24 },
  stare: { h: 0.8, pitch: 0.1, up: -0.28, ahead: 0.05, lean: -0.03, gape: 0, still: 1, arm: 0, tail: 0.05 },
  // Its long call, given up: its neck up and out, its throat open, the back as level as it was.
  call: { h: 0.98, pitch: -0.1, up: 0.13, ahead: -0.04, lean: -0.02, gape: 0.42, still: 1, arm: 0, tail: -0.03 },
  guard: { h: 0.72, pitch: 0.34, up: 0, ahead: 0, lean: -0.05, gape: 0, still: 0.8, arm: 0, tail: 0.2 },
  // R423, a round in its tail or a foot: thrown round at whoever fired, its throat open at him; and let down on its folded legs, its head up, where it has dragged itself.
  // As high as his own eyes: lower, two metres before him, it screamed behind his gun and his hands.
  cry: { h: 1, pitch: -0.2, up: 0.24, ahead: 0.12, lean: 0.06, gape: 0.8, still: 0.3, arm: 0.6, tail: -0.12 },
  down: { h: 0.4, pitch: 0.03, up: -0.16, ahead: 0.02, lean: -0.05, gape: 0.03, still: 0.2, arm: 0, tail: -0.02 },
} as const satisfies Record<HoldName, Hold>

/** R423: how much lower one holds a tail with a round in it, radians, and how far its hips give each time it stands on the foot that has one, shares of the hip's height over 0.88 (pose.ts). */
export const GRAZED_BODY = { tail: -0.34, gives: 0.1, leans: 0.13 } as const

export type TwoLegged = 'velociraptor' | 'dilophosaurus' | 'gallimimus' | 'compy'

export const FRAMES = {
  velociraptor: {
    grow: 1.18,
    hip: 0.88,
    hipX: 0.115,
    leg: { thigh: 0.37, shin: 0.43, meta: 0.27, toes: 0.18, thick: 0.16 },
    spine: [
      [-1.98, 0.05, 0.008, 0.01],
      [-1.56, 0.03, 0.024, 0.028],
      [-1.12, 0.015, 0.042, 0.052],
      [-0.76, 0.005, 0.064, 0.082],
      [-0.46, 0.0, 0.096, 0.124],
      [-0.22, -0.005, 0.132, 0.172],
      [0.0, -0.012, 0.142, 0.2],
      [0.2, -0.045, 0.126, 0.182],
      [0.38, -0.065, 0.146, 0.222],
      [0.54, -0.04, 0.136, 0.206],
      [0.67, 0.02, 0.1, 0.158],
      [0.77, 0.1, 0.09, 0.132],
      [0.86, 0.19, 0.085, 0.12],
      [0.94, 0.27, 0.082, 0.11],
      // As wide as the back of the skull that is set on it.
      [1.0, 0.325, 0.077, 0.092],
    ],
    at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
    hinge: [0.33, 1.0],
    snout: 0.5,
  },
  dilophosaurus: {
    grow: 1,
    hip: 1.62,
    hipX: 0.19,
    leg: { thigh: 0.66, shin: 0.8, meta: 0.52, toes: 0.31, thick: 0.23 },
    spine: [
      [-3.35, 0.08, 0.01, 0.014],
      [-2.65, 0.05, 0.036, 0.044],
      [-1.9, 0.02, 0.066, 0.084],
      [-1.25, 0.0, 0.1, 0.132],
      [-0.72, -0.005, 0.146, 0.196],
      [-0.34, -0.01, 0.19, 0.262],
      [0.0, -0.02, 0.2, 0.3],
      [0.34, -0.07, 0.178, 0.268],
      [0.64, -0.1, 0.204, 0.33],
      [0.92, -0.06, 0.19, 0.304],
      [1.14, 0.05, 0.138, 0.224],
      [1.32, 0.2, 0.12, 0.182],
      [1.5, 0.4, 0.112, 0.164],
      [1.66, 0.58, 0.11, 0.152],
      [1.78, 0.68, 0.107, 0.13],
    ],
    at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
    hinge: [0.7, 1.78],
    snout: 0.4,
  },
  gallimimus: {
    grow: 1,
    gentle: true,
    hip: 1.68,
    hipX: 0.17,
    leg: { thigh: 0.62, shin: 0.86, meta: 0.56, toes: 0.26, thick: 0.17 },
    spine: [
      [-2.7, 0.06, 0.012, 0.016],
      [-2.2, 0.06, 0.036, 0.044],
      [-1.65, 0.04, 0.06, 0.075],
      [-1.15, 0.01, 0.098, 0.115],
      [-0.75, 0.0, 0.15, 0.18],
      [-0.4, 0.0, 0.235, 0.29],
      [-0.05, -0.03, 0.3, 0.4],
      [0.25, -0.03, 0.305, 0.42],
      [0.5, 0.03, 0.24, 0.31],
      [0.68, 0.13, 0.15, 0.2],
      [0.79, 0.27, 0.098, 0.135],
      [0.87, 0.46, 0.074, 0.105],
      [0.93, 0.67, 0.06, 0.082],
      [0.99, 0.88, 0.055, 0.072],
      [1.08, 1.03, 0.056, 0.064],
    ],
    at: [0.6, 1.6, 2.5, 3.5, 5.5, 7.6, 9.2, 11.5, 14],
    hinge: [1.07, 1.12],
    snout: 0.31,
    holds: {
      ease: { h: 0.96, pitch: 0.0, up: -0.14, ahead: 0.05, lean: 0, gape: 0, still: 0, arm: 0, tail: 0.02 },
      walk: { h: 0.93, pitch: 0.03, up: -0.12, ahead: 0.09, lean: 0.02, gape: 0, still: 0, arm: 0, tail: 0.0 },
      look: { h: 0.99, pitch: -0.08, up: 0.0, ahead: -0.05, lean: 0, gape: 0, still: 0.7, arm: 0, tail: 0.04 },
      warn: { h: 0.99, pitch: -0.1, up: 0.0, ahead: -0.06, lean: -0.02, gape: 0, still: 1, arm: 0, tail: 0.06 },
      coil: { h: 0.86, pitch: 0.05, up: -0.2, ahead: 0.05, lean: -0.05, gape: 0, still: 1, arm: 0, tail: 0.05 },
      run: { h: 0.9, pitch: 0.12, up: -0.3, ahead: 0.24, lean: 0.06, gape: 0, still: 0, arm: 0.1, tail: -0.05 },
      spring: { h: 0.9, pitch: 0.12, up: -0.3, ahead: 0.24, lean: 0.06, gape: 0, still: 0, arm: 0.1, tail: -0.05 },
      feed: { h: 0.82, pitch: 0.62, up: 0, ahead: 0, lean: -0.05, gape: 0, still: 0, arm: 0, tail: 0.42 },
    },
  },
  compy: {
    grow: 1.1,
    hip: 0.27,
    hipX: 0.032,
    leg: { thigh: 0.105, shin: 0.13, meta: 0.085, toes: 0.05, thick: 0.042 },
    spine: [
      [-0.66, 0.03, 0.002, 0.003],
      [-0.5, 0.02, 0.006, 0.007],
      [-0.36, 0.01, 0.011, 0.014],
      [-0.24, 0.004, 0.018, 0.023],
      [-0.14, 0.0, 0.027, 0.035],
      [-0.05, -0.002, 0.036, 0.048],
      [0.03, -0.006, 0.038, 0.052],
      [0.1, -0.006, 0.034, 0.047],
      [0.155, 0.01, 0.024, 0.036],
      [0.195, 0.04, 0.016, 0.025],
      [0.225, 0.075, 0.013, 0.019],
      [0.25, 0.108, 0.013, 0.017],
    ],
    at: [0.6, 1.6, 2.6, 3.6, 5, 7, 8.4, 9.7, 11],
    hinge: [0.112, 0.255],
    snout: 0.4,
  },
} as const satisfies Readonly<Partial<Record<SpeciesId | PackSpecies, Frame>>>

/** The skull from its hinge: how far it reaches ahead, half its width and its height with its crest and jaw, and how far over the hinge its middle lies. */
export const SKULLS: Readonly<Record<TwoLegged, { readonly reach: number; readonly wide: number; readonly high: number; readonly up: number }>> = {
  velociraptor: { reach: 0.55, wide: 0.12, high: 0.12, up: 0 },
  dilophosaurus: { reach: 0.82, wide: 0.17, high: 0.2, up: 0.04 },
  gallimimus: { reach: 0.5, wide: 0.08, high: 0.09, up: 0 },
  compy: { reach: 0.115, wide: 0.021, high: 0.023, up: 0 },
}

/**
 * A body measured from its drawn skin (tools/actors/true-shot.ts --shape), its feet at the origin's height: rings from the tail's end to
 * the snout, with whatever stands on it, `across` how far off the middle line each lies; and its feet, a pair each: how far off the middle line, ahead, up to where, how thick.
 */
export interface LargeBody { readonly rings: readonly Ring[]; readonly across?: readonly number[]; readonly legs: readonly (readonly [x: number, z: number, top: number, r: number])[] }

/**
 * A hunter asleep as it is drawn (src/game/horror/sleeper.ts), its tail round it, in lengths of its own frame at scale 1: what of it each is, from where to where (across, up, ahead), half as high at either end, and its width a share
 * of that. Curled to its left; whose seed has it curl to its right (over a half: left) is the mirror of it. Printed by `node tools/look/sleeper.ts OUT --kind KIND --body`.
 */
export type SleepingLength = readonly [part: 'trunk' | 'tail' | 'left' | 'right', ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb: number, flat: number]
export const ASLEEP: Readonly<Partial<Record<TwoLegged, readonly SleepingLength[]>>> = {
  velociraptor: [
    ['tail', 0.33, 0.03, 0.59, 0.57, 0.04, 0.25, 0.01, 0.03, 0.84],
    ['tail', 0.57, 0.04, 0.25, 0.59, 0.06, -0.21, 0.03, 0.05, 0.83],
    ['tail', 0.59, 0.06, -0.21, 0.34, 0.08, -0.48, 0.05, 0.08, 0.79],
    ['tail', 0.34, 0.08, -0.48, 0.08, 0.17, -0.45, 0.08, 0.12, 0.78],
    ['tail', 0.08, 0.17, -0.45, -0.09, 0.25, -0.3, 0.12, 0.17, 0.77],
    ['trunk', -0.09, 0.25, -0.3, 0, 0.21, 0, 0.17, 0.2, 0.74],
    ['trunk', 0, 0.21, 0, 0.02, 0.23, 0.21, 0.2, 0.18, 0.7],
    ['trunk', 0.02, 0.23, 0.21, 0.02, 0.23, 0.39, 0.18, 0.22, 0.67],
    ['trunk', 0.02, 0.23, 0.39, 0, 0.21, 0.54, 0.22, 0.21, 0.66],
    ['trunk', 0, 0.21, 0.54, -0.09, 0.25, 0.69, 0.21, 0.16, 0.65],
    ['trunk', -0.09, 0.25, 0.69, -0.07, 0.24, 0.8, 0.16, 0.11, 0.62],
    ['trunk', -0.07, 0.24, 0.8, -0.02, 0.2, 0.92, 0.11, 0.09, 0.61],
    ['trunk', -0.02, 0.2, 0.92, 0.09, 0.17, 0.98, 0.09, 0.08, 0.65],
    ['trunk', 0.09, 0.17, 0.98, 0.16, 0.16, 0.99, 0.08, 0.07, 0.76],
    ['trunk', 0.16, 0.17, 0.99, 0.43, 0.11, 0.58, 0.12, 0.1, 1],
    ['trunk', 0.11, 0.17, 0.01, 0.2, 0.07, 0.36, 0.18, 0.08, 0.6],
    ['left', 0.2, 0.07, 0.36, 0.35, 0.06, -0.04, 0.08, 0.05, 0.8],
    ['left', 0.35, 0.06, -0.04, 0.38, 0.03, 0.22, 0.04, 0.04, 1],
    ['left', 0.38, 0.03, 0.22, 0.37, 0.01, 0.4, 0.04, 0.02, 1.8],
    ['trunk', -0.12, 0.2, 0.01, -0.22, 0.08, 0.34, 0.18, 0.08, 0.6],
    ['right', -0.22, 0.08, 0.34, -0.28, 0.06, -0.09, 0.08, 0.05, 0.8],
    ['right', -0.28, 0.06, -0.09, -0.38, 0.03, 0.16, 0.04, 0.04, 1],
    ['right', -0.38, 0.03, 0.16, -0.38, 0.01, 0.34, 0.04, 0.02, 1.8],
  ],
  dilophosaurus: [
    ['tail', 0.87, 0.02, 1.51, 0.89, 0.06, 0.81, 0.01, 0.04, 0.79],
    ['tail', 0.89, 0.06, 0.81, 0.78, 0.09, 0.06, 0.04, 0.08, 0.8],
    ['tail', 0.78, 0.09, 0.06, 0.62, 0.14, -0.56, 0.08, 0.13, 0.77],
    ['tail', 0.62, 0.14, -0.56, 0.16, 0.26, -0.66, 0.13, 0.2, 0.75],
    ['tail', 0.16, 0.26, -0.66, -0.16, 0.35, -0.52, 0.2, 0.26, 0.73],
    ['trunk', -0.16, 0.35, -0.52, 0, 0.32, 0, 0.26, 0.3, 0.69],
    ['trunk', 0, 0.32, 0, 0.03, 0.36, 0.36, 0.3, 0.27, 0.67],
    ['trunk', 0.03, 0.36, 0.36, 0.05, 0.37, 0.66, 0.27, 0.33, 0.64],
    ['trunk', 0.05, 0.37, 0.66, 0, 0.31, 0.92, 0.33, 0.3, 0.62],
    ['trunk', 0, 0.31, 0.92, -0.15, 0.36, 1.16, 0.3, 0.22, 0.62],
    ['trunk', -0.15, 0.36, 1.16, -0.13, 0.35, 1.38, 0.22, 0.16, 0.61],
    ['trunk', -0.13, 0.35, 1.38, -0.07, 0.29, 1.66, 0.16, 0.13, 0.6],
    ['trunk', -0.07, 0.29, 1.66, 0.12, 0.28, 1.84, 0.13, 0.12, 0.63],
    ['trunk', 0.12, 0.28, 1.84, 0.25, 0.28, 1.9, 0.12, 0.1, 0.73],
    ['trunk', 0.26, 0.3, 1.89, 0.82, 0.18, 1.43, 0.2, 0.16, 0.85],
    ['trunk', 0.18, 0.24, 0.02, 0.34, 0.1, 0.65, 0.26, 0.12, 0.6],
    ['left', 0.34, 0.1, 0.65, 0.5, 0.08, -0.14, 0.12, 0.07, 0.8],
    ['left', 0.5, 0.08, -0.14, 0.65, 0.05, 0.36, 0.06, 0.05, 1],
    ['left', 0.65, 0.05, 0.36, 0.61, 0.02, 0.67, 0.06, 0.02, 1.8],
    ['trunk', -0.2, 0.28, 0.02, -0.3, 0.11, 0.65, 0.26, 0.12, 0.6],
    ['right', -0.3, 0.11, 0.65, -0.43, 0.08, -0.14, 0.12, 0.07, 0.8],
    ['right', -0.43, 0.08, -0.14, -0.56, 0.05, 0.36, 0.06, 0.05, 1],
    ['right', -0.56, 0.05, 0.36, -0.55, 0.01, 0.67, 0.06, 0.02, 1.8],
  ],
  gallimimus: [
    ['tail', 0.86, 0.05, 0.08, 0.95, 0.05, -0.4, 0.02, 0.04, 0.8],
    ['tail', 0.95, 0.05, -0.4, 0.63, 0.09, -0.87, 0.04, 0.08, 0.81],
    ['tail', 0.63, 0.09, -0.87, 0.13, 0.13, -0.91, 0.08, 0.12, 0.83],
    ['tail', 0.13, 0.13, -0.91, -0.12, 0.41, -0.62, 0.12, 0.18, 0.84],
    ['tail', -0.12, 0.41, -0.62, -0.06, 0.42, -0.23, 0.18, 0.29, 0.82],
    ['trunk', -0.06, 0.42, -0.23, -0.01, 0.4, 0.18, 0.29, 0.4, 0.78],
    ['trunk', -0.01, 0.4, 0.18, -0.03, 0.44, 0.47, 0.4, 0.42, 0.74],
    ['trunk', -0.03, 0.44, 0.47, 0.01, 0.51, 0.76, 0.42, 0.31, 0.75],
    ['trunk', 0.01, 0.51, 0.76, 0.06, 0.63, 0.92, 0.31, 0.2, 0.76],
    ['trunk', 0.06, 0.63, 0.92, 0.17, 0.79, 0.81, 0.2, 0.14, 0.74],
    ['trunk', 0.17, 0.79, 0.81, 0.23, 0.89, 0.63, 0.14, 0.11, 0.72],
    ['trunk', 0.23, 0.89, 0.63, 0.18, 0.85, 0.41, 0.11, 0.08, 0.72],
    ['trunk', 0.18, 0.85, 0.41, 0.15, 0.81, 0.17, 0.08, 0.07, 0.75],
    ['trunk', 0.15, 0.81, 0.17, 0.06, 0.84, 0.05, 0.07, 0.06, 0.82],
    ['trunk', 0.02, 0.85, 0.01, -0.02, 0.69, -0.41, 0.09, 0.07, 0.89],
    ['trunk', 0.17, 0.32, 0.03, 0.38, 0.08, 0.56, 0.2, 0.09, 0.6],
    ['left', 0.38, 0.08, 0.56, 0.35, 0.06, -0.3, 0.09, 0.05, 0.8],
    ['left', 0.35, 0.06, -0.3, 0.21, 0.04, 0.24, 0.04, 0.04, 1],
    ['left', 0.21, 0.04, 0.24, 0.2, 0.01, 0.5, 0.04, 0.02, 1.8],
    ['trunk', -0.17, 0.34, 0.02, -0.41, 0.08, 0.53, 0.2, 0.09, 0.6],
    ['right', -0.41, 0.08, 0.53, -0.33, 0.06, -0.32, 0.09, 0.05, 0.8],
    ['right', -0.33, 0.06, -0.32, -0.21, 0.04, 0.23, 0.04, 0.04, 1],
    ['right', -0.21, 0.04, 0.23, -0.2, 0.01, 0.48, 0.04, 0.02, 1.8],
  ],
}

/** The large ones, by asset and clip; `idle` stands for every clip not named. */
export const LARGE_BODIES: Readonly<Partial<Record<AssetName, Readonly<Partial<Record<ClipName, LargeBody>> & { idle: LargeBody }>>>> = {
  'animal.apex': {
    idle: {
      rings: [[-6.4, 3.92, 0.12, 0.17], [-5.6, 3.46, 0.19, 0.26], [-4.8, 3.18, 0.25, 0.33], [-4, 3.12, 0.35, 0.43], [-3.2, 3.19, 0.46, 0.57], [-2.4, 3.24, 0.62, 0.73], [-1.6, 3.28, 0.88, 1.1], [-0.8, 3.38, 1.07, 1.33], [0, 3.31, 1.15, 1.48], [0.8, 3.33, 1.13, 1.46], [1.6, 3.62, 1, 1.37], [2.4, 4.01, 0.9, 1.1], [3.2, 3.89, 0.96, 1.26], [4, 3.61, 0.74, 0.94], [4.8, 3.47, 0.58, 0.89]],
      legs: [[0.81, 0, 2.2, 0.42], [0.81, 0.7, 1.1, 0.32]],
    },
    run: {
      rings: [[-6.4, 5.7, 0.06, 0.09], [-5.6, 5.13, 0.17, 0.23], [-4.8, 4.67, 0.25, 0.31], [-4, 4.46, 0.32, 0.4], [-3.2, 4.43, 0.4, 0.5], [-2.4, 4.46, 0.52, 0.67], [-1.6, 4.12, 0.77, 1.09], [-0.8, 3.66, 1.01, 1.53], [0, 3.35, 1.15, 1.67], [0.8, 3.11, 1.12, 1.51], [1.6, 2.62, 0.9, 1.45], [2.4, 2.03, 0.98, 1.54], [3.2, 1.96, 0.94, 1.48], [4, 1.28, 0.6, 0.91], [4.8, 1.45, 0.55, 0.49]],
      legs: [[0.81, 0, 2.2, 0.42], [0.81, 0.7, 1.1, 0.32]],
    },
    roar: {
      rings: [[-6.86, 3.55, 0.07, 0.1], [-5.71, 3.05, 0.19, 0.24], [-4.57, 2.83, 0.29, 0.36], [-3.43, 3.01, 0.41, 0.54], [-2.29, 3.23, 0.62, 0.74], [-1.71, 3.29, 0.84, 1.06], [-0.57, 3.38, 1.09, 1.37], [0.57, 3.34, 1.14, 1.48], [1.14, 3.38, 1.09, 1.41], [1.71, 3.59, 0.96, 1.21], [2.29, 4.2, 0.89, 1.25], [2.86, 4.21, 0.96, 1.39], [3.43, 3.84, 0.96, 1.53], [4.0, 3.49, 0.75, 1.51], [4.57, 4.05, 0.62, 0.78], [5.14, 4.11, 0.52, 0.53]],
      legs: [[0.81, 0, 2.2, 0.42], [0.81, 0.7, 1.1, 0.32]],
    },
  },
  'animal.triceratops': {
    idle: {
      rings: [[-2.8, 1.18, 0.08, 0.11], [-2.1, 1.33, 0.19, 0.27], [-1.4, 1.63, 0.36, 0.5], [-0.7, 1.89, 0.65, 0.76], [0, 1.91, 0.96, 1.01], [0.7, 1.86, 1.08, 1.11], [1.4, 1.81, 1.07, 1.06], [2.1, 1.61, 0.76, 1.01], [2.8, 1.27, 0.6, 0.97], [3.5, 1.82, 0.06, 0.07]],
      legs: [[0.73, 0.85, 1.3, 0.33], [0.75, -0.95, 1.4, 0.36]],
    },
    eat: {
      rings: [[-2.8, 1.27, 0.09, 0.11], [-2.1, 1.39, 0.2, 0.27], [-1.4, 1.67, 0.36, 0.5], [-0.7, 1.9, 0.66, 0.76], [0, 1.9, 0.96, 1.01], [0.7, 1.84, 1.08, 1.12], [1.4, 1.77, 1.02, 1.04], [2.1, 1.41, 0.77, 1.17], [2.8, 1.01, 0.57, 1.01], [3.5, 1.08, 0.1, 0.1]],
      legs: [[0.73, 0.85, 1.3, 0.33], [0.75, -0.95, 1.4, 0.36]],
    },
    charge: {
      rings: [[-2.8, 1.91, 0.02, 0.03], [-2.1, 1.72, 0.23, 0.22], [-1.4, 1.74, 0.44, 0.43], [-0.7, 1.8, 0.61, 0.73], [0, 1.93, 0.95, 1.01], [0.7, 1.9, 1.08, 1.12], [1.4, 1.84, 1.03, 1.06], [2.1, 1.67, 0.83, 0.74], [2.8, 1.26, 0.59, 0.76], [3.5, 2, 0.07, 0.08]],
      legs: [[0.72, 0.9, 1.3, 0.5], [0.75, -1.1, 1.4, 0.55]],
    },
    stunHold: {
      rings: [[-2.8, 0.65, 0.08, 0.09], [-2.1, 0.71, 0.2, 0.25], [-1.4, 0.94, 0.38, 0.48], [-0.7, 1.16, 0.64, 0.77], [0, 1.25, 0.95, 1], [0.7, 1.53, 1.07, 1.4], [1.4, 1.27, 1.14, 1.12], [2.1, 1.12, 0.82, 0.8], [2.8, 1.55, 0.6, 0.78], [3.5, 1.46, 0.68, 0.76]],
      legs: [[0.86, 0.95, 0.8, 0.4], [0.9, -0.95, 0.9, 0.45]],
    },
  },
  'animal.stegosaurus': {
    idle: {
      rings: [[-3.5, 1.48, 0.41, 0.22], [-2.8, 1.31, 0.12, 0.15], [-2.1, 1.6, 0.21, 0.47], [-1.4, 1.93, 0.36, 0.77], [-0.7, 2.31, 0.62, 1.18], [0, 2.16, 0.88, 1.32], [0.7, 2.33, 0.95, 1.58], [1.4, 1.89, 0.75, 1.1], [2.1, 1.42, 0.39, 0.53], [2.8, 0.91, 0.21, 0.24], [3.5, 0.51, 0.12, 0.13]],
      legs: [[0.6, 1.05, 1.1, 0.26], [0.69, -0.58, 1.5, 0.33]],
    },
    eat: {
      rings: [[-3.5, 1.62, 0.37, 0.25], [-2.8, 1.4, 0.12, 0.16], [-2.1, 1.66, 0.21, 0.46], [-1.4, 1.95, 0.36, 0.75], [-0.7, 2.31, 0.62, 1.16], [0, 2.18, 0.88, 1.35], [0.7, 2.39, 0.95, 1.66], [1.4, 1.98, 0.75, 1.17], [2.1, 1.18, 0.4, 0.73], [2.8, 0.3, 0.2, 0.28]],
      legs: [[0.6, 1.05, 1.1, 0.26], [0.69, -0.58, 1.5, 0.33]],
    },
    run: {
      rings: [[-3.5, 1.44, 0.37, 0.25], [-2.8, 1.23, 0.12, 0.15], [-2.1, 1.51, 0.21, 0.46], [-1.4, 1.84, 0.36, 0.76], [-0.7, 2.22, 0.62, 1.18], [0, 2.08, 0.88, 1.32], [0.7, 2.26, 0.95, 1.59], [1.4, 1.77, 0.75, 1.14], [2.1, 1.28, 0.38, 0.57], [2.8, 1.39, 0.23, 0.24], [3.5, 1.25, 0.12, 0.12]],
      legs: [[0.58, 1.3, 1.1, 0.4], [0.66, -0.3, 1.5, 0.5]],
    },
    stunHold: {
      rings: [[-3.5, 0.86, 0.47, 0.17], [-2.8, 0.68, 0.14, 0.15], [-2.1, 0.87, 0.21, 0.42], [-1.4, 1.14, 0.36, 0.71], [-0.7, 1.54, 0.59, 1.17], [0, 1.51, 0.87, 1.33], [0.7, 1.55, 0.95, 1.45], [1.4, 1.28, 0.78, 1.16], [2.1, 0.8, 0.39, 0.58], [2.8, 0.88, 0.33, 0.27], [3.5, 0.97, 0.15, 0.1]],
      across: [-0.18, -0.43, -0.24, -0.06, 0.07, -0.01, -0.03, -0.03, -0.05, -0.39, -1.09],
      legs: [[0.72, 1.1, 0.6, 0.35], [0.8, -0.55, 0.9, 0.42]],
    },
  },
  'animal.diplodocus': {
    idle: {
      rings: [[-9.8, 2.89, 0.13, 0.13], [-7, 2.84, 0.41, 0.41], [-4.2, 3.43, 0.8, 0.88], [-2.8, 3.84, 1.11, 1.21], [-1.4, 3.8, 1.47, 1.72], [0, 3.47, 1.67, 1.93], [1.4, 3.35, 1.65, 1.8], [2.8, 3.75, 0.65, 0.78], [4.2, 4.39, 0.51, 0.6], [5.6, 5.92, 0.38, 0.48], [7, 8.38, 0.28, 0.32], [8.4, 9.07, 0.25, 0.29], [9.8, 8.88, 0.33, 0.34]],
      legs: [[0.96, 1.65, 2.4, 0.45], [1.1, -1.65, 2.6, 0.5]],
    },
    eat: {
      rings: [[-9.8, 2.88, 0.15, 0.16], [-7, 2.91, 0.39, 0.43], [-4.2, 3.38, 0.79, 0.88], [-2.8, 3.8, 1.11, 1.22], [-1.4, 3.8, 1.47, 1.73], [0, 3.46, 1.67, 1.94], [1.4, 3.32, 1.65, 1.81], [2.8, 4.6, 0.6, 0.7], [3.5, 5.7, 0.45, 0.5], [4.2, 6.03, 0.37, 0.42], [4.8, 4.6, 0.36, 0.4], [5.6, 2.06, 0.34, 0.36], [7, 1.62, 0.29, 0.22]],
      legs: [[0.96, 1.65, 2.4, 0.45], [1.1, -1.65, 2.6, 0.5]],
    },
    charge: {
      rings: [[-9.8, 3.61, 0.16, 0.16], [-7, 3.48, 0.4, 0.43], [-4.2, 3.81, 0.79, 0.87], [-2.8, 4.08, 1.11, 1.22], [-1.4, 4.09, 1.48, 1.78], [0, 3.74, 1.67, 1.96], [1.4, 3.57, 1.66, 1.83], [2.8, 3.62, 0.65, 0.76], [4.2, 3.9, 0.52, 0.62], [5.6, 4.38, 0.42, 0.52], [7, 4.99, 0.34, 0.42], [8.4, 5.42, 0.29, 0.34], [9.8, 5.47, 0.26, 0.31], [11.2, 4.76, 0.38, 0.39]],
      legs: [[0.9, 1.7, 2.4, 0.75], [1.08, -1.9, 2.6, 0.8]],
    },
    stunHold: {
      rings: [[-9.8, 1.82, 0.16, 0.16], [-7, 1.59, 0.41, 0.43], [-4.2, 1.8, 0.79, 0.87], [-2.8, 2.11, 1.11, 1.24], [-1.4, 2.21, 1.48, 1.73], [0, 2.06, 1.66, 1.91], [1.4, 1.99, 1.66, 1.82], [2.8, 2.01, 3.1, 1.38], [4.2, 2.12, 1.76, 0.42]],
      across: [-1.08, -0.32, 0, 0, -0.01, -0.02, -0.03, 1.82, 2.82],
      legs: [[1.16, 1.8, 1.2, 0.7], [1.35, -1.6, 1.4, 0.8]],
    },
  },
}

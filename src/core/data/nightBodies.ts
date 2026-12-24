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
export type HoldName = 'ease' | 'walk' | 'look' | 'warn' | 'coil' | 'run' | 'spring' | 'feed' | 'track' | 'scent' | 'stare' | 'guard' | 'call'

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
} as const satisfies Record<HoldName, Hold>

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
      [0.67, 0.02, 0.098, 0.156],
      [0.77, 0.1, 0.07, 0.114],
      [0.86, 0.19, 0.056, 0.092],
      [0.94, 0.27, 0.054, 0.078],
      [1.0, 0.325, 0.056, 0.066],
    ],
    at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
    hinge: [0.33, 1.0],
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
      [1.14, 0.05, 0.134, 0.22],
      [1.32, 0.2, 0.098, 0.162],
      [1.5, 0.4, 0.08, 0.134],
      [1.66, 0.58, 0.08, 0.12],
      [1.78, 0.68, 0.084, 0.104],
    ],
    at: [0.6, 1.9, 3, 4.3, 6, 9, 11, 12.6, 14],
    hinge: [0.7, 1.78],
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

/** A hunter asleep on its side or its belly. */
export const ASLEEP: Readonly<Partial<Record<TwoLegged, LargeBody>>> = {}

/** The large ones, by asset and clip; `idle` stands for every clip not named. */
export const LARGE_BODIES: Readonly<Partial<Record<AssetName, Readonly<Partial<Record<ClipName, LargeBody>> & { idle: LargeBody }>>>> = {}

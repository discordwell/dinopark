// What his hands close on, for close.ts: the thing as it is drawn, in its own frame, and where the hand begins.
import { type Object3D, type Quaternion, Vector3 } from 'three'
import type { Press } from '../../src/assets/looks/brochure/ink.ts'
import type { Digit, HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { HAND, handFrame } from '../../src/assets/looks/brochure/ownhands/hand.ts'
import { createRevolver } from '../../src/assets/looks/brochure/ownhands/revolver.ts'
import { createRifle } from '../../src/assets/looks/brochure/ownhands/rifle.ts'
import { Quaternion as Q } from 'three'

export interface HoldToFind {
  readonly side: 1 | -1
  /** Drawn, in the frame the hold is told in. */
  thing(press: Press): Object3D
  readonly wrist: readonly [number, number, number]
  readonly turn: Quaternion
  readonly pose: HandPose
  /** The way to the elbow, the hand's own frame. */
  readonly arm?: Vector3
  /** Which balls lie on it, and on what of it ('' any of it). */
  readonly balls: Partial<Readonly<Record<Digit, string>>>
  /** The palm lies on it. */
  readonly palm?: true
  /** The fingers lie along it, not only their ends. */
  readonly wraps?: true
  /** The forefinger goes its own way. */
  readonly indexAlone?: true
  readonly stays?: readonly Digit[]
  readonly wristStays?: true
  /** How dear it is to stay as it began. */
  readonly keeps?: number
  /** Where the eye is, that frame. */
  readonly eye: readonly [number, number, number]
}
const turn = (along: readonly [number, number, number], palm: readonly [number, number, number]): Quaternion => new Q().setFromRotationMatrix(handFrame(new Vector3(), new Vector3(...along), new Vector3(...palm)))

export const HOLDS: Readonly<Record<string, HoldToFind>> = {
  revolver: {
    side: 1, thing: (press) => { const r = createRevolver(press); r.show(['live', 'live', 'live', 'live', 'live', 'live']); return r.gun },
    wrist: [0.036, -0.047, 0.098], turn: turn([-0.16, -0.06, -1], [-1, 0.02, 0.16]), pose: { ...HAND.grip, thumb: [0.55, 0.55, 0.25, 0.2, 0.2] },
    balls: { index: 'trigger', middle: 'frame', ring: 'frame', little: 'frame', thumb: 'frame' }, palm: true, wraps: true, indexAlone: true, eye: [-0.15, 0.25, 0.4],
  },
  rifle: {
    side: 1, thing: (press) => createRifle(press).gun,
    wrist: [0.032, -0.03, 0.15], turn: turn([-0.12, 0.1, -1], [-1, 0.25, 0.1]), pose: { ...HAND.grip, thumb: [0.75, 0.6, 0.25, 0.2, 0.2] },
    balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, indexAlone: true, eye: [-0.15, 0.25, 0.4],
  },
}

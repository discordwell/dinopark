// What his hands close on, for close.ts: the thing as it is drawn, in its own frame, and where the hand begins. In the order they are found: a later one may stand on an earlier (`found`).
import { Group, Mesh, type Object3D, Quaternion, Vector3 } from 'three'
import { Cut, loft, type Press } from '../../src/assets/looks/brochure/ink.ts'
import type { Digit, HandPose } from '../../src/assets/looks/brochure/ownhands/bones.ts'
import { BOTTLE, cutBottle } from '../../src/assets/looks/brochure/ownhands/bottle.ts'
import { HAND, handFrame } from '../../src/assets/looks/brochure/ownhands/hand.ts'
import { cutLamp } from '../../src/assets/looks/brochure/ownhands/lamp.ts'
import { inChamber } from '../../src/assets/looks/brochure/ownhands/loading.ts'
import { cutPen, PAPER } from '../../src/assets/looks/brochure/ownhands/pen.ts'
import { CRANE, createRevolver, CYLINDER, HAMMER, OPENS, ROD, TRIGGER } from '../../src/assets/looks/brochure/ownhands/revolver.ts'
import { createRifle, RIFLE } from '../../src/assets/looks/brochure/ownhands/rifle.ts'
import { cutCarton, cutRound, cutTreat } from '../../src/assets/looks/brochure/ownhands/rounds.ts'
import type { HandMesh } from '../../src/assets/looks/brochure/ownhands/skin.ts'

type P = readonly [number, number, number]
export interface FoundHold { readonly at: P; readonly turn: readonly [number, number, number, number]; readonly pose: HandPose }
export interface Making { readonly press: Press; readonly hand: (side: 1 | -1) => HandMesh; readonly found: (name: string) => FoundHold }
export interface HoldToFind {
  readonly side: 1 | -1
  /** Drawn, in the frame the hold is told in. Every mesh in it named. */
  thing(make: Making): Object3D
  readonly wrist: P
  readonly turn: Quaternion
  readonly pose: HandPose | ((make: Making) => HandPose)
  /** Begin where another hold ended; and what else has to be found before it. */
  readonly from?: string
  readonly needs?: readonly string[]
  readonly arm?: Vector3
  /** Which balls lie on it, and on what of it ('' any of it); and near which place of it, within so many millimetres. */
  readonly balls: Partial<Readonly<Record<Digit, string>>>
  readonly near?: Partial<Readonly<Record<Digit, readonly [...P, number]>>>
  /** Places of the hand (the right one's frame) that come to places of the thing, within so many millimetres. */
  readonly meets?: readonly { readonly hand: P; readonly thing: P; readonly within: number }[]
  /** Thumb and forefinger press from opposite sides on a thing that lies along `along` through `at`. */
  readonly pinches?: { readonly at: P; readonly along: P }
  readonly palm?: true
  /** Not the ball but any of it may be what touches. */
  readonly anywhere?: readonly Digit[]
  /** The fingers lie along it, not only their ends. */
  readonly wraps?: true
  readonly indexAlone?: true
  readonly stays?: readonly Digit[]
  readonly wristStays?: true
  readonly keeps?: number
  /** How dear it is to turn the hand from where its arm has it. */
  readonly stiff?: number
  readonly eye: P
}
const V = (p: P): Vector3 => new Vector3(...p)
const turn = (along: P, palm: P): Quaternion => new Quaternion().setFromRotationMatrix(handFrame(new Vector3(), V(along), V(palm)))
const cutOf = (press: Press, name: string, draw: (m: Cut) => void): Mesh => { const m = new Cut(press); draw(m); const mesh = m.finish(false); mesh.name = name; return mesh }
const stood = <T extends Object3D>(o: T, at: P, q = new Quaternion(), s = 1): T => { o.position.set(...at); o.quaternion.copy(q); o.scale.setScalar(s); return o }
const group = (...of: Object3D[]): Group => { const g = new Group(); g.add(...of); return g }

const revolver = ({ press }: Making, open = 0, hammer = 0, trigger = 0): Group => {
  const r = createRevolver(press)
  r.show(['live', 'live', 'live', 'live', 'live', 'live'])
  r.crane.rotation.z = open
  r.hammer.rotation.x = HAMMER.falls * hammer
  r.trigger.rotation.x = TRIGGER.draws * trigger
  return r.gun
}
/** The other hand in a hold already found. */
const otherHand = (make: Making, side: 1 | -1, name: string): Mesh => {
  const h = make.hand(side), { at, turn: t, pose } = make.found(name)
  h.write(pose)
  h.mesh.name = side > 0 ? 'right hand' : 'left hand'
  h.mesh.position.set(...at)
  h.mesh.quaternion.set(...t)
  return h.mesh
}
/** A bar along x: `w` high and `d` deep, square; or round. */
const square = (w: number, d = w, long = 0.4) => ({ press }: Making): Object3D => cutOf(press, 'bar', (m) => m.box('#808080', 0, 0, 0, long, w, d))
const round = (r: number, long = 0.4, sides = 8) => ({ press }: Making): Object3D => stood(cutOf(press, 'bar', (m) => loft(m, [[-long / 2, 0, r, r], [long / 2, 0, r, r]], '#808080', sides)), [0, 0, 0], new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2))
/** The top of a wheel's rim, its middle there: `mid` from the hub, `high` and `deep` as thick as it is. The wheel stands in the plane of x and y, he before it on the side of +z. */
const rim = (mid: number, high: number, deep: number, sides: number) => ({ press }: Making): Object3D => cutOf(press, 'bar', (m) => {
  const p = (k: number, r: number, z: number): [number, number, number] => { const a = (2 * Math.PI * k) / sides; return [Math.sin(a) * r, Math.cos(a) * r - mid, z] }, [a, b, f, k] = [mid - high / 2, mid + high / 2, deep / 2, -deep / 2]
  for (let i = 0; i < sides; i++) {
    m.quad('#808080', p(i, b, f), p(i, a, f), p(i + 1, a, f), p(i + 1, b, f))
    m.quad('#808080', p(i + 1, b, k), p(i + 1, a, k), p(i, a, k), p(i, b, k))
    m.quad('#808080', p(i, b, k), p(i, b, f), p(i + 1, b, f), p(i + 1, b, k))
    m.quad('#808080', p(i, a, f), p(i, a, k), p(i + 1, a, k), p(i + 1, a, f))
  }
})
const shut = (b1: number, b2: number, b3: number, thumb: HandPose['thumb']): HandPose => ({ index: [0.03, b1, b2, b3], middle: [0, b1, b2, b3], ring: [-0.02, b1, b2, b3], little: [-0.05, b1, b2 * 0.97, b3], thumb })
/** The left hand from over a bar that lies before him, his fingers over it and down behind, the thumb under. */
const bar = (thing: HoldToFind['thing'], r: number): HoldToFind => {
  const k = Math.max(0, Math.min(1, (r - 0.02) / 0.06))
  return { side: -1, thing, wrist: [0, r * 0.7 + 0.022, 0.078 + r * 0.2], turn: turn([0, -0.3, -1], [0, -1, 0.3]), pose: shut(1.2 - 0.75 * k, 1.35 - 0.6 * k, 0.8 - 0.3 * k, [0.55, 1.1 - 0.4 * k, 0.4, 0.4, 0.5]), balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, eye: [-0.1, 0.3, 0.4] }
}

/** The arm he binds, behind the roll that goes round it. */
const hisArm = (press: Press): Mesh => stood(cutOf(press, 'his arm', (m) => m.lathe('#bb917c', [[-0.09, 0.0285, 0.026], [0.09, 0.0325, 0.0295]], 9)), [0, 0, -0.051])
/** The round in the first chamber, so far in (the gun's frame), as loading.ts has it. */
const MOUTH = 0.0425
const roundIn = (seat: number): P => inChamber(0, OPENS, 0, MOUTH * (1 - seat)).toArray() as unknown as P
const aRound = ({ press }: Making, seat: number): Mesh => stood(cutOf(press, 'round', cutRound), roundIn(seat), undefined, 1.05)
/** The end of the rod struck home, with the cylinder out. */
const rodEnd: P = ((): P => { const c = new Vector3(CYLINDER.at[0] - CRANE.x, CYLINDER.at[1] - CRANE.y, 0).applyAxisAngle(new Vector3(0, 0, 1), OPENS); return [c.x + CRANE.x, c.y + CRANE.y, CYLINDER.at[2] - CYLINDER.half - ROD.long + ROD.stroke] })()
/** Rounds lying across the hand, one beside the other, let down on its skin and on those under them: where their middles come to, the right hand's frame. */
export const ACROSS = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2)
/** The hand they lie in as he keeps them: the ball of the thumb is up already. */
export const KEPT: HandPose = { ...HAND.cup, thumb: [0.5, 1.12, 0.25, 0.2, 0.5] }
export const SPARE = { x: -0.0085, along: [0.043, 0.0588, 0.0746, 0.0509, 0.0667] } as const
export const COUNTED = { x: 0.001, along: [0.0644, 0.0472, 0.0816, 0.03, 0.0988, 0.116] } as const

export const HOLDS: Readonly<Record<string, HoldToFind>> = {
  // ---- the guns
  revolver: {
    side: 1, thing: (make) => revolver(make), // From behind: the grip's back lies in the fork of his thumb and along his palm, and his arm comes to it from his right.
    wrist: [0.018, -0.042, 0.108], turn: turn([0.34, -0.04, -1], [-1, 0.02, -0.34]), pose: { ...HAND.grip, thumb: [0.55, 0.95, 0.25, 0.2, 0.35] },
    balls: { index: 'trigger', middle: 'frame', ring: 'frame', little: 'frame', thumb: 'frame' }, near: { thumb: [-0.022, 0.006, 0.002, 16] }, meets: [{ hand: [0.031, 0.066, 0.012], thing: [0.0, -0.01, 0.04], within: 13 }], stiff: 5, palm: true, wraps: true, indexAlone: true, eye: [-0.2, 0.25, 0.4],
  },
  // The thumb goes up to the spur, and draws it back; the finger draws the trigger; and lies along the frame while the cylinder is out.
  spur: { side: 1, from: 'revolver', thing: (make) => revolver(make), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, wristStays: true, stays: ['index', 'middle', 'ring', 'little'], balls: { thumb: 'hammer' }, eye: [-0.2, 0.3, 0.4], keeps: 0.1 },
  cocked: { side: 1, from: 'halfCocked', thing: (make) => revolver(make, 0, 1), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, wristStays: true, stays: ['index', 'middle', 'ring', 'little'], balls: { thumb: 'hammer' }, eye: [-0.2, 0.3, 0.4], keeps: 0.02, anywhere: ['thumb'] },
  halfCocked: { side: 1, from: 'spur', thing: (make) => revolver(make, 0, 0.5), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, wristStays: true, stays: ['index', 'middle', 'ring', 'little'], balls: { thumb: 'hammer' }, eye: [-0.2, 0.3, 0.4], keeps: 0.02, anywhere: ['thumb'] },
  halfDrawn: { side: 1, from: 'revolver', thing: (make) => revolver(make, 0, 0, 0.5), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, wristStays: true, stays: ['thumb', 'middle', 'ring', 'little'], balls: { index: 'trigger' }, eye: [0.3, 0.1, 0.3], keeps: 0.1 },
  drawn: { side: 1, from: 'halfDrawn', thing: (make) => revolver(make, 0, 0, 1), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, wristStays: true, stays: ['thumb', 'middle', 'ring', 'little'], balls: { index: 'trigger' }, eye: [0.3, 0.1, 0.3], keeps: 0.1 },
  laid: { side: 1, from: 'revolver', thing: (make) => revolver(make, OPENS), wrist: [0, 0, 0], turn: turn([0, 0, -1], [-1, 0, 0]), pose: HAND.grip, // And his thumb goes down round the grip, out of the way of what is brought to the cylinder.
    wristStays: true, stays: ['middle', 'ring', 'little'], balls: { index: 'frame', thumb: 'frame' }, near: { index: [0.016, 0.006, -0.075, 14], thumb: [-0.02, -0.02, 0.014, 10] }, eye: [0.3, 0.1, 0.3], keeps: 0.05 },
  over: {
    side: -1, needs: ['revolver'], thing: (make) => group(revolver(make), otherHand(make, 1, 'revolver')), wrist: [-0.045, -0.07, 0.085], turn: turn([0.42, 0.05, -1], [1, 0.05, 0.35]), pose: { ...HAND.over, thumb: [0.4, 0.5, 0.2, 0.15, 0.1] },
    balls: { index: 'right hand', middle: 'right hand', ring: 'right hand', little: 'right hand', thumb: 'frame' }, near: { thumb: [-0.022, 0.006, -0.03, 16] }, palm: true, wraps: true, eye: [-0.25, 0.25, 0.4],
  },
  rifle: {
    side: 1, thing: ({ press }) => createRifle(press).gun, // His finger lies along the wood over the guard, as one does who is not about to shoot.
    wrist: [0.046, 0.004, 0.142], turn: turn([-0.25, 0.02, -1], [-1, 0.1, 0.25]), pose: { ...HAND.grip, index: [0.1, 0.05, 0.2, 0.1], thumb: [0.35, 0.25, 0.2, 0.1, 0] },
    balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, // His thumb along its right shoulder, out of the way of his eye.
    near: { thumb: [0.02, 0.052, 0.03, 16], index: [0.024, 0.03, -0.03, 18] }, stiff: 3, palm: true, wraps: true, indexAlone: true, eye: [-0.2, 0.25, 0.4],
  },
  fore: {
    side: -1, thing: ({ press }) => createRifle(press).gun, // The wood lies across his palm: the fingers come up its right side from under it, the thumb up its left, where he sees it.
    wrist: [-0.062, -0.035, -0.225], turn: turn([0.8, 0.12, -0.58], [-0.05, 0.98, 0.14]), pose: { index: [0.05, 0.7, 0.8, 0.45], middle: [0, 0.75, 0.9, 0.5], ring: [-0.03, 0.8, 0.95, 0.5], little: [-0.08, 0.85, 0.9, 0.5], thumb: [0.6, 0.75, 0.2, 0.15, 0.3] },
    balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, near: { thumb: [-0.027, 0.055, -0.29, 16], index: [0.026, 0.055, -0.3, 18], ring: [0.027, 0.05, -0.25, 20] }, palm: true, wraps: true, eye: [-0.3, 0.1, 0.1],
  },
  magazine: {
    // In its well: he has it by what stands out of the gun.
    side: -1, thing: ({ press }) => { const r = createRifle(press); r.show(7, 12); r.magazine.position.set(0, 0, 0); const [x, y, z] = RIFLE.well; return group(r.magazine, stood(r.gun, [-x, -y, -z])) }, wrist: [-0.07, -0.07, 0.055], turn: turn([0.45, 0.25, -0.75], [0.8, 0, 0.45]), pose: { index: [0.05, 0.345, 1.026, 0.8], middle: [0, 0.497, 1.2, 0.8], ring: [-0.03, 0.635, 1.2, 0.8], little: [-0.08, 0.773, 1.053, 0.7], thumb: [0.4, 0.2, 0.233, 0.1, 0.2] },
    balls: { index: 'magazine', middle: 'magazine', ring: 'magazine', little: 'magazine', thumb: 'magazine' }, near: { thumb: [-0.012, 0.0, 0.01, 24] }, palm: true, wraps: true, eye: [0, 0.05, 0.4],
  },
  // ---- the rounds: those he keeps shut in three fingers, told in the hand's own frame; the one between thumb and forefinger, two thirds in its chamber, and pressed home, in the gun's
  spares: {
    side: 1, thing: (make) => group(...lay(make, SPARE, KEPT, 'spare', 1.06)), wrist: [0, 0, 0], turn: new Quaternion(), wristStays: true, stays: ['index', 'thumb'], pose: { ...shut(1.05, 1.25, 0.85, KEPT.thumb), index: [0.04, 0.42, 0.7, 0.5] },
    balls: { middle: '', ring: '', little: '' }, wraps: true, eye: [0.25, 0.1, 0.4], keeps: 0.2,
  },
  pinch: {
    side: -1, needs: ['spares', 'laid'], // On its way in his hand is farther back, by so much of the way: what he holds the gun with has to be clear of it there as well.
    thing: (make) => group(revolver(make, OPENS), aRound(make, 0.67), otherHand(make, 1, 'laid'), ...[0.33, 0.67, 1.1].map((k) => { const g = group(otherHand(make, 1, 'laid')); g.position.z = -MOUTH * k; return g })), wrist: [-0.115, 0.075, 0.03], turn: turn([0.8, -0.58, -0.1], [0.05, 0.1, -1]), pose: (make) => ({ ...make.found('spares').pose, index: [0.04, 0.5, 0.95, 0.6], thumb: [0.5, 1.05, 0.25, 0.2, 0.6] }),
    stays: ['middle', 'ring', 'little'], balls: { index: 'round', thumb: 'round' }, pinches: { at: roundIn(0.67), along: [0, 0, 1] }, indexAlone: true, eye: [-0.1, 0.1, 0.4], keeps: 0.15,
  },
  presses: {
    side: -1, from: 'pinch', thing: (make) => { const back = group(otherHand(make, 1, 'laid')); back.position.z = -MOUTH * 0.33; const half = group(otherHand(make, 1, 'laid')); half.position.z = -MOUTH * 0.17; return group(revolver(make, OPENS), aRound(make, 1), otherHand(make, 1, 'laid'), half, back) }, wrist: [0, 0, 0], turn: new Quaternion(), pose: (make) => { const p = make.found('pinch').pose; return { ...p, index: [p.index[0], p.index[1] - 0.25, p.index[2] - 0.2, p.index[3]] } },
    stays: ['middle', 'ring', 'little'], balls: { thumb: 'round' }, near: { thumb: [...(inChamber(0, OPENS, 0, 0).add(new Vector3(0, 0, 0.022)).toArray() as unknown as P), 3] }, indexAlone: true, eye: [-0.1, 0.1, 0.4], keeps: 0.15,
  },
  drum: {
    side: -1, needs: ['laid'], thing: (make) => group(revolver(make, OPENS), otherHand(make, 1, 'laid')), wrist: [-0.115, -0.06, -0.1], turn: turn([0.3, 0.9, 0.1], [1, -0.3, 0.1]), pose: { ...HAND.lays, thumb: [0.7, 0.2, 0.2, 0.1, 0.2] }, balls: { index: 'drum', middle: 'drum' }, palm: true, eye: [-0.3, 0.1, 0.3], keeps: 0.3,
  },
  // Shut again: the flat of his fingers on the drum in its window, from the left.
  drumShut: {
    side: -1, needs: ['laid'], thing: (make) => group(revolver(make), otherHand(make, 1, 'laid')), wrist: [-0.062, -0.045, 0.0], turn: turn([0.1, 0.8, -0.55], [1, -0.05, 0.1]), pose: { ...HAND.lays, thumb: [0.75, -0.1, 0.1, 0.05, 0] }, balls: { index: 'drum', middle: 'drum', ring: 'drum' }, eye: [-0.3, 0.1, 0.3], keeps: 0.3,
  },
  // The heel of his hand on the end of the rod, pushed home, his fingers off to the side.
  strikes: {
    side: -1, thing: (make) => { const g = revolver(make, OPENS); g.traverse((o) => { if (o.name === 'rod') o.position.z += ROD.stroke }); return g }, wrist: [-0.09, 0.03, -0.17], turn: turn([0.62, -0.78, 0.06], [0, 0, 1]), pose: { ...HAND.flat, thumb: [1.0, 0.05, 0.1, 0.05, 0] },
    balls: {}, meets: [{ hand: [-0.004, 0.036, 0.024], thing: rodEnd, within: 2 }], palm: true, eye: [-0.3, 0.2, -0.45], keeps: 0.4, stiff: 1,
  },
  // ---- what he carries, its own frame
  lamp: { side: -1, thing: ({ press }) => cutOf(press, 'hand lamp', (m) => cutLamp(m, false)), wrist: [0, 0.215, 0.082], turn: turn([0, -0.25, -1], [0, -1, 0.25]), pose: shut(1.15, 1.5, 0.95, [0.6, 0.9, 0.4, 0.4, 0.4]), balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, eye: [-0.2, 0.35, 0.4], near: { thumb: [0.03, 0.176, 0.012, 20] } },
  bottle: { side: -1, thing: ({ press }) => cutOf(press, 'bottle', (m) => cutBottle(m, 2)), wrist: [-0.055, BOTTLE.grip, 0.075], turn: turn([0.75, 0, -0.65], [0.65, 0, -0.75]), pose: { ...HAND.bottle, thumb: [0.85, 0.6, 0.3, 0.25, 0.3] }, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, eye: [-0.05, 0.15, 0.45] },
  carton: { side: -1, thing: ({ press }) => cutOf(press, 'carton', cutCarton), wrist: [0, -0.075, -0.045], turn: turn([0, 1, 0], [0, 0, 1]), pose: { ...HAND.cup, thumb: [0.72, 0.5, 0.25, 0.2, 0.3] }, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, eye: [0, 0.15, 0.4] },
  roll: { side: -1, thing: ({ press }) => cutOf(press, 'roll', (m) => m.lathe('#d8d1ba', [[-0.034, 0.038, 0.038], [0.034, 0.038, 0.038]], 9)), wrist: [0.075, 0, -0.056], turn: turn([-1, 0, 0.05], [0, 0, 1]), pose: { ...HAND.cup, thumb: [0.72, 0.6, 0.25, 0.2, 0.3] }, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, wraps: true, eye: [0, 0.15, 0.4] },
  treat: { side: -1, thing: ({ press }) => cutOf(press, 'treat', cutTreat), wrist: [0, -0.066, -0.032], turn: turn([0, 1, 0], [0, 0, 1]), pose: { ...HAND.cup, thumb: [0.8, 0.3, 0.2, 0.1, 0] }, balls: { middle: '' }, palm: true, eye: [0, 0.15, 0.4] },
  pen: {
    // On the paper with its point: that lies under it, `PAPER` out of it (pen.ts).
    side: -1, thing: ({ press }) => group(cutOf(press, 'pen', cutPen), stood(cutOf(press, 'paper', (m) => m.box('#d0c8b0', 0, -0.0015, 0, 0.21, 0.003, 0.17)), [0, 0, 0], new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...PAPER)))), wrist: [0.045, 0.03, 0.115], turn: turn([-0.35, 0.05, -0.95], [-0.7, -0.6, 0.2]), pose: { index: [0.02, 0.55, 0.75, 0.4], middle: [0, 0.75, 1.0, 0.55], ring: [-0.02, 0.95, 1.2, 0.7], little: [-0.05, 1.05, 1.2, 0.7], thumb: [0.5, 1.0, 0.3, 0.3, 0.6] },
    balls: { index: 'pen', middle: 'pen', thumb: 'pen' }, near: { index: [0, 0.036, 0, 9], thumb: [0, 0.04, 0, 9], middle: [0, 0.028, 0, 9] }, pinches: { at: [0, 0.03, 0], along: [0, 1, 0] }, eye: [-0.1, 0.3, 0.35], keeps: 0.2,
  },
  // The dressing as he winds it, new and nearly all of it off, along his other arm, which lies behind it.
  winds: { side: -1, thing: ({ press }) => group(cutOf(press, 'roll', (m) => m.lathe('#d8d1ba', [[-0.024, 0.0283, 0.0283], [0.024, 0.0283, 0.0283]], 9)), hisArm(press)), wrist: [0.02, 0.05, 0.115], turn: turn([-0.15, -0.35, -0.9], [0.1, -0.9, 0.35]), pose: { ...HAND.pinch, thumb: [0.6, 1.0, 0.3, 0.3, 0.5] }, balls: { index: 'roll', middle: 'roll', thumb: 'roll' }, eye: [-0.1, 0.3, 0.35], keeps: 0.3 },
  windsHalf: { side: -1, from: 'winds', thing: ({ press }) => group(cutOf(press, 'roll', (m) => m.lathe('#d8d1ba', [[-0.024, 0.0204, 0.0204], [0.024, 0.0204, 0.0204]], 9)), hisArm(press)), wrist: [0, 0, 0], turn: new Quaternion(), pose: HAND.pinch, balls: { index: 'roll', middle: 'roll', thumb: 'roll' }, eye: [-0.1, 0.3, 0.35], keeps: 1.2 },
  windsLast: { side: -1, from: 'windsHalf', thing: ({ press }) => group(cutOf(press, 'roll', (m) => m.lathe('#d8d1ba', [[-0.024, 0.0125, 0.0125], [0.024, 0.0125, 0.0125]], 9)), hisArm(press)), wrist: [0, 0, 0], turn: new Quaternion(), pose: HAND.pinch, balls: { index: 'roll', middle: 'roll', thumb: 'roll' }, eye: [-0.1, 0.3, 0.35], keeps: 1.2 },
  // The paper map's edge: the sheet at z 0 on the side of x above 0, the thumb before it and the fingers behind.
  map: { side: -1, thing: ({ press }) => cutOf(press, 'sheet', (m) => m.box('#d0c8b0', 0.1, 0, 0, 0.2, 0.3, 0.0006)), wrist: [-0.032, -0.05, -0.022], turn: turn([0.86, 0.5, 0], [0.12, 0, 1]), pose: { index: [0.12, 0.05, 0.1, 0.06], middle: [0.02, 0.05, 0.1, 0.06], ring: [-0.08, 0.08, 0.12, 0.06], little: [-0.2, 0.12, 0.16, 0.08], thumb: [0.7, 0.85, 0.3, 0.2, 0.5] }, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, near: { thumb: [0.052, 0.012, 0.0003, 12], index: [0.1, 0.05, -0.0003, 25] }, eye: [0, 0, 0.45], keeps: 0.4 },

  // ---- bars, by how thick they are: 0 along x, he stands on the side of +z
  bar13: bar(round(0.013), 0.013), bar22: bar(square(0.045), 0.0225), bar28: bar(square(0.056), 0.028), bar37: bar(square(0.075), 0.0375), bar39: bar(round(0.039, 0.118, 9), 0.039), bar46: bar(round(0.046, 0.4, 6), 0.046), bar54: bar(round(0.054), 0.054), bar79: bar(round(0.079, 0.5, 8), 0.079),
  /** A jeep's wheel and the tunnel door's. */
  rimJeep: bar(rim(0.1985, 0.037, 0.03, 48), 0.017), rimDoor: bar(rim(0.3065, 0.061, 0.049, 48), 0.028),
  /** The relay's bar, too thick to close on: his palm on its face, his fingers hooked over its upper edge. */
  relay: { side: -1, thing: square(0.249, 0.197, 0.6), wrist: [0, 0.03, 0.128], turn: turn([0.12, 1, -0.05], [0, -0.05, -1]), pose: { index: [0.03, 1.25, 0.35, 0.15], middle: [0, 1.25, 0.35, 0.15], ring: [-0.03, 1.25, 0.35, 0.15], little: [-0.08, 1.2, 0.35, 0.15], thumb: [0.9, 0.05, 0.1, 0.05, 0] }, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, eye: [-0.2, 0.45, 0.4] },
  /** Flat against a plate at z 0, the fingers up. */
  plate: { side: -1, thing: ({ press }) => cutOf(press, 'plate', (m) => m.box('#808080', 0, 0, -0.02, 0.34, 0.5, 0.04)), wrist: [0, -0.1, 0.024], turn: turn([0.12, 1, 0.02], [0, 0.02, -1]), pose: HAND.open, balls: { index: '', middle: '', ring: '', little: '', thumb: '' }, palm: true, eye: [0.35, 0.1, 0.25] },
}

/** Rounds let down on the open palm: `along` it at `x`, each so far before it that it lies on the skin, or on the ones before it. */
function lay(make: Making, { x, along }: { readonly x: number; readonly along: readonly number[] }, pose: HandPose, name: string, size: number): Mesh[] {
  return laid(make, { x, along }, pose, size).map((p) => stood(cutOf(make.press, name, cutRound), p, ACROSS, size))
}
export function laid(make: Making, { x, along }: { readonly x: number; readonly along: readonly number[] }, pose: HandPose, size: number): P[] {
  const h = make.hand(1), at = h.mesh.geometry.getAttribute('position'), out: P[] = []
  h.write(pose)
  const R = 0.0072 * size, long = 0.0215 * size, a = new Vector3(), b = new Vector3(), q = new Vector3()
  for (const y of along) {
    let z = 0
    // The skin under it, asked between its corners as well.
    for (let i = 0; i < at.count; i += 3) for (let g = 0; g <= 5; g++) for (let t = 0; t <= 5 - g; t++) {
      q.fromBufferAttribute(at, i).multiplyScalar(1 - (g + t) / 5).addScaledVector(a.fromBufferAttribute(at, i + 1), g / 5).addScaledVector(b.fromBufferAttribute(at, i + 2), t / 5)
      const dy = Math.abs(q.y - y)
      if (q.z > 0 && Math.abs(q.x - x) < long && dy < R) z = Math.max(z, q.z + Math.sqrt(R * R - dy * dy))
    }
    for (const [, y1, z1] of out) { const dy = Math.abs(y1 - y); if (dy < 2 * R) z = Math.max(z, z1 + Math.sqrt(4 * R * R - dy * dy)) }
    out.push([x, y, z + 0.0002])
  }
  return out
}

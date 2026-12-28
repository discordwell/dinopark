import { Matrix4, Quaternion, Vector3 } from 'three'
import { Cut, tile } from '../ink.ts'
import { PEN_OUT } from '../../../../core/data/ownHands.ts'
import { HAND } from './hand.ts'
import { frameOf, smooth, v, type Wrist } from './loading.ts'

/** His pen (R445), along Y with its point at the origin: blue, its cap on its end, as thick as it is in a hand. */
export function cutPen(m: Cut): void {
  const was = m.surface
  m.surface = tile.enamel
  m.post('#d9dde0', 0, 0.006, 0, 0.0009, 0.012, 0.0032, 7)
  m.post('#1f4fa8', 0, 0.052, 0, 0.0046, 0.08, 0.0048, 7)
  m.post('#dfe7ee', 0, 0.094, 0, 0.0051, 0.005, 0.0051, 7)
  m.post('#17386f', 0, 0.119, 0, 0.0056, 0.046, 0.0052, 7)
  m.box('#c6ccd2', 0.0058, 0.118, 0, 0.0014, 0.034, 0.0034)
  m.surface = was
}

/** The map folded to a hand's size, its print up (+Y) and what he has struck out on it: he writes on it against his arm. */
export function cutFolded(m: Cut): void {
  const was = m.surface
  m.surface = tile.enamel
  for (let k = 0; k < 3; k++) m.box(k % 2 ? '#c9bfa3' : '#ddd3b6', 0.0015 * k, -0.0035 * k, 0.0012 * k, 0.118, 0.003, 0.16)
  const on = (ink: string, x: number, z: number, w: number, d: number): void => m.box(ink, x, 0.0018, z, w, 0.0008, d)
  on('#9fb978', -0.028, -0.03, 0.05, 0.07)
  on('#87b3c0', 0.032, -0.052, 0.036, 0.03)
  on('#c79a63', 0.006, 0.02, 0.1, 0.007)
  on('#c79a63', 0.012, -0.02, 0.007, 0.11)
  on('#b98a72', 0.034, 0.047, 0.026, 0.02)
  m.surface = was
}

/** How far it is out, 0 in the coat to 1 on the paper, for a share of its time; and how far along its strokes. */
const between = (x: number, a: number, b: number): number => smooth((x - a) / (b - a))
export const penShare = (t: number): number => between(t, 0, PEN_OUT.up) * (1 - between(t, PEN_OUT.down, 1))
const across = (t: number): number => { const k = Math.max(0, Math.min(1, (t - PEN_OUT.up) / (PEN_OUT.down - PEN_OUT.up))) * PEN_OUT.strokes, i = Math.floor(k), f = smooth(k - i); return i % 2 === 0 ? f : 1 - f }

const SHEET = { at: v(-0.012, -0.176, -0.385), turn: new Quaternion().setFromUnitVectors(v(0, 1, 0), v(-0.1, 0.72, 0.69).normalize()) } as const
/** Where between thumb and forefinger the point of it stands, and the way it goes back from there, in the left hand's frame. */
const POINT = v(0.012, 0.104, 0.066), BACK = v(-0.2, -0.46, -0.72).normalize()

/** The hand at its strokes, `t` its share of PEN_OUT.seconds, and the pen and the sheet as they lie then, eye space. */
export function atPaper(t: number): { readonly wrist: Wrist; readonly pen: Matrix4; readonly sheet: Matrix4 } {
  const turn = frameOf(v(0.6, -0.42, -0.68), v(0.36, -0.82, 0.34)), s = across(t), lift = v(0, -0.2 * (1 - penShare(t)), 0.03 * (1 - penShare(t)))
  // To and fro over the sheet, a little farther down it at every stroke.
  const point = SHEET.at.clone().add(v(-0.03 + 0.06 * s, 0.004, -0.012 + 0.022 * t).applyQuaternion(SHEET.turn)), at = point.clone().sub(POINT.clone().applyQuaternion(turn)).add(lift)
  const wrist: Wrist = { at, turn, pose: HAND.pinch }
  const pen = new Matrix4().compose(at, turn, new Vector3(1, 1, 1)).multiply(new Matrix4().compose(POINT, new Quaternion().setFromUnitVectors(v(0, 1, 0), BACK), new Vector3(1, 1, 1)))
  return { wrist, pen, sheet: new Matrix4().compose(SHEET.at.clone().add(lift), SHEET.turn, new Vector3(1, 1, 1)) }
}

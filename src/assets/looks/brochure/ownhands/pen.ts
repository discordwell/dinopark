import { Matrix4, Quaternion, Vector3 } from 'three'
import { Cut, tile } from '../ink.ts'
import { PEN_OUT } from '../../../../core/data/ownHands.ts'
import { between, smooth, v, type Wrist } from './loading.ts'
import { hold, inHand, turnedSo } from './hold.ts'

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

/** The map folded to a quarter of itself, metres. */
export const FOLDED = { wide: 0.21, deep: 0.17 } as const
/** That map, its print up (+Y): he writes on it against his arm. */
export function cutFolded(m: Cut): void {
  const was = m.surface
  m.surface = tile.enamel
  for (let k = 0; k < 3; k++) m.box(k % 2 ? '#c9bfa3' : '#ddd3b6', 0.0015 * k, -0.0035 * k, 0.0012 * k, FOLDED.wide, 0.003, FOLDED.deep)
  const on = (ink: string, x: number, z: number, w: number, d: number): void => m.box(ink, x, 0.0018, z, w, 0.0008, d)
  on('#9fb978', -0.05, -0.034, 0.07, 0.066)
  on('#87b3c0', 0.062, -0.052, 0.06, 0.036)
  on('#c79a63', 0.004, 0.02, 0.18, 0.008)
  on('#c79a63', 0.012, -0.01, 0.008, 0.13)
  on('#b98a72', 0.064, 0.05, 0.044, 0.026)
  m.surface = was
}

/** How far it is out, 0 in the coat to 1 on the paper, for a share of its time; and how far along its strokes. */
export const penShare = (t: number): number => between(t, 0, PEN_OUT.up) * (1 - between(t, PEN_OUT.down, 1))
const across = (t: number): number => { const k = Math.max(0, Math.min(1, (t - PEN_OUT.up) / (PEN_OUT.down - PEN_OUT.up))) * PEN_OUT.strokes, i = Math.floor(k), f = smooth(k - i); return i % 2 === 0 ? f : 1 - f }

const SHEET = { at: v(-0.062, -0.118, -0.4), turn: new Quaternion().setFromUnitVectors(v(0, 1, 0), v(-0.06, 0.6, 0.8).normalize()) } as const
/** The way out of the paper as the pen stands on it, a unit long, the pen's own frame. */
export const PAPER = [0.05, 0.8, 0.598] as const
/** Its point, the left hand's frame. */
const POINT = new Vector3().setFromMatrixPosition(inHand(hold('pen')))

/** The hand at its strokes, `t` its share of PEN_OUT.seconds, and the sheet as it lies then, eye space. */
export function atPaper(t: number): { readonly wrist: Wrist; readonly sheet: Matrix4 } {
  const stands = turnedSo(new Vector3(...PAPER), v(0, 0, 1), v(0, 1, 0).applyQuaternion(SHEET.turn), v(-0.35, -0.2, 1)), turn = stands.multiply(hold('pen').turn), s = across(t), lift = v(0, -0.2 * (1 - penShare(t)), 0.03 * (1 - penShare(t)))
  // To and fro over the sheet, a little farther down it at every stroke.
  const point = SHEET.at.clone().add(v(-0.025 + 0.055 * s, 0.004, -0.012 + 0.024 * t).applyQuaternion(SHEET.turn)), at = point.clone().sub(POINT.clone().applyQuaternion(turn)).add(lift)
  return { wrist: { at, turn, pose: hold('pen').pose }, sheet: new Matrix4().compose(SHEET.at.clone().add(lift), SHEET.turn, new Vector3(1, 1, 1)) }
}

/**
 * The coordinating session's ruling J (2026-12-21, R203): what a ring promises can be found from inside the ring. Every ring
 * the paper draws reaches PLACE_SIGNS.ringMetres to each side of its sign, and from the open ground inside it the sign
 * is read: within PLACE_SIGNS.readMetres of a face, no more than PLACE_SIGNS.gateName.offSquareDegrees off square-on to
 * it, nothing that stops sight between but the sign's own thing. Three step-mode players stood 13.5 to 77 m from a job's
 * box inside its ring as drawn (about 50 m) and saw nothing to use (night-step-31 to -33).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel, WaySign } from '../../contract/way.ts'
import { boardHalf, boardY, PLACE_SIGNS } from '../data/mapNight.ts'
import { distance, forward, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { levelNav } from '../../level/geometry.ts'
import { clearToWords, gateNameFaces, onThing, type SignFace } from './wayBodies.ts'
import { fieldTo } from './way.ts'
import { cellOfWorld } from '../ids.ts'
import { wrapAngle } from './player.ts'

export type { SignFace }

/**
 * A sign's faces. The town's name is on its gate (gateNameFaces: the lintel's front and back, each end wall). A board
 * sign (the airfield's, a sensor's) is one closed box (the coordinating session's ruling O, R208, PLACE_SIGNS.board):
 * each of its four sides carries the whole word, a quarter turn apart, the first the sign's own yaw, each side's words
 * `boardHalf` out from the box's middle and as wide as their letters.
 */
export function signFaces(way: Pick<WayLevel, 'town'>, sign: WaySign): readonly SignFace[] {
  if (sign.place === 'town') return gateNameFaces(way)
  const name = PLACE_SIGNS.names?.[sign.place] ?? ''
  const out = boardHalf(name)
  const words = (name.length * PLACE_SIGNS.board.letterMetres) / 2
  const foot = boardY({ place: sign.place, ...(sign.beside === true ? { beside: true } : {}) }) - PLACE_SIGNS.board.capMetres / 2
  return [0, 1, 2, 3].map((k) => {
    const yaw = wrapAngle(sign.yaw + (k * Math.PI) / 2)
    return { middle: onThing(sign.at, yaw, [0, out]), yaw, ends: [-1, 1].map((s) => onThing(sign.at, yaw, [s * words, out])), foot }
  })
}

/** The way each face of a sign that carries its words looks, as PlayerState.yaw (WayView.signs[].faces). */
export function signFaceYaws(way: Pick<WayLevel, 'town'>, sign: WaySign): readonly number[] {
  return signFaces(way, sign).map((f) => f.yaw)
}

/** The ids of the colliders that are the sign's own thing (sight to its words passes them): the gate's, for the town. */
const ownOf = (sign: WaySign): string => (sign.place === 'town' ? 'way:gate:' : `way:sign:${sign.place}:`)

/**
 * Whether a sign is in sight from `from`: some face's words within reading distance with nothing between, from anywhere
 * in front of the face (R208: a box's far side is behind the box).
 */
export function signInSight(level: BreachLevel, way: Pick<WayLevel, 'town'>, sign: WaySign, from: Vec2): boolean {
  return signFaces(way, sign).some((f) => distance(from, f.middle) <= PLACE_SIGNS.readMetres && inFront(f, from) && [f.middle, ...f.ends].every((p) => clearToWords(level, from, p, ownOf(sign), f.foot)))
}

/** Whether `from` stands in front of a face's plane. */
const inFront = (f: SignFace, from: Vec2): boolean => {
  const out = forward(f.yaw)
  return (from.x - f.middle.x) * out.x + (from.z - f.middle.z) * out.z > 0
}

/** Whether a sign is read from `from`: in sight, from in front of a face and no more than offSquareDegrees off square-on to it. */
export function signRead(level: BreachLevel, way: Pick<WayLevel, 'town'>, sign: WaySign, from: Vec2): boolean {
  const most = exact.cos((PLACE_SIGNS.gateName.offSquareDegrees * Math.PI) / 180)
  return signFaces(way, sign).some((f) => {
    const d = distance(from, f.middle)
    if (d > PLACE_SIGNS.readMetres) return false
    const out = forward(f.yaw)
    const square = d < 1e-6 ? 1 : ((from.x - f.middle.x) * out.x + (from.z - f.middle.z) * out.z) / d
    return square >= most && [f.middle, ...f.ends].every((p) => clearToWords(level, from, p, ownOf(sign), f.foot))
  })
}

/** What a ring's open ground sees of its sign: the points on open ground inside it, and of those how many have it in sight and read it. */
export interface RingSight {
  readonly open: number
  readonly inSight: number
  readonly read: number
}

/**
 * R203 (J): the open ground inside the ring centred on `sign` (PLACE_SIGNS.ringMetres, else `metres`): a point every
 * `step` metres on the site where the level's walk grid has ground a walker stands on and walks to from where control
 * comes back at the checkpoint.
 */
export function ringPoints(level: BreachLevel, way: Pick<WayLevel, 'checkpoint'>, sign: WaySign, step = 2, metres = PLACE_SIGNS.ringMetres ?? PLACE_SIGNS.readMetres): readonly Vec2[] {
  const nav = levelNav(level)
  const walked = fieldTo(level, way.checkpoint.back?.at ?? way.checkpoint.desk, 1)
  const out: Vec2[] = []
  const n = Math.floor(metres / step)
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      if ((i * i + j * j) * step * step > metres * metres) continue
      const p = { x: sign.at.x + i * step, z: sign.at.z + j * step }
      const ci = Math.floor((p.x - nav.origin.x) / nav.cellSize)
      const cj = Math.floor((p.z - nav.origin.z) / nav.cellSize)
      if (cellOfWorld(p, level.cellWorldMetres) === null) continue
      if (ci < 0 || cj < 0 || ci >= nav.cols || cj >= nav.rows || nav.blocked[cj * nav.cols + ci] === 1 || !Number.isFinite(walked[cj * nav.cols + ci]!)) continue
      out.push(p)
    }
  return out
}

/** R203 (J): of a ring's open ground (ringPoints), how many points have its sign in sight and how many read it. */
export function ringSight(level: BreachLevel, way: Pick<WayLevel, 'town' | 'checkpoint'>, sign: WaySign, step = 2, metres = PLACE_SIGNS.ringMetres ?? PLACE_SIGNS.readMetres): RingSight {
  const points = ringPoints(level, way, sign, step, metres)
  return {
    open: points.length,
    inSight: points.filter((p) => signInSight(level, way, sign, p)).length,
    read: points.filter((p) => signRead(level, way, sign, p)).length,
  }
}

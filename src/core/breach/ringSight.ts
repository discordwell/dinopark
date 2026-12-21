/**
 * The coordinating session's ruling J (2026-12-21, R203): what a ring promises can be found from inside the ring. Every ring
 * the paper draws reaches PLACE_SIGNS.ringMetres to each side of its sign, and from the open ground inside it the sign
 * is read: within PLACE_SIGNS.readMetres of a face, no more than PLACE_SIGNS.gateName.offSquareDegrees off square-on to
 * it, nothing that stops sight between but the sign's own thing. Three step-mode players stood 13.5 to 77 m from a job's
 * box inside its ring as drawn (about 50 m) and saw nothing to use (night-step-31 to -33).
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel, WaySign } from '../../contract/way.ts'
import { PLACE_SIGNS } from '../data/mapNight.ts'
import { distance, forward, sub, type Vec2 } from '../geom/vec2.ts'
import { raycast } from '../geom/ray.ts'
import * as exact from '../geom/exactMath.ts'
import { levelColliders, levelNav } from '../../level/geometry.ts'
import { onThing } from './wayBodies.ts'
import { fieldTo } from './way.ts'
import { cellOfWorld } from '../ids.ts'
import { wrapAngle } from './player.ts'

/** One face of a sign that carries its words: the middle of the words, the way the face looks (as PlayerState.yaw), the words' two ends. */
export interface SignFace {
  readonly middle: Vec2
  readonly yaw: number
  readonly ends: readonly Vec2[]
}

/**
 * A sign's faces. The town's name is on its gate's lintel, facing the park (PLACE_SIGNS.gateName: its two ends are read as
 * `gateNameInView` reads them), and on the lintel's back as on its front (PLACE_SIGNS.gateNameBack). A board on two
 * posts (the airfield's, a sensor's) carries its words on PLACE_SIGNS.boardFaces faces round its middle, each a quarter
 * turn on from the one before, the first the sign's own yaw (two: back to back).
 */
export function signFaces(way: Pick<WayLevel, 'town'>, sign: WaySign): readonly SignFace[] {
  return signFaceYaws(way, sign).map((yaw) => {
    if (sign.place !== 'town') return { middle: sign.at, yaw, ends: [] }
    const { at } = way.town.gate
    const name = PLACE_SIGNS.gateName
    return { middle: onThing(at, yaw, [0, name.out]), yaw, ends: [-1, 1].map((s) => onThing(at, yaw, [s * name.halfWide, name.out])) }
  })
}

/** The way each face of a sign that carries its words looks, as PlayerState.yaw (WayView.signs[].faces). */
export function signFaceYaws(way: Pick<WayLevel, 'town'>, sign: WaySign): readonly number[] {
  if (sign.place === 'town') {
    const { yaw } = way.town.gate
    return PLACE_SIGNS.gateNameBack ? [yaw, wrapAngle(yaw + Math.PI)] : [yaw]
  }
  const step = (2 * Math.PI) / PLACE_SIGNS.boardFaces
  return Array.from({ length: PLACE_SIGNS.boardFaces }, (_, k) => wrapAngle(sign.yaw + k * step))
}

/** The ids of the colliders that are the sign's own thing (sight to its words passes them): the gate's, for the town. */
const ownOf = (sign: WaySign): string => (sign.place === 'town' ? 'way:gate:' : `way:sign:${sign.place}:`)

/** Whether `from` sees `to` with nothing that stops sight between but the sign's own colliders (ids starting `own`). */
function clearTo(level: BreachLevel, from: Vec2, to: Vec2, own: string): boolean {
  const d = distance(from, to)
  if (d < 1e-6) return true
  return raycast(levelColliders(level), from, sub(to, from), d, (c) => c.blocksSight && !c.id.startsWith(own)) === null
}

/** Whether a sign is in sight from `from`: some face's words within reading distance with nothing between (whatever way the face looks). */
export function signInSight(level: BreachLevel, way: Pick<WayLevel, 'town'>, sign: WaySign, from: Vec2): boolean {
  return signFaces(way, sign).some((f) => distance(from, f.middle) <= PLACE_SIGNS.readMetres && [f.middle, ...f.ends].every((p) => clearTo(level, from, p, ownOf(sign))))
}

/** Whether a sign is read from `from`: in sight, from in front of a face and no more than offSquareDegrees off square-on to it. */
export function signRead(level: BreachLevel, way: Pick<WayLevel, 'town'>, sign: WaySign, from: Vec2): boolean {
  const most = exact.cos((PLACE_SIGNS.gateName.offSquareDegrees * Math.PI) / 180)
  return signFaces(way, sign).some((f) => {
    const d = distance(from, f.middle)
    if (d > PLACE_SIGNS.readMetres) return false
    const out = forward(f.yaw)
    const square = d < 1e-6 ? 1 : ((from.x - f.middle.x) * out.x + (from.z - f.middle.z) * out.z) / d
    return square >= most && [f.middle, ...f.ends].every((p) => clearTo(level, from, p, ownOf(sign)))
  })
}

/** What a ring's open ground sees of its sign: the points on open ground inside it, and of those how many have it in sight and read it. */
export interface RingSight {
  readonly open: number
  readonly inSight: number
  readonly read: number
}

/**
 * R203 (J): the open ground inside the ring centred on `sign` (PLACE_SIGNS.ringMetres, else `metres`), a point every
 * `step` metres on the site where the level's walk grid has ground a walker stands on and walks to from where control
 * comes back at the checkpoint, and from how many the sign is in sight and read.
 */
export function ringSight(level: BreachLevel, way: Pick<WayLevel, 'town' | 'checkpoint'>, sign: WaySign, step = 2, metres = PLACE_SIGNS.ringMetres ?? PLACE_SIGNS.readMetres): RingSight {
  const nav = levelNav(level)
  const walked = fieldTo(level, way.checkpoint.back?.at ?? way.checkpoint.desk, 1)
  let open = 0
  let inSight = 0
  let read = 0
  const n = Math.floor(metres / step)
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      if ((i * i + j * j) * step * step > metres * metres) continue
      const p = { x: sign.at.x + i * step, z: sign.at.z + j * step }
      const ci = Math.floor((p.x - nav.origin.x) / nav.cellSize)
      const cj = Math.floor((p.z - nav.origin.z) / nav.cellSize)
      if (cellOfWorld(p, level.cellWorldMetres) === null) continue
      if (ci < 0 || cj < 0 || ci >= nav.cols || cj >= nav.rows || nav.blocked[cj * nav.cols + ci] === 1 || !Number.isFinite(walked[cj * nav.cols + ci]!)) continue
      open++
      if (signInSight(level, way, sign, p)) inSight++
      if (signRead(level, way, sign, p)) read++
    }
  return { open, inSight, read }
}

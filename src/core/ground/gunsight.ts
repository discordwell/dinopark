/**
 * Unit `ground`. What one who stands at a place has before him all round, worked out once: down each bearing, how high a thing must stand to be seen
 * over the ground and over what blocks sight before it. A hunter that saw another fall to a gun plans by it where that gun does not reach
 * (animals/gunshy.ts); one line at a time (sight.ts) that question took a thousand lines.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { HEIGHTS } from '../data/ground.ts'
import * as exact from '../geom/exactMath.ts'
import { collidersIn } from '../geom/colliders.ts'
import { raySpan, shapeBounds } from '../geom/shapes.ts'
import type { Spot } from '../geom/vec2.ts'
import { netOf } from './ways.ts'
import { worldOf } from './world.ts'

/** Bearings all round, and looks down each, so far apart. */
const BEARINGS = 180
const STEP = 0.5

export interface Gunsight {
  readonly eye: Spot
  readonly metres: number
  /** Whether the top of something `tall` over the ground at `p` is in view; farther off than it was worked out for, nothing is. */
  readonly sees: (p: Spot, tall: number) => boolean
}

const kept = new WeakMap<BreachLevel['geometry']['colliders'], { readonly key: string; readonly view: Gunsight }[]>()

/** What an eye at `eye` sees out to `metres`. The last few are kept: each of a pair asks. */
export function gunsight(level: BreachLevel, eye: Spot, metres: number): Gunsight {
  const key = `${eye.x}:${eye.y}:${eye.z}:${metres}`, of = level.geometry.colliders
  let had = kept.get(of)
  if (had === undefined) kept.set(of, (had = []))
  const found = had.find((k) => k.key === key)
  if (found !== undefined) return found.view
  const view = worked(level, eye, metres)
  had.push({ key, view })
  if (had.length > 4) had.shift()
  return view
}

function worked(level: BreachLevel, eye: Spot, metres: number): Gunsight {
  const net = netOf(level), looks = Math.ceil(metres / STEP), cell = net.world.set, cells = net.cols * net.rows
  /** Per bearing and look: the steepest rise of a line from the eye that something nearer than that stops. */
  const over = new Float32Array(BEARINGS * looks).fill(-Infinity)
  const way = Array.from({ length: BEARINGS }, (_, b) => ({ x: exact.sin((b * 2 * Math.PI) / BEARINGS), z: exact.cos((b * 2 * Math.PI) / BEARINGS) }))
  const box = { min: { x: eye.x - metres, z: eye.z - metres }, max: { x: eye.x + metres, z: eye.z + metres } }
  for (const c of collidersIn(cell, box, (x) => x.blocksSight && !(x.band !== undefined && x.band.from > eye.y))) {
    // Only the bearings it can lie across.
    const { min, max } = shapeBounds(c.shape), mid = { x: (min.x + max.x) / 2 - eye.x, z: (min.z + max.z) / 2 - eye.z }
    const wide = exact.hypot2(max.x - min.x, max.z - min.z) / 2, far = exact.hypot2(mid.x, mid.z)
    const half = far <= wide ? BEARINGS / 2 : Math.min(BEARINGS / 2, Math.ceil((exact.asin(wide / far) / (2 * Math.PI)) * BEARINGS) + 1), at = Math.round((exact.atan2(mid.x, mid.z) / (2 * Math.PI)) * BEARINGS)
    for (let q = at - half; q <= at + half; q++) {
      const b = (q + 2 * BEARINGS) % BEARINGS
      const span = raySpan(c.shape, eye, { x: way[b]!.x * metres, z: way[b]!.z * metres })
      if (span === null) continue
      const from = Math.max(0.05, span[0] * metres), to = Math.max(from, span[1] * metres), top = c.band === undefined ? Infinity : c.band.to - eye.y
      const rise = top > 0 ? top / from : top / to, k = Math.ceil(Math.max(from, c.soft ?? 0) / STEP)
      if (k < looks && rise > over[b * looks + k]!) over[b * looks + k] = rise
    }
  }
  for (let b = 0; b < BEARINGS; b++) {
    let most = -Infinity
    for (let k = 1; k < looks; k++) {
      const at = b * looks + k, r = k * STEP
      over[at] = most = Math.max(most, over[at]!)
      const i = Math.floor((eye.x + way[b]!.x * r - net.origin.x) / HEIGHTS.net), j = Math.floor((eye.z + way[b]!.z * r - net.origin.z) / HEIGHTS.net), n = j * net.cols + i
      if (i >= 0 && j >= 0 && i < net.cols && j < net.rows && n < cells) most = Math.max(most, (net.y[n]! - eye.y) / r)
    }
  }
  return {
    eye, metres,
    sees: (p, tall) => {
      const dx = p.x - eye.x, dz = p.z - eye.z, r = exact.hypot2(dx, dz)
      if (r < 1) return true
      const k = Math.floor(r / STEP)
      if (k >= looks) return false
      const b = (Math.round((exact.atan2(dx, dz) / (2 * Math.PI)) * BEARINGS) + BEARINGS) % BEARINGS
      return (p.y + tall - eye.y) / r > over[b * looks + k]!
    },
  }
}

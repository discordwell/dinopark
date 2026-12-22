/**
 * The coordinating session's ruling R218 (2026-12-21): what the rules call read is read on the screen. A cold check
 * found lit SENSOR signs the rules read and the screen hid: behind a feeding deck's boom and tower (compact's
 * sensors 3 and 4, sprawling's 4), under a sunshade's canopy, and past the solid top band of a wire ground fence 4 m
 * before the player (exposed's sensor 4, from 292.5 degrees). None has a body as tall as it is drawn: a walker passes
 * under the first two, and the fence stops a walk and not sight. Here each is the boxes it is drawn as, for the sight to
 * a place's words alone (clearToWords); nothing else in the rules sees them.
 *
 * Read from the level's colliders, as the palms' crowns are (wayBodies.ts underACrown): a platform from two of its legs,
 * whose ids carry where they stand in the platform's own frame (geometry.ts, `view:<id>:leg:<x>:<z>`); a sunshade over
 * its table; a ground's fence from its walls.
 */
import type { BreachLevel } from '../../contract/level.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import { OVERHEAD, type OverheadBox } from '../data/mapNight.ts'
import { PLAYER } from '../data/breach.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'

interface Box {
  /** Its middle, its frame's turn (local x along `cos`, `-sin`), half its width and depth, its foot and top. */
  readonly at: Vec2
  readonly cos: number
  readonly sin: number
  readonly halfWide: number
  readonly halfDeep: number
  readonly foot: number
  readonly top: number
}

/** R227: whether the feeding deck standing at `at` carries no boom, being by a place's sign (OVERHEAD.boomClearMetres); for the picture and the sight both. */
export const noBoomAt = (level: BreachLevel, at: Vec2): boolean =>
  (level.way?.signs ?? []).some((s) => exact.hypot2(s.at.x - at.x, s.at.z - at.z) < OVERHEAD.boomClearMetres)

const memo = new WeakMap<BreachLevel, readonly Box[]>()

/** `boxes` of a thing standing at `at`, its local (x, z) laid as three.js turns it. */
const laid = (at: Vec2, cos: number, sin: number, boxes: readonly OverheadBox[]): Box[] =>
  boxes.map(([x, z, wide, deep, foot, top]) => ({ at: { x: at.x + x * cos + z * sin, z: at.z - x * sin + z * cos }, cos, sin, halfWide: wide / 2, halfDeep: deep / 2, foot, top }))

function overheadOf(level: BreachLevel): readonly Box[] {
  const done = memo.get(level)
  if (done) return done
  const out: Box[] = []
  const legs = new Map<string, { readonly local: Vec2; readonly at: Vec2 }[]>()
  for (const c of level.geometry.colliders) {
    if (c.id.startsWith('view:') && c.shape.kind === 'circle') {
      const [, id, , x, z] = c.id.split(':')
      const of = legs.get(id!) ?? []
      of.push({ local: { x: Number(x), z: Number(z) }, at: c.shape.center })
      legs.set(id!, of)
    } else if (c.id.startsWith('body:table:') && c.shape.kind === 'circle') out.push(...laid(c.shape.center, 1, 0, OVERHEAD.sunshade))
    else if (c.id.startsWith('groundFence:') && c.shape.kind === 'wall') {
      const { a, b } = c.shape
      const length = exact.hypot2(b.x - a.x, b.z - a.z)
      if (length > 0) for (const [foot, top] of OVERHEAD.groundFence.rails)
        out.push({ at: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, cos: (b.x - a.x) / length, sin: -(b.z - a.z) / length, halfWide: length / 2, halfDeep: OVERHEAD.groundFence.deep / 2, foot, top })
    }
  }
  for (const [p, q] of legs.values()) {
    if (p === undefined || q === undefined) continue
    // The turn that takes the one leg's own place to the other's.
    const [lx, lz, wx, wz] = [q.local.x - p.local.x, q.local.z - p.local.z, q.at.x - p.at.x, q.at.z - p.at.z]
    const d2 = lx * lx + lz * lz
    const [cos, sin] = [(lx * wx + lz * wz) / d2, (lz * wx - lx * wz) / d2]
    const at = { x: p.at.x - (p.local.x * cos + p.local.z * sin), z: p.at.z - (-p.local.x * sin + p.local.z * cos) }
    const viewing = LEVEL_WORLD.platforms.viewing.legXs.some((x) => x === Math.abs(p.local.x))
    out.push(...laid(at, cos, sin, viewing ? OVERHEAD.viewing : noBoomAt(level, at) ? OVERHEAD.deck.slice(0, 1) : OVERHEAD.deck))
  }
  memo.set(level, out)
  return out
}

/** Whether something drawn overhead covers more than OVERHEAD.lost of the height of letters at `to`, that run from `foot` to `top` metres up, from the eye at `from`. */
export function underOverhead(level: BreachLevel, from: Vec2, to: Vec2, foot: number, top: number): boolean {
  if (!OVERHEAD.on) return false
  const eye = PLAYER.eyeHeight
  const [dx, dz] = [to.x - from.x, to.z - from.z]
  return overheadOf(level).some((b) => {
    // Into the box's own frame.
    const local = (p: Vec2): readonly [number, number] => {
      const [x, z] = [p.x - b.at.x, p.z - b.at.z]
      return [x * b.cos - z * b.sin, x * b.sin + z * b.cos]
    }
    const [ax, az] = local(from)
    const [vx, vz] = [dx * b.cos - dz * b.sin, dx * b.sin + dz * b.cos]
    let [enter, leave] = [0, 1]
    for (const [p, v, half] of [[ax, vx, b.halfWide], [az, vz, b.halfDeep]] as const) {
      if (Math.abs(v) < 1e-9) {
        if (Math.abs(p) > half) return false
        continue
      }
      const [u, w] = [(-half - p) / v, (half - p) / v]
      enter = Math.max(enter, Math.min(u, w))
      leave = Math.min(leave, Math.max(u, w))
      if (enter > leave) return false
    }
    // The part of the letters' height the box covers from here, where the word stands.
    const low = b.foot <= eye || leave <= 0 ? (b.foot <= eye ? -Infinity : Infinity) : eye + (b.foot - eye) / leave
    const high = b.top <= eye ? -Infinity : enter <= 0 ? Infinity : eye + (b.top - eye) / enter
    return Math.min(top, high) - Math.max(foot, low) > OVERHEAD.lost * (top - foot)
  })
}

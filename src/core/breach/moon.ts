/** R424: the one tear in the cloud of a night (data/moon.ts): when it comes, and who stands in its light. */
import type { BreachState } from '../../contract/breach.ts'
import type { Journey } from '../../contract/journey.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { MOON as M } from '../data/moon.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { forward, type Spot, type Vec2 } from '../geom/vec2.ts'
import { groundOf, onCrossing, surfaceAt } from '../land/ground.ts'
import { quiet } from './menHeard.ts'

const smooth = (k: number): number => k * k * (3 - 2 * k)
/** Seconds it has been there, or null: it is not. */
const since = (b: Pick<BreachState, 'tick' | 'moon'>): number | null => {
  if (b.moon === undefined || b.moon.from < 0) return null
  const t = (b.tick - b.moon.from) / TICK_HZ
  return t < 0 || t >= M.seconds ? null : t
}
/** How far the cloud is open, 0 to 1, and where the middle of the light lies now. Null: it is shut. */
export function moonNow(b: Pick<BreachState, 'tick' | 'moon'>): { readonly open: number; readonly at: Vec2; readonly yaw: number } | null {
  const t = since(b)
  if (t === null) return null
  const { at, yaw } = b.moon!, go = t - M.seconds / 2
  return { open: smooth(Math.min(1, t / M.opens, (M.seconds - t) / M.opens)), at: { x: at.x + M.wind.x * go, z: at.z + M.wind.z * go }, yaw }
}

const memo = new WeakMap<LandLevel, { readonly cols: number; readonly rows: number; readonly high: Float32Array }>()
/** How high what stands on the land stands over it, a metre to a place: the crown of a tree, a hedge, a rock. The picture has the shadows by the same (game/horror/dark.ts). */
export function topsOf(land: LandLevel): { readonly cols: number; readonly rows: number; readonly high: Float32Array } {
  let tops = memo.get(land)
  if (tops !== undefined) return tops
  const { min, max } = land.bounds, cols = Math.round(max.x - min.x) + 1, rows = Math.round(max.z - min.z) + 1, high = new Float32Array(cols * rows)
  const stands = (x: number, z: number, r: number, h: number): void => {
    for (let j = Math.max(0, Math.ceil(z - r - min.z)); j <= Math.min(rows - 1, z + r - min.z); j++) for (let i = Math.max(0, Math.ceil(x - r - min.x)); i <= Math.min(cols - 1, x + r - min.x); i++)
      if (exact.square(min.x + i - x) + exact.square(min.z + j - z) <= r * r) high[j * cols + i] = Math.max(high[j * cols + i]!, h)
  }
  for (const s of land.stands) if (s.kind === 'tree') stands(s.at.x, s.at.z, 2.3, 6.5); else stands(s.at.x, s.at.z, Math.max(0.8, s.half ?? s.radius), s.top)
  for (const r of land.runs) if (r.kind === 'hedge' || r.kind === 'crag') {
    const l = exact.hypot2(r.b.x - r.a.x, r.b.z - r.a.z)
    for (let t = 0; t <= l; t += 0.7) stands(r.a.x + ((r.b.x - r.a.x) * t) / l, r.a.z + ((r.b.z - r.a.z) * t) / l, Math.max(0.8, r.half), r.top)
  }
  memo.set(land, (tops = { cols, rows, high }))
  return tops
}
const topAt = (land: LandLevel, x: number, z: number): number => {
  const { cols, rows, high } = topsOf(land), i = Math.round(x - land.bounds.min.x), j = Math.round(z - land.bounds.min.z)
  return i < 0 || j < 0 || i >= cols || j >= rows ? 0 : high[j * cols + i]!
}

/** Whether something stands between a place and the moon. */
function shaded(land: LandLevel, p: Spot, yaw: number): boolean {
  const g = groundOf(land), to = forward(yaw)
  for (let k = 1; k <= M.steps.count; k++) {
    const s = M.steps.near * k + M.steps.far * k * k, [x, z] = [p.x + to.x * M.high.along * s, p.z + to.z * M.high.along * s]
    if (surfaceAt(g, x, z) + topAt(land, x, z) > p.y + M.high.up * s) return true
  }
  return false
}

/** Whether what is at `p` (its breast) stands in the moon's light. */
export function inMoon(level: Pick<BreachLevel, 'land'>, b: Pick<BreachState, 'tick' | 'moon'>, p: Spot): boolean {
  const moon = moonNow(b)
  return moon !== null && moon.open > 0.5 && level.land !== undefined && exact.hypot2(p.x - moon.at.x, p.z - moon.at.z) < M.radius && !shaded(level.land, p, moon.yaw)
}

/** Whether the land before him, as he looks, is a place for it: water, or, late in the night, open ground. */
export function worthAMoon(land: LandLevel, at: Vec2, yaw: number, road: number): boolean {
  const g = groundOf(land), W = M.before, eye = surfaceAt(g, at.x, at.z) + 1.6
  let water = 0, open = 0, all = 0
  for (const a of W.aside) for (let r = W.from as number; r <= W.to; r += W.step) {
    const to = forward(yaw + a), p = { x: at.x + to.x * r, z: at.z + to.z * r }, y = surfaceAt(g, p.x, p.z), top = topAt(land, p.x, p.z)
    all++
    if (y + top < eye) open++
    // A stream's or a mere's own line, as wide as it is.
    if (top === 0 && y < eye - 1 && land.ways.some((w) => w.kind === 'stream' && nearLine(w.at, w.half, p))) water++
  }
  return open >= all * 0.6 && (water >= W.water || (road >= W.road && open >= all * W.open))
}
/** Whether there is something near him to go behind from its light (MOON.cover); on a bridge there is not. */
export function coverBy(land: LandLevel, at: Vec2, yaw: number): boolean {
  const g = groundOf(land), C = M.cover
  if (land.crossings.some((c) => c.kind === 'deck' && onCrossing(c, at.x, at.z) !== null)) return false
  let n = 0
  for (let i = 0; i < C.bearings; i++) for (const r of C.at) {
    const to = forward((i * 2 * Math.PI) / C.bearings), p = { x: at.x + to.x * r, z: at.z + to.z * r }
    // Where a thing itself stands he does not.
    if (topAt(land, p.x, p.z) === 0 && shaded(land, { ...p, y: surfaceAt(g, p.x, p.z) + C.high }, yaw)) n++
  }
  return n >= C.least
}
const nearLine = (line: readonly (readonly [number, number, number])[], half: number, p: Vec2): boolean => line.some((b, i) => {
  if (i === 0) return false
  const a = line[i - 1]!, [ux, uz] = [b[0] - a[0], b[1] - a[1]], l2 = ux * ux + uz * uz || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * ux + (p.z - a[1]) * uz) / l2))
  return exact.square(p.x - a[0] - ux * t) + exact.square(p.z - a[1] - uz * t) <= half * half
})

/** Looked at so many times a second. */
const EVERY = 10
export function stepMoon(level: BreachLevel, b: BreachState, journey: Journey | undefined): BreachState {
  if (!M.on || b.moon !== undefined || journey === undefined || level.road === undefined || level.land === undefined || b.hands === undefined || b.leaving !== undefined || b.tick % EVERY !== 0) return b
  if (b.tick < M.after * TICK_HZ || !quiet(b) || (b.men !== undefined && b.tick - b.men.calm < M.calm * TICK_HZ)) return b
  const { at, yaw } = b.player
  if (!worthAMoon(level.land, at, yaw, journey.seen.length) || !coverBy(level.land, at, yaw)) return b
  const to = forward(yaw)
  return { ...b, moon: { from: b.tick, at: { x: at.x + to.x * M.ahead, z: at.z + to.z * M.ahead }, yaw } }
}

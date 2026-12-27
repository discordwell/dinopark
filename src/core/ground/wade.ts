/** 493: the water a road's open land ends at (journey/landEnds.ts), which one wades into till it holds him (LAND.wade). Pure. */
import type { BreachLevel } from '../../contract/level.ts'
import type { LandWay } from '../../contract/land.ts'
import { LAND } from '../data/land.ts'
import { add, distance, dot, length, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { alongWay } from '../land/ground.ts'

const W = LAND.wade
const deeps = new WeakMap<readonly LandWay[], readonly LandWay[]>()
function deepOf(level: Pick<BreachLevel, 'land'>): readonly LandWay[] {
  const ways = level.land?.ways
  if (ways === undefined) return []
  let all = deeps.get(ways)
  if (all === undefined) deeps.set(ways, (all = ways.filter((w) => w.deep !== undefined)))
  return all
}

/** How deep he stands in it, metres over his feet, and the way it deepens, a unit step; null out of it. */
export function wades(level: Pick<BreachLevel, 'land'>, at: Vec2, feet: number): { readonly deep: number; readonly out: Vec2 } | null {
  for (const w of deepOf(level)) {
    const { d, y } = alongWay(w, at.x, at.z), deep = y + LAND.waterMetres - feet
    if (d > w.half + LAND.waterMetres / LAND.streamSlope || deep <= 0) continue
    // Straight at its middle line: the nearest point of that.
    let to: Vec2 | null = null
    for (let k = 0; k + 1 < w.at.length; k++) {
      const a = { x: w.at[k]![0], z: w.at[k]![1] }, ab = sub({ x: w.at[k + 1]![0], z: w.at[k + 1]![1] }, a), t = Math.max(0, Math.min(1, dot(sub(at, a), ab) / Math.max(1e-9, dot(ab, ab)))), p = add(a, scale(ab, t))
      if (to === null || distance(p, at) < distance(to, at)) to = p
    }
    const off = sub(to!, at), l = length(off)
    return { deep, out: l < 1e-6 ? { x: 0, z: 0 } : scale(off, 1 / l) }
  }
  return null
}

/** A step of his in it: what of it goes deeper is less the deeper he is, and nothing where it holds him; and from where it lifts him it bears him back. */
export function wadedStep(wet: { readonly deep: number; readonly out: Vec2 }, step: Vec2, dt: number): Vec2 {
  const outward = dot(step, wet.out), keeps = Math.max(0, Math.min(1, (W.holds - wet.deep) / (W.holds - W.knees)))
  return add(outward <= 0 ? step : sub(step, scale(wet.out, outward * (1 - keeps))), scale(wet.out, wet.deep > W.lifts ? -W.back * dt : 0))
}

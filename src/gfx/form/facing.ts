/**
 * What of a cut can be seen from one side alone. The builder looks at his park from one angle that never turns, and a shadow falls from one sun: of a closed body the faces that look away from there are
 * behind the others, always, and to leave them out changes no dot.
 */
import type { Coarse, Lists } from './coarser.ts'
import type { V } from './fewer.ts'

/** The way from the cut to whoever looks, in the cut's own metres; \`turns\`: its copies stand turned any way about the vertical, and only what none of them shows is left out. */
export interface Eye { readonly to: V; readonly turns: boolean }

/** So far from edge-on (as the cosine) a face has to look away: copies are drawn out a little one way or lean a little. */
const SURELY = 0.08

export function facing({ position: p, normal, paint, uv, solid }: Coarse, { to: [x, y, z], turns }: Eye): Lists {
  const n = p.length / 9, kept: number[] = [], flat = Math.hypot(x, z)
  for (let t = 0; t < n; t++) {
    const is = solid[t]!
    if (is) {
      const ax = p[9 * t + 3]! - p[9 * t]!, ay = p[9 * t + 4]! - p[9 * t + 1]!, az = p[9 * t + 5]! - p[9 * t + 2]!, bx = p[9 * t + 6]! - p[9 * t]!, by = p[9 * t + 7]! - p[9 * t + 1]!, bz = p[9 * t + 8]! - p[9 * t + 2]!
      const nx = (ay * bz - az * by) * is, ny = (az * bx - ax * bz) * is, nz = (ax * by - ay * bx) * is, l = Math.hypot(nx, ny, nz) || 1
      if ((turns ? ny * y + Math.hypot(nx, nz) * flat : nx * x + ny * y + nz * z) / l < (turns ? -SURELY : -1e-4)) continue
    }
    kept.push(t)
  }
  const take = (list: Float32Array, wide: number): Float32Array => { const out = new Float32Array(kept.length * wide); kept.forEach((t, i) => out.set(list.subarray(t * wide, (t + 1) * wide), i * wide)); return out }
  return { position: take(p, 9), normal: take(normal, 9), paint: take(paint, 12), uv: take(uv, 6) }
}

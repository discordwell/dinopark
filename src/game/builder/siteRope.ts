/** The edge of an area for one who walks in it (R444): posts and two ropes round his land, a metre inside its line. From above that line is drawn on the ground; he would come to its end and see nothing that held him. */
import type { Mesh } from 'three'
import { Cut, lookStock } from '../../assets/looks/brochure/index.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { H, W } from '../../core/frontback/park.ts'

const IN = 1, EVERY = 6, HIGH = 1.15
const POST = '#a8743f', CAP = '#f6ead0', ROPE = '#e9d3a0'

/** `up`: metres the ground is raised at a place; `free`: nothing stands there already that would hold him. */
export function siteRope(up: (x: number, z: number) => number, free: (x: number, z: number) => boolean): Mesh {
  const m = new Cut(lookStock('builder')), [w, d] = [W * M, H * M]
  const side = (ax: number, az: number, bx: number, bz: number): void => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / EVERY), at = (k: number): readonly [number, number, number] => { const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n; return [x, up(x, z), z] }
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = at(k)
      if (!free(x, z)) continue
      m.box(POST, x, y + HIGH / 2 - 0.3, z, 0.2, HIGH + 0.6, 0.2)
      m.box(CAP, x, y + HIGH + 0.05, z, 0.26, 0.1, 0.26)
      if (k === n) continue
      const [p, q, r] = at(k + 1)
      if (free(p, r)) for (const h of [0.55, 0.98]) { const mx = (x + p) / 2, mz = (z + r) / 2, my = Math.max((y + q) / 2, up(mx, mz)) + h - 0.09; m.beam(ROPE, [x, y + h, z], [mx, my, mz], 0.06); m.beam(ROPE, [mx, my, mz], [p, q + h, r], 0.06) }
    }
  }
  side(IN, IN, w - IN, IN); side(w - IN, IN, w - IN, d - IN); side(w - IN, d - IN, IN, d - IN); side(IN, d - IN, IN, IN)
  const mesh = m.finish(false)
  mesh.name = 'the rope'
  return mesh
}

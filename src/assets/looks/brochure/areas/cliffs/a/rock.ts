import { type Cut, type V, random, tau, lime, gold, green } from '../../../ink.ts'
import type { CliffHand } from '../seam.ts'

export function tuft(m: Cut, x: number, y: number, z: number, size: number, seed: number) {
  const rng = random(seed)
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4 + seed, w = Math.cos(a) * size, d = Math.sin(a) * size, h = .3 + .88 * rng()
    const mid: V = [x + w * .43, y + h * size * .61, z + d * .43]
    const tip: V = [x + w, y + h * size * .76, z + d]
    const blade = i % 3 === 0 ? lime : i % 2 ? '#58b64e' : green
    for (const s of [-1, 1]) {
      const side: V = [mid[0] - s * d * .21, mid[1] - size * .11, mid[2] + s * w * .21]
      m.tri(blade, [x, y, z], side, mid)
      m.tri(s > 0 ? '#badc46' : blade, mid, side, tip)
    }
  }
}

export function chip(m: Cut, x: number, y: number, z: number, r: number, col: string) {
  m.lathe(col, [[y, r, r * .86, x, z], [y + r * .95, .53 * r, .62 * r, x + r * .18, z]], 5)
}

// The upper courses bleach almost white on the broken edges. The flutes
// below carry on down the walls of the gorge.
export function stack(m: Cut, seed: number, x: number, z: number, rx: number, rz: number,
  base: number, top: number, cap: string, count = 7, deep = false) {
  const rng = random(seed * 367)
  const a = rng() * 2, dx = (rng() - .5) * .24, dz = (rng() - .5) * .24
  const ribs = Array.from({ length: count }, (_, i) => {
    const w = a + (i + rng() * .4) * tau / count
    const u = Math.cos(w), v = Math.sin(w)
    const limit = (v: number) => deep ? v : Math.min(12, Math.max(-12, v))
    const p = (y: number, k: number, lean: number): V =>
      [limit(x + rx * (k * u + dx * lean)), y, limit(z + rz * (k * v + dz * lean))]
    const h = top - base, edge = rng() * .12
    const peak = count === 10 ? .83 : .71
    return [p(base, 1, -1), p(top - h * (.42 + .16 * rng()), .95 - edge, 0),
      p(top - Math.min(2.8, h * (.07 + rng() * .14)), .9 - edge, 1), p(top, peak - edge, .69)]
  })
  const lower = deep ? ['#354263', '#394765', '#485776'] : ['#637197', '#7483a3', '#626e90']
  const wall = deep ? ['#5b6b8d', '#647796', '#566685'] : ['#a7b9c5', '#99a8be', '#abb8ca']
  for (let i = 0; i < count; i++) {
    const a = ribs[i]!, b = ribs[(i + 1) % count]!
    const k = Math.floor(3 * rng())
    m.quad(lower[k]!, a[0]!, b[0]!, b[1]!, a[1]!)
    m.quad(wall[k]!, a[1]!, b[1]!, b[2]!, a[2]!)
    m.quad(deep ? '#8797ac' : '#d4dacc', a[2]!, b[2]!, b[3]!, a[3]!)
    m.tri(cap, a[3]!, b[3]!, [x, top, z])
  }
}

export const crag: CliffHand['crag'] = (m, seed, joins) => {
  const rng = random((seed + 132) * 39312)
  const cap = rng() < .55 ? '#f4f2d8' : '#dee5db'
  stack(m, seed, 0, 0, 11.8, 11.8, 0, 22, cap, 10)
  const sides = [joins.s, joins.e, joins.n, joins.w]
  for (let j = 0; j < 4; j++) {
    const joined = sides[j]
    m.at([0, 0, 0], j * Math.PI / 2, () => {
      if (joined) {
        // A saddle runs over the tile edge, leaving the two summits distinct.
        m.box('#7583a3', 0, 6.1, 9.75, 17.5, 12.2, 4.5)
        m.box('#a6b7c6', 0, 14, 9.75, 16.4, 3.6, 4.5)
        m.box('#d4dfd7', 0, 16.1, 9.75, 14.6, .6, 4.5)
      }
      const x = -4.6 - rng() * 1.85, z = 7.8
      const h = joined ? 19 : 8 + rng() * 13.5
      stack(m, seed * 7 + j, x, z, 5, 4.1, 0, h, j % 2 ? '#dae0d3' : '#ebeace')
      if (!joined && (seed + j) % 3 !== 0) tuft(m, x - .85, h, z + 1.2, Math.min(3, 22 - h), j + seed)
      if (!joined) {
        stack(m, seed + j, 3.7, 8.2, 4.3, 3.7, 0, 3 + 9 * rng(), '#c4d0bf', 5)
        for (let k = 0; k < 2; k++) chip(m, 6 + k * 2, 0, 9 + rng(), 2 - .44 * k, k ? '#94a5ad' : '#bfcaba')
        tuft(m, 7.25, .06, 9.72, 2.28, 1 + j)
      }
    })
  }
  m.shadowShape(p => p.post(gold, 0, 10.8, 0, 12, 21.6, 8.1))
}

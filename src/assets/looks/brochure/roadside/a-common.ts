import { type Cut, HOLDS, PI, tile, type V } from '../ink.ts'
import type { RoadPiece } from './seam.ts'

export type Rand = () => number
export type SetOfCuts = Record<RoadPiece, (m: Cut, r: Rand) => void>
export const sides = [-1, 1] as const
export const tar = '#182427', iron = '#425357', tin = '#a4b4ad', chalk = '#f4e7bf'
export const sky = '#182123', edge = '#303a39', black = '#101719'
export const held = tile.enamel + HOLDS

/** Flat webbing seen broadside, with the two ends cut square. */
export function tape(m: Cut, col: string, a: V, b: V, width: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = width / (2 * Math.hypot(dx, dy))
  const side = ([x, y, z]: V, s: number): V => [x + s * k * dy, y - s * k * dx, z]
  m.quad(col, side(a, -1), side(a, 1), side(b, 1), side(b, -1))
}

/** An iron tyre against the side of a cart. The bottom flat sits on the road. */
export function wheel(m: Cut, x: number, z: number, radius: number, hub: string) {
  const rim = (i: number, depth: number): V => {
    const a = (i + .5) * PI / 4
    return [x + Math.sin(a) * radius, Math.max(0, radius * (1 + Math.cos(a) / Math.cos(PI / 8))), z + Math.sign(z) * depth]
  }
  for (let i = 0; i < 8; i++) {
    const a = rim(i, 0), b = rim(i + 1, 0)
    m.quad(tar, b, a, rim(i, -.115), rim(i + 1, -.115))
    if (i > 0 && i < 7) m.tri(tar, z > 0 ? b : a, z > 0 ? a : b, rim(0, 0))
  }
  m.panel(hub, x, .368, z + Math.sign(z) * .009, radius * .74, .127)
}

/** A short arm bolted into the existing lamp post. The ornament pivots at its lug. */
export function hang(m: Cut, r: Rand, col: string, draw: () => void) {
  const x = .47
  m.box(iron, x / 2, 4.06, 0, x + .16, .09, .12)
  m.box(col, 0, 4.06, 0, .21, .24, .21)
  m.box(tar, x, 3.94, 0, .067, .27, .075)
  m.at([x, 3.84, 0], (r() - .5) * .45, draw, 1, (r() - .5) * .065)
}

/** A spar that crosses the line of the fog. */
export function spar(m: Cut, col: string, a: V, b: V, w: number) {
  const k = (3 - a[1]) / (b[1] - a[1])
  const mid: V = [a[0] + k * (b[0] - a[0]), 3, a[2] + k * (b[2] - a[2])]
  m.surface = held
  m.beam(col, a, mid, w)
  m.surface = tile.wicket
  m.beam(sky, mid, b, w)
}

// Broken horizontal sections. Keep the flutes running up the sides, but vary
// the lip independently so the skyline changes even when the foot is broad.
type Bed = [y: number, rx: number, rz: number, x?: number, z?: number]
export function crag(m: Cut, r: Rand, beds: Bed[], n: number, inks: string[], crown: string) {
  const turn = r() * 2 * PI
  const ribs = Array.from({ length: n }, (_, i) => turn + (i + r() * .42) * 2 * PI / n)
  let last: V[] = []
  for (const [j, [y, rx, rz, x = 0, z = 0]] of beds.entries()) {
    const rim = ribs.map((a): V => {
      const f = 1 - r() * .16
      return [x + Math.sin(a) * rx * f, y === 0 ? 0 : y - .09 * r(), z + Math.cos(a) * rz * f]
    })
    if (j) for (let i = 0; i < n; i++) {
      const k = (i + 1) % n, ink = inks[Math.floor(r() * inks.length)]!
      m.tri(ink, last[i]!, last[k]!, rim[k]!)
      m.tri(r() < .33 ? inks[0]! : ink, last[i]!, rim[k]!, rim[i]!)
    }
    last = rim
  }
  const [y, , , x = 0, z = 0] = beds[beds.length - 1]!
  for (let i = 0; i < n; i++) m.tri(crown, last[i]!, last[(i + 1) % n]!, [x, y, z])
}

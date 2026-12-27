import { Cut, tile, type Press, type V } from '../ink.ts'
import type { Light } from '../press.ts'
import type { WayHand, Posed } from './seam.ts'

export { clamp, flat, lamp, part, sides } from '../halls/a-common.ts'

export interface Passage {
  bay(m: Cut, kind: number): void
  corner(m: Cut, plus: boolean): void
  foot(m: Cut): void
  lamps(at: 'bay' | 'corner' | 'foot', kind: number, seconds: number, flash: number): readonly Light[]
  mouth(press: Press): ReturnType<WayHand['mouth']>
  mouthLamp: Light
  curtain(press: Press): Posed
}

// Glass and the slivers of light seen through cracks.
export function shine(m: Cut, draw: () => void) {
  const prev = m.surface
  m.surface = tile.lens
  draw()
  m.surface = prev
}

// A strip seen from either side, with a little twist to keep an edge at a grazing look.
export function strand(m: Cut, col: string, a: V, b: V, w: number, end = w, span?: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1
  const edge = (v: V, r: number): V => [
    span && Math.abs(v[0]) >= span ? v[0] : v[0] + dy * r / d,
    v[1] - dx * r / d, v[2] + .38 * r,
  ]
  m.quad(col, edge(a, -w), edge(a, w), edge(b, end), edge(b, -end))
}

// The three walls round a landing, and the cheeks where it narrows into the first bay.
export function landing(m: Cut, wall: (width: number) => void) {
  m.at([0, 0, -2.7], 0, () => wall(4))
  for (const s of [-1, 1]) {
    m.at([s * 2, 0, -.6], -s * Math.PI / 2, () => wall(4.2))
    m.at([s * 1.8, 0, 1.5], Math.PI, () => wall(.4))
  }
}

export function ceiling(m: Cut, draw: (w: number, d: number) => void) {
  for (const s of [-1, 1]) m.at([s * 1.325, 0, -.6], 0, () => draw(1.35, 4.2))
  m.at([0, 0, -1.675], 0, () => draw(1.3, 2.05))
  m.at([0, 0, 1.075], 0, () => draw(1.3, .85))
}

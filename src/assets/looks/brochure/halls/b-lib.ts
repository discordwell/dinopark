import { Cut, tile, type V } from '../ink.ts'
import { K } from '../keeper.ts'

/** The session's own hand's small tools for the halls. */
export const slab = (m: Cut, col: string, x: number, z: number, w: number, d: number, y: number): void => m.quad(col, [x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2])
export const glow = (m: Cut, draw: () => void): void => { const was = m.surface; m.surface = tile.interlock; draw(); m.surface = was }
export const wet = (m: Cut, draw: () => void): void => { const was = m.surface; m.surface = tile.pond; draw(); m.surface = was }
/** A number between a and b that is the same every time for the same i. */
export const some = (i: number, a = 0, b = 1): number => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return a + (s - Math.floor(s)) * (b - a) }
export function egg(m: Cut, x: number, y: number, z: number, r: number, lean: number, turn: number, col = '#dccfa4', spot = '#a08c5c'): void {
  m.at([x, y, z], turn, () => m.lathe((i, j) => ((i * 7 + j * 3) % 11 === 0 ? spot : j > 2 ? '#e9dfba' : col), [[-r * 1.1, r * 0.25, r * 0.25], [-r * 0.75, r * 0.78, r * 0.78], [0, r, r], [r * 0.8, r * 0.68, r * 0.68], [r * 1.2, r * 0.2, r * 0.2]], 8), 1, lean)
}
/** An enamel shade on a cord from `top`, its mouth at `y`. */
export function shade(m: Cut, x: number, z: number, top: number, y: number, r: number, col: string, lit: string | null): void {
  m.box(K.soot, x, (top + y + r * 0.9) / 2, z, 0.03, top - y - r * 0.9, 0.03)
  m.lathe((_, j) => (j === 0 ? K.iron : col), [[y + r * 0.95, r * 0.18, r * 0.18, x, z], [y + r * 0.7, r * 0.3, r * 0.3, x, z], [y, r, r, x, z]], 9, false)
  const face = (c: string, k: number, dy: number): void => m.disc(c, x, y + dy, z, r * k, r * k, 9)
  if (lit === null) face(K.soot, 0.94, 0.02)
  else glow(m, () => { face(lit, 0.94, 0.02); face('#fff3cf', 0.45, 0.01) })
}
/** A rope or cord that hangs in a bow between two points. */
export function bow(m: Cut, a: V, b: V, sag: number, col: string, w: number, n = 5): void {
  const at = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  for (let i = 0; i < n; i++) m.beam(col, at(i / n), at((i + 1) / n), w)
}
/** The iron stand of a lever at a place, its handle to be drawn apart: a foot, two cheeks, a quadrant with its notches. */
export function stand(m: Cut, x: number, z: number, col: string): void {
  m.box(K.iron, x, 0.05, z, 0.6, 0.1, 0.6)
  for (const s of [-1, 1]) m.box(col, x + s * 0.13, 0.5, z, 0.06, 0.9, 0.4)
  for (let i = 0; i < 7; i++) { const a = 0.25 + i * 0.22; m.box(K.steel, x + 0.17, 0.55 + 0.5 * Math.cos(a - 0.2), z - 0.5 * Math.sin(a - 0.2), 0.03, 0.05, 0.05) }
}

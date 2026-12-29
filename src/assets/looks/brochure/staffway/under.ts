/**
 * What lies deeper than the lawn, shown through an opening in it. The lawn is one closed plane and nothing under it is drawn; but the day looks from one side only,
 * at one angle, through a lens in which nothing gets smaller. So whatever lies below is pressed up to the grass along the eye's own line: on the screen every point
 * of it stays where it is, and what is nearer still hides what is farther. From any other side it is a picture lying on the ground.
 */
import { Matrix4 } from 'three'
import { Cut, tile, type V } from '../ink.ts'
import type { Quarter } from './seam.ts'

/** Metres to +x, and as many to +z, that the eye's line runs on for a metre of height: it looks from the south-east, thirty degrees down (PLAN_LOOK.iso). */
export const SLANT = Math.sqrt(1.5)
/** The same in a piece's own metres, that lies turned by so many quarters. */
export function toEye(turn: Quarter): readonly [x: number, z: number] {
  const [x, z] = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const)[turn]
  return [x * SLANT, z * SLANT]
}
/** Pressed, the deepest there is lies at the first of these heights over the grass, and what is level with it at the second. */
const PRESSED = [0.03, 0.4] as const, DEEPEST = 14
const pressed = (y: number): number => PRESSED[0] + (PRESSED[1] - PRESSED[0]) * (1 + y / DEEPEST)
/** The same for a whole thing that stands below, a keeper or his cart: in a group that has this matrix it lies among what is pressed as it stands, before the far wall and behind an arch. */
export const PRESS = ((): Matrix4 => { const by = (PRESSED[1] - PRESSED[0]) / DEEPEST, on = pressed(0) * SLANT, x = (by - 1) * SLANT; return new Matrix4().set(1, x, 0, on, 0, by, 0, pressed(0), 0, x, 1, on, 0, 0, 0, 1) })()
/** The day's three values of a flat ink, by how a facet lies to the sun (press.ts): pressed flat, every facet would have the first. */
const SUN: V = [-0.479, 0.538, 0.694], VALUES = { level: [1, 1, 1], lit: [0.99, 0.98, 0.95], dark: [0.77, 0.84, 0.89] } as const
/** These have no such value by day. */
const EVEN: ReadonlySet<number> = new Set([tile.evening, tile.lit, tile.print])

type P = readonly [number, number, number]
/** What of a flat, bulging shape lies where `side` is not under 0. */
function kept(shape: readonly P[], side: (p: P) => number): P[] {
  const out: P[] = []
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length]!, a = side(p), b = side(q)
    if (a >= 0) out.push(p)
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]) }
  })
  return out
}

/**
 * Draws with its real depth what `draw` cuts: y 0 is the grass, below it is under the ground and seen only through `hole`, above it stands free. `hole`: the opening's
 * corners in the lawn, in order, bulging nowhere inwards; one that does is made of several calls. Call it on the piece itself and not inside an `m.at`; within `draw`
 * all goes as ever. What lies deep needs no lid and no dark plane: what is not drawn there shows grass, so close the walls and the floor.
 */
export function under(m: Cut, turn: Quarter, hole: readonly (readonly [x: number, z: number])[], draw: (m: Cut) => void): void {
  const own = new Cut(m.press), [ex, ez] = toEye(turn), eye: P = [ex, 1, ez], before = m.surface
  // The sun, as it stands to a piece that lies turned.
  const [sx, sz] = [[SUN[0], SUN[2]], [-SUN[2], SUN[0]], [-SUN[0], -SUN[2]], [SUN[2], -SUN[0]]][turn] as [number, number]
  const round = hole.reduce((n, [x, z], i) => { const [u, v] = hole[(i + 1) % hole.length]!; return n + x * v - u * z }, 0) > 0 ? 1 : -1
  draw(own)
  own.facets((corners, ink, surface) => {
    const [a, b, c] = corners, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
    const n: P = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], faces = n[0] * eye[0] + n[1] * eye[1] + n[2] * eye[2], long = Math.hypot(...n) * (faces < 0 ? -1 : 1)
    if (Math.abs(long) < 1e-9) return
    m.surface = surface
    const lay = (shape: readonly P[], colour: number): void => { for (let i = 2; i < shape.length; i++) m.tri(`#${colour.toString(16).padStart(6, '0')}`, [...shape[0]!], [...shape[i - 1]!], [...shape[i]!]) }
    lay(kept(corners, (p) => p[1]), ink)
    const to = (n[0] * sx + n[1] * SUN[1] + n[2] * sz) / long, value = EVEN.has(surface) ? VALUES.level : n[1] / long > 0.77 ? VALUES.level : to > 0.24 ? VALUES.lit : VALUES.dark
    const shaded = [16, 8, 0].reduce((all, bits, i) => all | (Math.round(((ink >> bits) & 255) * value[i]!) << bits), 0)
    // On the lawn's own plane first, where the hole is cut; then each point to its height, along the same line.
    let shape: P[] = kept(corners, (p) => -p[1]).map(([x, y, z]) => [x - y * ex, y, z - y * ez])
    hole.forEach(([x, z], i) => { const [x1, z1] = hole[(i + 1) % hole.length]!; if (shape.length > 2) shape = kept(shape, (p) => round * ((x1 - x) * (p[2] - z) - (z1 - z) * (p[0] - x))) })
    if (shape.length < 3) return
    const high = shape.map(([x, y, z]): P => { const h = pressed(Math.max(-DEEPEST, y)); return [x + h * ex, h, z + h * ez] })
    const [p, q, r] = [high[0]!, high[1]!, high[2]!], up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2])
    lay(up < 0 ? high.reverse() : high, shaded)
  })
  m.surface = before
}

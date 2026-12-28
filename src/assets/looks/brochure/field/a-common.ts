import { arc, type Cut, HOLDS, tile, type V } from '../ink.ts'

export const sides = [-1, 1] as const
export const tar = '#352d28', dark = '#10191d', iron = '#465659', zinc = '#abc2bd', chalk = '#f6e8c7',
  oak = '#ac7951', ash = '#ceac7c', brass = '#e5a649', salt = '#d0d5c4', held = tile.enamel + HOLDS

/** Join two open hems, or two closed rings. */
export function join(m: Cut, ink: string | ((i: number) => string), a: V[], b: V[], loop = false) {
  for (let i = 0; i < a.length - (loop ? 0 : 1); i++) {
    const j = (i + 1) % a.length
    m.quad(typeof ink === 'string' ? ink : ink(i), a[i]!, a[j]!, b[j]!, b[i]!)
  }
}

export function tape(m: Cut, ink: string, [x, y, z]: V, [u, v, w]: V, width: number) {
  const r = width / (2 * Math.hypot(v - y, u - x)), a = r * (v - y), b = r * (x - u)
  m.quad(ink, [x - a, y - b, z], [x + a, y + b, z], [u + a, v + b, w], [u - a, v - b, w])
}

export function oval(m: Cut, ink: string, x: number, y: number, z: number, w: number, h = w, n = 6) {
  const point = (i: number): V => {
    const [s, c] = arc(i, n)
    return [x + w * s, y + h * c, z]
  }
  for (let i = 1; i < n - 1; i++) m.tri(ink, point(0), point(i + 1), point(i))
}

/** A board with both ends let into other wood. */
export function rail(m: Cut, ink: string, a: V, b: V, height: number, depth: number) {
  const end = ([x, y, z]: V): V[] => [
    [x, y - height / 2, z - depth / 2], [x, y + height / 2, z - depth / 2],
    [x, y + height / 2, z + depth / 2], [x, y - height / 2, z + depth / 2],
  ]
  join(m, ink, end(a), end(b), true)
}

/** The sides of a box between its base and lid, or a strap round a post. */
export function wrap(m: Cut, ink: string, x: number, y: number, z: number, w: number, h: number, d: number) {
  const rim = (v: number): V[] => [
    [x - w / 2, v, z + d / 2], [x + w / 2, v, z + d / 2], [x + w / 2, v, z - d / 2], [x - w / 2, v, z - d / 2],
  ]
  join(m, ink, rim(y - h / 2), rim(y + h / 2), true)
}

/** A continuous square section round bends in the XY plane. */
export function cord(m: Cut, ink: string, path: V[], width: number) {
  const r = width / 2
  const sections = path.map(([x, y, z], i): V[] => {
    const a = path[i - 1] ?? path[i]!, b = path[i + 1] ?? path[i]!
    const dx = b[0] - a[0], dy = b[1] - a[1], f = r / Math.hypot(dx, dy)
    const u = dy * f, v = -dx * f
    return [[x - u, y - v, z - r], [x + u, y + v, z - r], [x + u, y + v, z + r], [x - u, y - v, z + r]]
  })
  for (let i = 1; i < sections.length; i++) join(m, ink, sections[i - 1]!, sections[i]!, true)
}

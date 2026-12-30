/** How the keepers' tunnels look, and how an entity's variant names a piece of one. */
import { inside } from './inside.ts'
import { ShaderMaterial, type Mesh } from 'three'
import { Cut, tile, type Press } from '../ink.ts'
import { ALL_SKY, FROM, LIT, OPENS, OVER, YARD, type Door, type Mouth, type Quarter, type Run, type Sky } from './seam.ts'

export * from './seam.ts'
export { PRESS } from './under.ts'

export { inside as staffway }

/** The piece's own number, its state, whether it is seen from afar, and what of it lies open: a piece is one variant of its asset. */
const code = (lit: Run['lit'], own: number): number => LIT.indexOf(lit) * 100 + own
const read = (variant: number): { readonly lit: Run['lit']; readonly own: number } => ({ lit: LIT[Math.floor(variant / 100) % 10] ?? 'still', own: variant % 100 })
/** Added to a square's variant: the same as it is seen with the whole zoo. */
export const FAR = 1000

const FIVE = [1, 5, 25, 125] as const
const skyCode = (sky: Sky): number => sky.reduce((n, o, i) => n + Math.max(0, OPENS.findIndex((q) => q?.[0] === o?.[0] && q?.[1] === o?.[1])) * FIVE[i]!, 0)
const SKIES = 5 ** 4
const skyOf = (code_: number): Sky => FIVE.map((f) => OPENS[Math.floor(code_ / f) % 5] ?? null) as unknown as Sky

export const runVariant = (r: Run): number => (r.far ? FAR : 0) + code(r.lit, OVER.indexOf(r.over) * 16 + r.joins) + 10_000 * (skyCode(r.lit === 'still' ? r.sky : ALL_SKY) + SKIES * (r.turn + 4 * (r.fence + 16 * (r.pick + 4 * r.ends))))
export const doorVariant = (d: Door): number => code(d.lit, FROM.indexOf(d.from)) + 10_000 * d.turn
export const mouthVariant = (d: Mouth): number => code(d.lit, YARD.indexOf(d.yard)) + 10_000 * d.turn

const overs = new WeakMap<ShaderMaterial, ShaderMaterial>()
/** A lit piece is seen through whatever stands on the tunnel: drawn after the park, and hidden by nothing of it. */
export function seenThrough(mesh: Mesh, press: Press): Mesh {
  let over = overs.get(press.stock)
  if (!over) {
    overs.set(press.stock, (over = press.stock.clone()))
    // The same light, clock and ground as everything else.
    over.uniforms = press.stock.uniforms
    Object.assign(over, { depthTest: false, depthWrite: false, transparent: true })
  }
  mesh.material = over
  mesh.renderOrder = 50
  return mesh
}

/** Where a piece shines of an evening: the middle of each patch of it that is cut in `tile.evening`, and how broad that is. */
export type Shine = readonly [x: number, y: number, z: number, r: number]
/** Patches nearer to one another than this, metres, are one light: the frame of one grating. */
const APART = 3.7
export function shinesOf(draw: (m: Cut) => void): readonly Shine[] {
  const m = new Cut({ night: false, stock: undefined } as unknown as Press), all: { x: number; y: number; z: number; n: number; r: number }[] = []
  draw(m)
  m.facets(([a, b, c], _, surface) => {
    if (Math.round(surface) !== tile.evening) return
    const [x, y, z] = [0, 1, 2].map((k) => (a[k]! + b[k]! + c[k]!) / 3) as [number, number, number], r = Math.max(Math.hypot(a[0] - x, a[2] - z), Math.hypot(b[0] - x, b[2] - z), Math.hypot(c[0] - x, c[2] - z))
    const near = all.find((q) => Math.hypot(q.x - x, q.y - y, q.z - z) < APART)
    if (!near) { all.push({ x, y, z, n: 1, r }); return }
    near.r = Math.max(near.r, r + Math.hypot(near.x - x, near.z - z)); near.x += (x - near.x) / ++near.n; near.y += (y - near.y) / near.n; near.z += (z - near.z) / near.n
  })
  return all.map(({ x, y, z, r }) => [x, y, z, r] as const)
}

const quarter = (variant: number): Quarter => (Math.floor(Math.max(0, variant) / 10_000) % 4) as Quarter
export function runOf(variant: number): Run {
  const v = Math.max(0, variant), { lit, own } = read(v), laid = Math.floor(v / 10_000 / SKIES)
  return { joins: (own % 16) as Run['joins'], over: OVER[Math.floor(own / 16)] ?? 'grass', sky: skyOf(Math.floor(v / 10_000)), lit, turn: (laid % 4) as Quarter, fence: Math.floor(laid / 4) % 16, pick: (Math.floor(laid / 64) % 4) as Quarter, ends: Math.floor(laid / 256) % 16, far: Math.floor(v / FAR) % 10 === 1 }
}
export const doorOf = (variant: number): Door => { const { lit, own } = read(Math.max(0, variant)); return { from: FROM[own] ?? 'behind', lit, turn: quarter(variant) } }
export const mouthOf = (variant: number): Mouth => { const { lit, own } = read(Math.max(0, variant)); return { yard: YARD[own] ?? 'front', lit, turn: quarter(variant) } }

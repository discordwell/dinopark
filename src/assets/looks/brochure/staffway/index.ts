/** The looks there are of the keepers' tunnels, and how an entity's variant names a piece of one. */
import { b } from './b.ts'
import { inside } from './inside.ts'
import { mole } from './mole.ts'
import { own } from './own.ts'
import { ShaderMaterial, type Mesh } from 'three'
import { Cut, tile, type Press } from '../ink.ts'
import { ALL_SKY, FROM, LIT, OPENS, OVER, YARD, type Door, type Mouth, type Quarter, type Run, type Sky, type Staffway } from './seam.ts'

export * from './seam.ts'
export { lifted } from './under.ts'

const LOOKS = { b, mole, inside, own } as const satisfies Record<string, Staffway>
export type StaffwayLook = keyof typeof LOOKS
export const STAFFWAY_LOOKS = Object.keys(LOOKS) as readonly StaffwayLook[]

/** The piece's own number, then its state, its look, and what of it lies open: a piece of a look is one variant of its asset. */
const code = (look: StaffwayLook, lit: Run['lit'], own: number): number => STAFFWAY_LOOKS.indexOf(look) * 1000 + LIT.indexOf(lit) * 100 + own
const read = (variant: number): { readonly look: Staffway; readonly lit: Run['lit']; readonly own: number } => ({ look: LOOKS[STAFFWAY_LOOKS[Math.floor(variant / 1000) % 10] ?? 'b'], lit: LIT[Math.floor(variant / 100) % 10] ?? 'still', own: variant % 100 })

const FIVE = [1, 5, 25, 125] as const
const skyCode = (sky: Sky): number => sky.reduce((n, o, i) => n + Math.max(0, OPENS.findIndex((q) => q?.[0] === o?.[0] && q?.[1] === o?.[1])) * FIVE[i]!, 0)
const SKIES = 5 ** 4
const skyOf = (code_: number): Sky => FIVE.map((f) => OPENS[Math.floor(code_ / f) % 5] ?? null) as unknown as Sky

export const runVariant = (look: StaffwayLook, r: Run): number => code(look, r.lit, OVER.indexOf(r.over) * 16 + r.joins) + 10_000 * (skyCode(r.lit === 'still' ? r.sky : ALL_SKY) + SKIES * (r.turn + 4 * (r.fence + 16 * r.pick)))
export const doorVariant = (look: StaffwayLook, d: Door): number => code(look, d.lit, FROM.indexOf(d.from)) + 10_000 * d.turn
export const mouthVariant = (look: StaffwayLook, d: Mouth): number => code(look, d.lit, YARD.indexOf(d.yard)) + 10_000 * d.turn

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
export const cartVariant = (look: StaffwayLook): number => code(look, 'still', 0)
/** What of a look is seen inside of it; null: nothing is. */
export const insideOf = (look: StaffwayLook): Staffway['inside'] | null => (LOOKS[look] as Staffway).inside ?? null
export const bareBy = (look: StaffwayLook): number => (LOOKS[look] as Staffway).bare ?? 2.7
export const cartOf = (variant: number): Staffway => read(Math.max(0, variant)).look
export const runOf = (variant: number): { readonly look: Staffway; readonly run: Run } => { const v = Math.max(0, variant), { look, lit, own } = read(v), laid = Math.floor(v / 10_000 / SKIES); return { look, run: { joins: (own % 16) as Run['joins'], over: OVER[Math.floor(own / 16)] ?? 'grass', sky: skyOf(Math.floor(v / 10_000)), lit, turn: (laid % 4) as Quarter, fence: Math.floor(laid / 4) % 16, pick: (Math.floor(laid / 64) % 4) as Quarter } } }
export const doorOf = (variant: number): { readonly look: Staffway; readonly door: Door } => { const { look, lit, own } = read(variant); return { look, door: { from: FROM[own] ?? 'behind', lit, turn: quarter(variant) } } }
export const mouthOf = (variant: number): { readonly look: Staffway; readonly mouth: Mouth } => { const { look, lit, own } = read(variant); return { look, mouth: { yard: YARD[own] ?? 'front', lit, turn: quarter(variant) } } }

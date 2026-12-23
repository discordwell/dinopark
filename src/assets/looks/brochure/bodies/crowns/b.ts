/**
 * The five crowns, drawn once each and set on every kind by where its skull, neck and back are (the tables below, in the
 * space of the piece each is cut into). A crown has a dark, a middle and a light ink, so a coat takes it with the hide.
 */
import * as T from 'three'
import type { SpeciesId } from '../../../../../contract/park.ts'
import type { Look as Traits } from '../../../../../core/data/genes.ts'
import { arc, cream, gold, paper, red, tile, type Cut, type V } from '../../ink.ts'
import type { Copies, CrownHand } from './seam.ts'

const sides = [-1, 1] as const
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]

/** A skull: half its width at the brow, the height of its top there, where brow and nape are along it, and its own inks. */
interface Skull {
  readonly w: number
  readonly top: number
  readonly brow: number
  readonly nape: number
  /** The top at the nape. */
  readonly back: number
  readonly dark: string
  readonly main: string
  readonly light: string
  /** How much larger than its skull asks for: a small head on a great body still carries a crown one can see. */
  readonly great?: number
  /** Horns lie back on what runs and hunts; on what stands its ground they come forward. */
  readonly horns: 'forward' | 'back'
}
const SKULLS: Record<SpeciesId, Skull> = {
  gallimimus: { w: 0.19, top: 0.235, brow: 0.12, nape: -0.13, back: 0.17, dark: '#39233c', main: '#ff5323', light: paper, horns: 'back' },
  stegosaurus: { w: 0.36, top: 0.39, brow: 0.36, nape: -0.16, back: 0.29, dark: '#663569', main: red, light: gold, great: 1.15, horns: 'forward' },
  triceratops: { w: 0.62, top: 0.67, brow: 0.62, nape: -0.05, back: 0.72, dark: '#17575c', main: '#fa5334', light: gold, great: 0.86, horns: 'forward' },
  diplodocus: { w: 0.48, top: 0.5, brow: 0.56, nape: -0.18, back: 0.42, dark: '#29428a', main: '#ff8a1f', light: gold, great: 1.45, horns: 'back' },
  dilophosaurus: { w: 0.19, top: 0.2, brow: 0.12, nape: -0.1, back: 0.16, dark: '#231e37', main: '#14bdc4', light: gold, horns: 'back' },
  velociraptor: { w: 0.19, top: 0.205, brow: 0.12, nape: -0.1, back: 0.16, dark: '#231e37', main: '#ff793a', light: gold, horns: 'back' },
  tyrannosaurus: { w: 0.78, top: 0.85, brow: 0.62, nape: -0.32, back: 0.56, dark: '#3f293d', main: red, light: gold, horns: 'back' },
}

/** A tapering tube along a path, its ink by ring: a horn, a spine. */
function tube(m: Cut, path: readonly V[], radii: readonly number[], inks: readonly string[], n = 6, flat = 1): void {
  const p = path.map((v) => new T.Vector3(...v)), up = new T.Vector3(0, 1, 0)
  const rings = p.map((c, i) => {
    const along = p[Math.min(p.length - 1, i + 1)]!.clone().sub(p[Math.max(0, i - 1)]!).normalize()
    const a = new T.Vector3().crossVectors(up, along)
    if (a.lengthSq() < 1e-4) a.set(1, 0, 0)
    a.normalize()
    const b = new T.Vector3().crossVectors(along, a)
    return Array.from({ length: n }, (_, k): V => {
      const [s, k2] = arc(k, n)
      return c.clone().addScaledVector(a, s * radii[i]! * flat).addScaledVector(b, k2 * radii[i]!).toArray() as V
    })
  })
  for (let j = 1; j < rings.length; j++) for (let k = 0; k < n; k++) {
    const l = (k + 1) % n, [a, b] = [rings[j - 1]!, rings[j]!]
    if (j === rings.length - 1) m.tri(inks[j - 1]!, a[k]!, p[j]!.toArray() as V, a[l]!)
    else m.quad(inks[j - 1]!, a[k]!, b[k]!, b[l]!, a[l]!)
  }
}

/** A blade that starts between the eyes and is swept back past the nape, its trailing edge cut in three. */
function crest(m: Cut, k: Skull, n: Copies): void {
  const g = k.great ?? 1, h = g * k.w * (n === 2 ? 3.1 : 1.55), back = g * k.w * (n === 2 ? 2.7 : 1.3), thick = k.w * 0.24
  const foot = (t: number): V => [0, lerp(k.top, k.back, t) - 0.07 * k.w, lerp(k.brow, k.nape, t)]
  // The leading edge rises and lies over; the trailing one comes down in steps.
  const lead = (t: number): V => { const f = foot(0); return [0, f[1] + h * Math.sin(t * 1.35) * 1.02, f[2] + 0.18 * k.w * Math.sin(3.1 * t) - (back + (k.brow - k.nape)) * t ** 1.7] }
  const N = 5
  const edge = Array.from({ length: N + 1 }, (_, i) => lead(i / N))
  const tip = edge[N]!, nape = foot(1.05)
  const trail = [0.34, 0.66].map((t, i): V => { const p = mix(tip, nape, t); return [0, p[1] - 0.02 * h, p[2] - (i ? 0.02 : 0.1) * back] })
  const notch = [0.24, 0.56].map((t): V => { const p = mix(tip, nape, t); return [0, p[1] + 0.03 * h, p[2] + 0.2 * back] })
  m.surface = tile.hide
  for (const s of sides) {
    const root = (t: number): V => { const f = foot(t); return [s * thick * (1 - 0.4 * t), f[1], f[2]] }
    const heart = (t: number): V => { const e = lead(t), r = foot(t * 0.7 + 0.1), p = mix(r, e, 0.62); return [s * thick * 0.42, p[1], p[2]] }
    const face = (c: string, a: V, b: V, d: V): void => (s > 0 ? m.tri(c, a, b, d) : m.tri(c, a, d, b))
    for (let i = 0; i < N; i++) {
      const [a, b, p, q] = [edge[i]!, edge[i + 1]!, heart(i / N), heart((i + 1) / N)]
      // A pale leading edge, a bright web, a dark foot.
      face(k.light, a, b, p); face(k.light, b, q, p)
      const [r, u] = [root(i / N), root((i + 1) / N)]
      face(i % 2 ? k.dark : k.main, p, q, r); face(i % 2 ? k.dark : k.main, q, u, r)
    }
    const last = heart(1), end = root(1)
    face(k.main, tip, notch[0]!, last); face(k.main, notch[0]!, trail[0]!, last); face(k.dark, trail[0]!, notch[1]!, last)
    face(k.main, notch[1]!, trail[1]!, last); face(k.main, trail[1]!, nape, end); face(k.dark, trail[1]!, end, last)
  }
}

function horns(m: Cut, k: Skull, n: Copies): void {
  const g = k.great ?? 1, l = g * k.w * (n === 2 ? 3 : 1.5), r = k.w * (n === 2 ? 0.42 : 0.3)
  m.surface = tile.tooth
  const bone = ['#a8703f', '#ce995f', cream, cream, paper, paper]
  for (const s of sides) {
    const at: V = [s * k.w * 0.56, k.top - 0.2 * k.w, lerp(k.brow, k.nape, k.horns === 'back' ? 0.4 : 0.25)]
    // One long bow: out of the brow, over, and up again at the tip.
    const path: V[] = k.horns === 'forward'
      ? [[0, 0, 0], [0.12, 0.15, 0.05], [0.29, 0.28, 0.17], [0.44, 0.38, 0.36], [0.52, 0.52, 0.58], [0.5, 0.76, 0.76]]
      : [[0, 0, 0], [0.08, 0.2, -0.03], [0.19, 0.39, -0.16], [0.28, 0.49, -0.37], [0.31, 0.54, -0.62], [0.26, 0.66, -0.9]]
    tube(m, path.map(([x, y, z]): V => [at[0] + s * x * l * 0.84, at[1] + y * l, at[2] + z * l]), [r * 1.05, r * 0.95, r * 0.78, r * 0.58, r * 0.34, 0], bone, 7)
  }
  m.surface = tile.hide
}

/** A shield of bone that stands up from the back of the skull, its rim cut in points. */
function frill(m: Cut, k: Skull, n: Copies): void {
  const R = (k.great ?? 1) * k.w * (n === 2 ? 2.75 : 1.65), count = n === 2 ? 13 : 9, span = 1.97
  const c: V = [0, lerp(k.top, k.back, 1) - 0.62 * k.w, k.nape]
  const at = (i: number, r: number, off = 0): V => {
    const t = -span + (2 * span * i) / (count - 1), [s, u] = [Math.sin(t), Math.cos(t)]
    return [c[0] + s * R * r, c[1] + u * R * r * 1.12, c[2] - R * r * (0.52 * Math.max(0, u) + 0.16) - 0.2 * Math.abs(s) * R * r + off]
  }
  m.surface = tile.hide
  for (let i = 0; i < count - 1; i++) {
    const inner = (j: number) => at(j, 0.36, 0.03 * R), mid = (j: number) => at(j, 0.8), rim = (j: number) => at(j, j % 2 ? 1.02 : 0.93, -0.03 * R)
    const spot = i % 4 === 1 || i % 4 === 2
    m.tri(k.dark, [c[0], c[1] + 0.1 * R, c[2] + 0.1 * R], inner(i), inner(i + 1))
    m.quad(spot ? k.light : k.main, inner(i), mid(i), mid(i + 1), inner(i + 1))
    m.quad(k.dark, mid(i), rim(i), rim(i + 1), mid(i + 1))
    const behind: V = [c[0], c[1] - 0.05 * R, c[2] - 0.16 * R]
    m.tri(i % 3 ? k.dark : k.main, behind, rim(i + 1), rim(i))
  }
  m.surface = tile.tooth
  for (let i = 1; i < count - 1; i++) {
    const l = k.w * (n === 2 ? 0.46 : 0.3) / R, a = at(i - 0.32, 0.95, 0), b = at(i + 0.32, 0.95, 0), tip = at(i, 1.02 + l, -0.05 * R)
    m.tri(cream, a, tip, b)
    m.tri(paper, at(i, 0.9, 0.03 * R), a, tip)
    m.tri(paper, at(i, 0.9, 0.03 * R), tip, b)
  }
  m.surface = tile.hide
}

/** One plate of a back: a leaf with a bright heart, on its edge along the spine. */
function leaf(m: Cut, [x, y, z]: V, h: number, lean: number, k: Skull, wide: number): void {
  const p = (u: number, v: number, off = 0): V => [x + lean * v * h + off, y + v * h, z + u * h * wide]
  const edge = [p(0.46, -0.08), p(0.42, 0.34), p(-0.06, 1), p(-0.5, 0.62), p(-0.42, -0.08)]
  for (const s of sides) {
    const root = p(0, 0.04, s * 0.11 * h), heart = p(-0.03, 0.46, s * 0.075 * h)
    const face = (c: string, a: V, b: V, d: V): void => (s > 0 ? m.tri(c, a, b, d) : m.tri(c, a, d, b))
    face(k.dark, root, edge[1]!, edge[0]!); face(k.dark, root, edge[4]!, edge[3]!)
    face(k.dark, root, heart, edge[1]!); face(k.dark, root, edge[3]!, heart)
    face(k.main, heart, edge[2]!, edge[1]!); face(k.light, heart, edge[3]!, edge[2]!)
  }
}

/** The line of a back: where along each piece, and how high its top is there. */
interface Back { readonly trunk: readonly (readonly [number, number])[]; readonly tail: readonly (readonly [number, number])[]; readonly size: number; readonly wide: number }
const BACKS: Record<SpeciesId, Back> = {
  gallimimus: { trunk: [[0.62, 0.4], [0.32, 0.45], [0, 0.46], [-0.32, 0.41], [-0.62, 0.3]], tail: [[-0.3, 0.2], [-0.64, 0.14], [-1.0, 0.12]], size: 0.3, wide: 0.8 },
  stegosaurus: { trunk: [], tail: [], size: 0, wide: 1 },
  triceratops: { trunk: [[1.0, 0.94], [0.5, 1.05], [-0.02, 1.12], [-0.56, 1.14], [-1.1, 1.02], [-1.6, 0.76]], tail: [[-0.3, 0.42], [-0.84, 0.16], [-1.36, -0.16]], size: 0.72, wide: 0.86 },
  diplodocus: { trunk: [[2.5, 0.84], [1.7, 1.02], [0.9, 1.32], [0.05, 1.58], [-0.8, 1.76], [-1.65, 1.82], [-2.5, 1.62], [-3.3, 1.14]], tail: [[-0.7, 0.98], [-1.55, 0.82], [-2.4, 0.67], [-3.2, 0.54], [-4.0, 0.42]], size: 0.8, wide: 0.62 },
  dilophosaurus: { trunk: [[0.62, 0.33], [0.4, 0.31], [0.18, 0.3], [-0.04, 0.29], [-0.26, 0.26]], tail: [[-0.14, 0.17], [-0.36, 0.16], [-0.58, 0.16]], size: 0.22, wide: 0.7 },
  velociraptor: { trunk: [[0.55, 0.26], [0.36, 0.25], [0.15, 0.25], [-0.06, 0.25], [-0.27, 0.24]], tail: [[-0.1, 0.13], [-0.32, 0.12], [-0.54, 0.12]], size: 0.21, wide: 0.7 },
  tyrannosaurus: { trunk: [[1.9, 4.65], [1.4, 4.52], [0.85, 4.6], [0.25, 4.66], [-0.35, 4.62], [-0.95, 4.48], [-1.5, 4.24]], tail: [[-0.25, 0.7], [-0.85, 0.52], [-1.45, 0.34], [-2.05, 0.16]], size: 0.86, wide: 0.76 },
}

function plates(trunk: Cut, tail: Cut, { trunk: on, tail: behind, size, wide }: Back, k: Skull, n: Copies): void {
  const h = size * (n === 2 ? 1.42 : 0.72)
  const all = on.length + behind.length
  const grown = (i: number): number => h * (0.42 + 0.58 * Math.sin((Math.PI * (i + 1.1)) / (all + 1.2)))
  trunk.surface = tail.surface = tile.hide
  on.forEach(([z, y], i) => leaf(trunk, [0, y - 0.05 * h, z], grown(i), (i % 2 ? 1 : -1) * 0.16, k, wide))
  behind.forEach(([z, y], i) => leaf(tail, [0, y - 0.05 * h, z], grown(on.length + i), (i % 2 ? 1 : -1) * 0.12, k, wide))
}

/** A neck's own rings: the way it runs, its middle there and its half width and height. */
interface Ring { readonly at: V; readonly w: number; readonly h: number }
interface Throat { readonly rings: readonly Ring[]; /** Which way along the neck its feathers lie: away from the head. */ readonly back: V; readonly up: V; readonly long: number }
const NECKS: Record<SpeciesId, Throat> = {
  gallimimus: { rings: [{ at: [0, 0.98, 0.37], w: 0.14, h: 0.15 }, { at: [0, 0.78, 0.33], w: 0.14, h: 0.14 }, { at: [0, 0.56, 0.33], w: 0.15, h: 0.16 }], back: [0, -1, -0.28], up: [0, 0, -1], long: 0.42 },
  stegosaurus: { rings: [{ at: [0, -0.24, 1.14], w: 0.31, h: 0.31 }, { at: [0, -0.18, 0.78], w: 0.37, h: 0.38 }, { at: [0, -0.1, 0.42], w: 0.43, h: 0.44 }], back: [0, 0.18, -1], up: [0, 1, 0], long: 0.86 },
  triceratops: { rings: [{ at: [0, 0.04, 0.44], w: 0.78, h: 0.74 }, { at: [0, 0.03, 0.16], w: 0.93, h: 0.93 }, { at: [0, 0.02, -0.14], w: 1.0, h: 1.05 }], back: [0, 0.1, -1], up: [0, 1, 0], long: 1.15 },
  diplodocus: { rings: [{ at: [0, 0, 8.74], w: 0.32, h: 0.34 }, { at: [0, 0, 8.1], w: 0.34, h: 0.36 }, { at: [0, 0, 7.4], w: 0.37, h: 0.39 }], back: [0, 0, -1], up: [0, 1, 0], long: 1.25 },
  dilophosaurus: { rings: [{ at: [0, 0.32, 0.86], w: 0.155, h: 0.18 }, { at: [0, 0.23, 0.76], w: 0.165, h: 0.21 }, { at: [0, 0.1, 0.62], w: 0.2, h: 0.24 }], back: [0, -0.2, -1], up: [0, 0.94, -0.34], long: 0.36 },
  velociraptor: { rings: [{ at: [0, 0.37, 0.9], w: 0.128, h: 0.15 }, { at: [0, 0.29, 0.78], w: 0.132, h: 0.18 }, { at: [0, 0.16, 0.67], w: 0.16, h: 0.19 }], back: [0, -0.2, -1], up: [0, 0.94, -0.34], long: 0.36 },
  tyrannosaurus: { rings: [{ at: [0, 4.42, 2.78], w: 0.62, h: 0.76 }, { at: [0, 4.2, 2.4], w: 0.75, h: 0.92 }, { at: [0, 3.86, 2.0], w: 0.78, h: 0.98 }], back: [0, -0.3, -1], up: [0, 0.94, -0.34], long: 1.35 },
}

/** Rows of long feathers that stand off the neck and lie back over the shoulders, longest at the nape. */
function ruff(m: Cut, { rings, back, up, long }: Throat, k: Skull, n: Copies): void {
  const b = new T.Vector3(...back).normalize(), u = new T.Vector3(...up).normalize(), x = new T.Vector3(1, 0, 0)
  const rows = n === 2 ? rings : rings.slice(0, 2)
  m.surface = tile.hide
  rows.forEach(({ at, w, h }, row) => {
    const count = n === 2 ? 9 : 7
    for (let i = 0; i < count; i++) {
      // Round from one side of the throat over the nape to the other.
      const t = -2.3 + (4.6 * (i + (row % 2) * 0.5)) / (count - (row % 2 ? 0 : 1)), s = Math.sin(t), c = Math.cos(t)
      const out = x.clone().multiplyScalar(s).addScaledVector(u, c), side = x.clone().multiplyScalar(c).addScaledVector(u, -s)
      const l = long * (n === 2 ? 0.92 : 0.54) * (0.74 + 0.26 * c) * (0.8 + row * 0.14)
      const foot = new T.Vector3(...at).addScaledVector(x, s * w * 0.94).addScaledVector(u, c * h * 0.94)
      const p = (along: number, off: number, wide: number): V => foot.clone().addScaledVector(b, along * l).addScaledVector(out, off * l).addScaledVector(side, wide * l).toArray() as V
      // A broad vane, roofed over its quill, its end turned out: dark by the skin, bright, and pale at the edge.
      const wide = ((w + h) * 1.9) / count / l
      // Each lies over its neighbour on one side and under it on the other, as slates do.
      const [heel, l1, r1, q1, l2, r2, q2, tip] = [p(-0.06, -0.04, 0), p(0.34, 0.05, -wide * 1.1), p(0.34, 0.17, wide * 1.1), p(0.34, 0.19, 0), p(0.72, 0.17, -wide), p(0.72, 0.29, wide), p(0.72, 0.33, 0), p(1, 0.46, 0)]
      const inks = row === 0 ? [k.dark, k.dark, k.main] : row === 1 && n === 2 ? [k.dark, k.main, k.light] : [k.main, k.main, k.light]
      m.tri(inks[0]!, heel, q1, l1); m.tri(inks[0]!, heel, r1, q1)
      m.quad(inks[1]!, l1, q1, q2, l2); m.quad(inks[1]!, q1, r1, r2, q2)
      m.tri(inks[2]!, l2, q2, tip); m.tri(inks[2]!, q2, r2, tip)
    }
  })
}

export const hand: CrownHand = {
  head(m, kind, what, n) {
    const k = SKULLS[kind]
    if (what === 'crest') crest(m, k, n)
    else if (what === 'horns') horns(m, k, n)
    else frill(m, k, n)
  },
  plates: (trunk, tail, kind, n) => plates(trunk, tail, BACKS[kind], SKULLS[kind], n),
  ruff: (m, kind, n) => ruff(m, NECKS[kind], SKULLS[kind], n),
}

/**
 * A young one's (areas/hatchery.ts): the same crowns, small, on the one small body all kinds have in the nursery. What its
 * kind has by nature it has already; bred for more of it, the young one shows that too.
 */
export function little(t: Traits | undefined, kind: SpeciesId, on: { readonly head: Cut; readonly trunk: Cut; readonly tail: Cut }, poll: number, reach: number, bare: boolean): void {
  const k: Skull = { ...SKULLS[kind], w: 0.15, top: 0.18, brow: 0.08, nape: -0.09, back: 0.1, great: 1 }
  for (const { what, n } of t?.crowns ?? []) {
    if (what === 'crest') crest(on.head, { ...k, great: 0.6 }, n)
    else if (what === 'horns') horns(on.head, { ...k, great: 0.5 }, n)
    else if (what === 'frill') frill(on.head, { ...k, great: 0.68 }, n)
    else if (what === 'plates') plates(on.trunk, on.tail, { trunk: [[0.1, 0.18], [-0.02, 0.21], [-0.14, 0.22], [-0.25, 0.19]], tail: [[-0.1, 0.1], [-0.2, 0.09]], size: kind === 'stegosaurus' ? 0.24 : 0.17, wide: 0.8 }, k, n)
    else if (bare) ruff(on.trunk, { rings: [{ at: [0, poll * 0.78, reach - 0.055], w: 0.1, h: 0.1 }, { at: [0, poll * 0.5, reach - 0.09], w: 0.12, h: 0.12 }, { at: [0, poll * 0.2, reach - 0.12], w: 0.14, h: 0.14 }], back: [0, -1, -0.35], up: [0, 0, -1], long: 0.17 }, k, n)
    else ruff(on.trunk, { rings: [{ at: [0, 0.04, 0.17], w: 0.17, h: 0.17 }, { at: [0, 0.03, 0.12], w: 0.2, h: 0.2 }, { at: [0, 0.02, 0.06], w: 0.225, h: 0.225 }], back: [0, 0, -1], up: [0, 1, 0], long: 0.2 }, k, n)
  }
}

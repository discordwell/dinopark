/**
 * The blast shutters over the control room's great window, in their frame (R446): `torn`, seconds into the tearing. `variant`: what the animal has to tear with (TOOLS): 0
 * talons, 1 two horns, 2 the spikes of a tail, 3 its weight. How the steel goes is shutters/tear.ts; here it is cut and laid on that every picture.
 */
import { BufferAttribute, Group, Vector3, type Mesh } from 'three'
import { TEARS as T, WINDOW } from '../../../../core/data/openingNight.ts'
import { Cut, cream, define, gold, ink, instance, loft, nightOnly, red, tile, type V } from '../kit.ts'
import { AT, HIGH, PLANE, SCREWS, SEAM, SLATS, STRIP, bent, ease, peeled, pries, screwAt, swung, type P } from '../shutters/tear.ts'

const steel = '#8d999b', lip = '#59676b', pale = '#aab4b2', raw = '#eef2ec', dark = '#1c262a', horn = '#1d1c22', bone = '#cdbf9c'
/** Across a slat: how high up it, and how far it stands out: a folded edge, a flat, a lip. */
const FOLD = [[0, 0], [0.14, 0.045], [0.82, 0.045], [1, 0.012]] as const
const COLUMNS = 24

/** One corner of the curtain's skin: which slat, where on it, which half. */
interface Knot { readonly i: number; readonly x: number; readonly v: number; readonly out: number; readonly side: -1 | 1 }

function curtain(m: Cut): { readonly knots: readonly Knot[]; readonly corners: readonly number[]; readonly teeth: readonly { readonly a: number; readonly b: number; readonly long: number; readonly strip: boolean }[] } {
  const knots: Knot[] = [], corners: number[] = [], teeth: { a: number; b: number; long: number; strip: boolean }[] = []
  const flat: V = [0, 0, 0]
  for (let i = 0; i < SLATS; i++) for (const side of [-1, 1] as const) {
    const [from, to] = side < 0 ? [-WINDOW.half, AT] : [AT, WINDOW.half], n = Math.round((COLUMNS * (to - from)) / (2 * WINDOW.half)), first = knots.length
    for (let c = 0; c <= n; c++) for (const [v, out] of FOLD) knots.push({ i, x: from + ((to - from) * c) / n, v, out, side })
    for (let c = 0; c < n; c++) for (let r = 0; r + 1 < FOLD.length; r++) {
      const [a, b] = [first + c * FOLD.length + r, first + (c + 1) * FOLD.length + r]
      m.surface = tile.leaflet
      m.quad(r === 1 ? (i % 4 === 1 ? pale : steel) : r === 0 ? lip : dark, flat, flat, flat, flat)
      corners.push(a, b, b + 1, a, b + 1, a + 1)
    }
    // Where it tears it is toothed.
    const end = first + (side < 0 ? n : 0) * FOLD.length
    for (const [k, long] of [0.13, 0.07, 0.16].entries()) teeth.push({ a: end + k, b: end + k + 1, long: long * (0.7 + ((i * 7 + k * 3 + side + 1) % 5) * 0.16), strip: side > 0 && i >= STRIP.from && i <= STRIP.to })
  }
  // And bright there: after all the slats, as they are laid (`first`).
  m.surface = tile.leaflet
  for (const _ of teeth) m.tri(raw, flat, flat, flat)
  return { knots, corners, teeth }
}

const CUBE = [[0, 1, 2, 0, 2, 3], [5, 4, 7, 5, 7, 6], [4, 0, 3, 4, 3, 7], [1, 5, 6, 1, 6, 2], [3, 2, 6, 3, 6, 7], [4, 5, 1, 4, 1, 0]].flat()

function frame(m: Cut): void {
  const top = WINDOW.head, low = WINDOW.sill
  for (const s of [-1, 1]) {
    m.box(ink, s * (WINDOW.half + 0.2), (low + top) / 2, PLANE + 0.02, 0.42, top - low + 0.5, 0.42)
    m.box(steel, s * (WINDOW.half + 0.06), (low + top) / 2, PLANE + 0.16, 0.13, top - low, 0.16)
    m.surface = tile.leaflet
    // Bolts up the jamb, and the hazard's stripes at its foot.
    for (let k = 0; k < 6; k++) m.panel(pale, s * (WINDOW.half + 0.27), low + 0.2 + k * 0.34, PLANE + 0.235, 0.055, 0.055)
    for (let k = 0; k < 4; k++) m.quad(k % 2 ? gold : dark, [s * (WINDOW.half + 0.02), low - 0.02 - k * 0.07, PLANE + 0.24], [s * (WINDOW.half + 0.4), low + 0.1 - k * 0.07, PLANE + 0.24], [s * (WINDOW.half + 0.4), low + 0.17 - k * 0.07, PLANE + 0.24], [s * (WINDOW.half + 0.02), low + 0.05 - k * 0.07, PLANE + 0.24])
    m.surface = tile.enamel
  }
  m.box(ink, 0, low - 0.1, PLANE + 0.06, 2 * WINDOW.half + 0.8, 0.2, 0.46)
  m.box(steel, 0, low - 0.01, PLANE + 0.16, 2 * WINDOW.half + 0.1, 0.05, 0.24)
}
/** The box the curtain comes down out of, a red lamp at each end of it. */
function housing(m: Cut): void {
  m.box(ink, 0, 0.27, 0.12, 2 * WINDOW.half + 0.86, 0.54, 0.56)
  m.box(steel, 0, 0.05, 0.41, 2 * WINDOW.half + 0.5, 0.1, 0.05)
  m.surface = tile.leaflet
  for (let k = -5; k <= 5; k++) m.panel(k % 2 ? dark : gold, k * 0.42, 0.33, 0.405, 0.42, 0.1)
  m.surface = tile.stop
  for (const s of [-1, 1]) m.box(red, s * (WINDOW.half + 0.16), 0.3, 0.44, 0.2, 0.2, 0.12)
  m.surface = tile.enamel
}

function tools(m: Cut, variant: number): void {
  m.surface = tile.leaflet
  if (variant === 0) for (const [k, [x, y, s]] of ([[-0.27, 0.03, 0.92], [0, 0.07, 1.12], [0.27, 0.02, 0.96]] as const).entries()) m.at([x, y, 0], (k - 1) * 0.1, () => loft(m, [[-0.95, 0.2, 0.1, 0.13], [-0.55, 0.17, 0.085, 0.115], [-0.26, 0.1, 0.066, 0.09], [-0.08, -0.02, 0.043, 0.055], [0.02, -0.15, 0.008, 0.012]], (j, i) => (j < 1 ? '#6d5a44' : i === 0 || i === 6 ? '#8a8178' : horn), 7), s)
  else if (variant === 1) for (const s of [-1, 1]) m.at([s * 0.47, 0, 0], s * 0.05, () => loft(m, [[-1.5, -0.12, 0.17, 0.17], [-0.9, -0.05, 0.125, 0.125], [-0.4, 0, 0.078, 0.078], [0.05, 0.08, 0.012, 0.012]], (j, i) => (j === 2 && i % 3 === 0 ? cream : bone), 7))
  else if (variant === 2) for (const s of [-1, 1]) for (const k of [0, 1]) m.at([s * (0.2 + 0.24 * k), 0.12 - 0.2 * k, -0.1 * k], s * (0.12 + 0.24 * k), () => loft(m, [[-1.1, 0, 0.11, 0.11], [-0.5, 0, 0.07, 0.07], [0.02, 0, 0.01, 0.01]], () => bone, 6))
  m.surface = tile.enamel
}

export default define('opening.shutters', (press, variant) => {
  if (!press.night) return nightOnly(press, { torn: 30 })
  const root = new Group(), still = new Cut(press), box = new Cut(press), skin = new Cut(press), blades = new Cut(press)
  frame(still)
  housing(box)
  const { knots, corners, teeth } = curtain(skin), first = { teeth: corners.length, screws: corners.length + 3 * teeth.length }
  skin.surface = tile.leaflet
  for (const [k] of SCREWS.entries()) for (let f = 0; f < 6; f++) skin.quad(k % 3 ? pale : raw, [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0])
  tools(blades, variant)
  const steels = skin.finish(false), top = box.finish(false), tool: Mesh | null = blades.vertexCount > 0 ? blades.finish(false) : null
  steels.frustumCulled = false
  root.add(still.finish(false), top, steels, ...(tool === null ? [] : [tool]))
  const at = steels.geometry.getAttribute('position') as BufferAttribute, normal = steels.geometry.getAttribute('normal') as BufferAttribute
  const places: P[] = knots.map(() => [0, 0, 0]), [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  const facet = (k: number, p: P, q: P, r: P): void => {
    a.set(...p); b.set(...q); c.set(...r)
    at.setXYZ(k, a.x, a.y, a.z); at.setXYZ(k + 1, b.x, b.y, b.z); at.setXYZ(k + 2, c.x, c.y, c.z)
    b.sub(a); c.sub(a); b.cross(c).normalize()
    for (let j = 0; j < 3; j++) normal.setXYZ(k + j, b.x, b.y, b.z)
  }
  let was = NaN
  const pose = (t: number): void => {
    if (t === was) return
    was = t
    knots.forEach((k, n) => { places[n] = bent(k.i, k.x, k.v, k.out, k.side, t) })
    for (let k = 0; k < corners.length; k += 3) facet(k, places[corners[k]!]!, places[corners[k + 1]!]!, places[corners[k + 2]!]!)
    const strip = ease(peeled(t) * 8)
    teeth.forEach((d, n) => {
      const [p, q] = [places[d.a]!, places[d.b]!], { i, side } = knots[d.a]!, before = places[d.a + (side < 0 ? -FOLD.length : FOLD.length)]!
      // On past the end, the way the steel there goes.
      const g = Math.max(d.strip ? strip : 0, ease(swung(i, t) * 5)) * d.long, l = Math.hypot(p[0] - before[0], p[1] - before[1], p[2] - before[2]) || 1
      const on = (j: 0 | 1 | 2): number => (p[j] + q[j]) / 2 + ((p[j] - before[j]) / l) * g
      facet(first.teeth + 3 * n, p, q, [on(0), on(1) + 0.3 * g * (n % 2 ? 1 : -1), on(2)])
    })
    SCREWS.forEach((s, n) => {
      const f = screwAt(s, t), h = f === null ? 0 : 0.026, [x, y, z] = f?.at ?? s.from, [co, si] = [Math.cos(f?.spin ?? 0), Math.sin(f?.spin ?? 0)]
      const corner = (i: number): P => { const [u, v, w] = [(i % 4 === 0 || i % 4 === 3 ? -1 : 1) * h, (i % 4 < 2 ? -1 : 1) * h * 1.9, (i < 4 ? 1 : -1) * h]; return [x + u, y + v * co - w * si, z + v * si + w * co] }
      for (let k = 0; k < 36; k += 3) facet(first.screws + 36 * n + k, corner(CUBE[k]!), corner(CUBE[k + 1]!), corner(CUBE[k + 2]!))
    })
    at.needsUpdate = normal.needsUpdate = true
    if (tool !== null) {
      const w = pries(t), deep = variant === 1 ? 2.3 : 1.25
      tool.visible = w.shown
      tool.position.set(AT, WINDOW.sill + SEAM * HIGH + (variant === 0 ? -0.02 - 0.5 * w.up : 0.25 * w.up), PLANE + w.in * deep)
      tool.rotation.set(variant === 0 ? 0.25 * ease((t - T.bends) / 0.4) : -0.5 * w.up, 0.05 * Math.sin(7 * t), 0)
    }
    // In the end the box itself comes away from the wall at one side, and hangs into the room.
    const down = ease((t - T.shoulders) / 0.7), hit = Math.exp(-6 * Math.max(0, t - T.blows[2])) * (t > T.blows[2] ? 1 : 0)
    top.position.set(0, WINDOW.head - 0.02 - 0.26 * down, PLANE + 0.02 + 0.3 * down)
    top.rotation.set(0.35 * down, -0.1 * down, -0.17 * down + 0.012 * hit * Math.sin(60 * t))
  }
  pose(0)
  return instance(root, { torn: 30 }, (_clip, t) => pose(t))
}, (_clip, t) => {
  // Its two red lamps, turning, one after the other.
  const beat = (k: number): number => Math.max(0, Math.sin(2 * Math.PI * (t * 0.9 + k * 0.5))) ** 2
  return [[-WINDOW.half - 0.1, WINDOW.head + 0.2, PLANE + 0.7, -(0.6 + 3 * beat(0))], [WINDOW.half + 0.1, WINDOW.head + 0.2, PLANE + 0.7, -(0.6 + 3 * beat(1))]]
})

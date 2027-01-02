/**
 * An animal of its own at night (R307, notes/design/round-13/bodies.md): the same record the day draws it by (core/data/genes.ts
 * `Look`), on the night's bodies (body.ts, beast.ts). Its build is its spine's rings, its crown is the day's own shape cut on
 * to its bones in the dark's inks, and its markings lie where they lie by day (brochure/bodies/markings.ts). From nine to twenty
 * metres it is known by its outline; its marking and its colours are for a lamp, or for when it is near.
 */
import { SPANS } from '../../assets/looks/brochure/bodies/markings.ts'
import { girthOf, legWide } from '../../assets/looks/brochure/bodies/build.ts'
import { ownCrown } from '../../assets/looks/brochure/bodies/crowns/index.ts'
import { crest, frill, horns, plates, ruff, type Skull } from '../../assets/looks/brochure/bodies/crowns/shapes.ts'
import { pouch } from '../../assets/looks/brochure/bodies/throat.ts'
import { Cut, tile, type V } from '../../assets/looks/brochure/ink.ts'
import { PART } from '../../assets/looks/brochure/bodies/markings.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { BARE, ringAt, sharesAt, type Build, type Cutter, type Lies, type Ring, type Tone } from './body.ts'
import type { Beast } from './beast.ts'

/** Whose body it is; `look` absent for its kind's own. */
export interface Own { readonly kind: SpeciesId; readonly look?: Traits | undefined }

type Measured = Pick<Build | Beast, 'spine' | 'at'> & { readonly hinge: readonly [number, number] }

/** What the crowns are set by on the night's heads and necks, whose skulls are longer and narrower than the day's. */
interface Sizes {
  /** From the skull's hinge. */
  readonly skull: Omit<Skull, 'dark' | 'main' | 'light'>
  /** Rings of its back (may fall between two): where its rump and its shoulders are, the three its ruff grows on, nape first, and where its plates begin and end. */
  readonly rump: number
  readonly withers: number
  readonly neck: readonly [number, number, number]
  readonly back: readonly [from: number, to: number]
  readonly feather: number
  readonly plate: number
}
const SIZES: Record<Exclude<SpeciesId, 'tyrannosaurus'>, Sizes> = {
  velociraptor: { skull: { w: 0.11, top: 0.13, brow: 0.2, nape: 0.02, back: 0.075, great: 1.45, horns: 'back' }, rump: 4, withers: 9, neck: [13.2, 12, 10.8], back: [9.4, 2], feather: 0.36, plate: 0.29 },
  dilophosaurus: { skull: { w: 0.16, top: 0.19, brow: 0.32, nape: 0.02, back: 0.11, great: 1.4, horns: 'back' }, rump: 4, withers: 9, neck: [13.2, 12, 10.8], back: [9.4, 2], feather: 0.62, plate: 0.5 },
  gallimimus: { skull: { w: 0.08, top: 0.11, brow: 0.1, nape: -0.1, back: 0.075, great: 1.4, horns: 'back' }, rump: 4, withers: 8, neck: [13, 11.7, 10.4], back: [7.4, 2], feather: 0.4, plate: 0.38 },
  stegosaurus: { skull: { w: 0.22, top: 0.21, brow: 0.3, nape: -0.16, back: 0.22, great: 1.6, horns: 'forward' }, rump: 5, withers: 11, neck: [14.2, 13, 11.9], back: [0, 0], feather: 0.85, plate: 0 },
  triceratops: { skull: { w: 0.5, top: 0.46, brow: 0.56, nape: -0.05, back: 0.58, great: 1, horns: 'forward' }, rump: 4, withers: 9, neck: [10.6, 9.6, 8.6], back: [9, 1.8], feather: 1.15, plate: 0.72 },
  diplodocus: { skull: { w: 0.38, top: 0.4, brow: 0.46, nape: -0.18, back: 0.34, great: 1.7, horns: 'back' }, rump: 10, withers: 17, neck: [26.4, 25.7, 24.9], back: [16.6, 5.4], feather: 1.3, plate: 0.8 },
}

/** Up and along at a ring, and a place on its skin: `side` 1 the top, -1 the underside. */
function skin(spine: readonly Ring[], i: number, side: number): readonly [y: number, z: number] {
  const [z, y, , h] = ringAt(spine, i), a = ringAt(spine, Math.max(0, i - 0.6)), b = ringAt(spine, Math.min(spine.length - 1, i + 0.6))
  const [dz, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dz, dy) || 1
  return [y + (h * side * dz) / l, z - (h * side * dy) / l]
}

/** A hunter's or a bird's night body is not as long as its day's, limb for limb: it is measured by its tail's end, rump, shoulders and eyes. */
export function liesOf(kind: SpeciesId, of: Measured, eye: number | null): Lies {
  const day = SPANS[kind], { spine, hinge } = of
  if (eye === null) return { unit: day.unit, limb: day.unit, ring: (i) => ringAt(spine, i)[0] / day.unit, head: (z) => z / day.unit }
  const { rump, withers } = SIZES[kind as keyof typeof SIZES]
  const far = [0]
  for (let i = 1; i < spine.length; i++) far.push(far[i - 1]! + Math.hypot(spine[i]![0] - spine[i - 1]![0], spine[i]![1] - spine[i - 1]![1]))
  const run = (i: number): number => { const k = Math.min(spine.length - 2, Math.floor(i)); return far[k]! + (far[k + 1]! - far[k]!) * (i - k) }
  const unit = Math.max(...spine.map((r) => r[2])), eyes = run(spine.length - 1) + eye
  const marks = [[0, day.tip], [run(rump), day.rump], [run(withers), day.withers], [eyes, day.eyes]] as const
  const at = (d: number): number => {
    const k = d <= marks[1]![0] ? 0 : d <= marks[2]![0] ? 1 : 2, [a, b] = [marks[k]!, marks[k + 1]!]
    return (a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0])) / day.unit
  }
  return { unit, limb: unit * 1.6, ring: (i) => at(run(i)), head: (z) => at(run(spine.length - 1) + (z - hinge[1])) }
}

/** Lean or stout: the barrel wider and hung lower, its back's line where it was, so that what stands on it still does. */
export function filled<B extends Build | Beast>(build: B, look: Traits | undefined, kind: SpeciesId): B {
  const girth = girthOf(look)
  if (girth === 1 || kind === 'tyrannosaurus') return build
  const { rump, withers } = SIZES[kind], legs = legWide(girth)
  const spine = build.spine.map(([z, y, w, h], i): Ring => {
    const out = i < rump ? (rump - i) / rump : i > withers ? (i - withers) / (build.spine.length - withers) : 0
    const k = 1 + (girth - 1) * Math.max(0, 1 - 1.2 * out), tall = h * (1 + (k - 1) * 0.55)
    return [z, y + h - tall, w * k, tall]
  })
  return 'leg' in build
    ? { ...build, spine, leg: { ...build.leg, thick: build.leg.thick * legs } }
    : { ...build, spine, rear: { ...build.rear, width: build.rear.width * legs }, front: { ...build.front, width: build.front.width * legs } }
}

/** The three inks a crown is drawn in at night, and what each is in the dark: how pale, and how much of its kind's own mark a lamp finds on it. */
const INKS: Readonly<Record<number, readonly [Tone, number]>> = {
  1: [[0.09, 0.085, 0.08], 0.2],
  2: [[0.2, 0.18, 0.16], 0.85],
  3: [[0.36, 0.33, 0.28], 0.4],
}
const INK = { dark: '#000001', main: '#000002', light: '#000003' } as const
const HORN: Tone = [0.5, 0.45, 0.35], RED: Tone = [0.42, 0.045, 0.035]

/** Puts what was cut on to the body: both faces of every facet, moved by the bones it stands on. */
function graft(c: Cutter, cut: Cut, bones: (y: number, z: number) => readonly (readonly [number, number])[], flesh = false): void {
  c.as(PART.grown, () => cut.facets((corners, ink, surface) => {
    const bone = surface === tile.tooth
    const [tone, mark] = flesh ? [RED, BARE] as const : bone ? [HORN.map((v) => v * (0.3 + 0.7 * (((ink >> 8) & 255) / 255) ** 2.2)) as unknown as Tone, BARE] as const : INKS[ink] ?? INKS[2]!
    const wet = c.wet
    if (flesh) c.wet = 1.8
    const ids = () => corners.map((v) => c.vertex(v, bones(v[1], v[2]), tone, mark)) as [number, number, number]
    const [a, b, d] = ids(), [e, f, g] = ids()
    c.tri(a, b, d)
    c.tri(f, e, g)
    c.wet = wet
  }))
}

/** Grows on it what its genes show and its kind has not. `spineBones`: the bones of its back, tail first, `head` the skull's. */
export function grow(c: Cutter, { kind, look }: Own, of: Measured, spineBones: readonly number[], head: number): void {
  if (!look || kind === 'tyrannosaurus') return
  const { spine, at, hinge } = of, S = SIZES[kind], k: Skull = { ...S.skull, ...INK }
  const fresh = (): Cut => new Cut(lookStock('breach'))
  const onSkull = (draw: (m: Cut) => void): void => {
    const m = fresh()
    draw(m)
    m.reshape(([x, y, z]): V => [x, y + hinge[0], z + hinge[1]])
    graft(c, m, () => [[head, 1]])
  }
  /** The ring nearest a place, tried every quarter of one. */
  const nearest = (y: number, z: number): (readonly [number, number])[] => {
    let best = 0, least = Infinity
    for (let i = 0; i <= spine.length - 1; i += 0.25) { const r = ringAt(spine, i), d = (r[0] - z) ** 2 + (r[1] - y) ** 2; if (d < least) { least = d; best = i } }
    return sharesAt(at, spineBones, best)
  }
  for (const { what, n } of look.crowns) {
    if (ownCrown(kind, what)) continue
    if (what === 'crest') onSkull((m) => crest(m, k, n))
    else if (what === 'horns') onSkull((m) => horns(m, k, n))
    else if (what === 'frill') onSkull((m) => frill(m, k, n))
    else if (what === 'plates') {
      // Each stands on the back where its foot is, and does not bend with what is beside it.
      const standing: { readonly m: Cut; readonly y: number; readonly z: number }[] = [], [from, to] = S.back, count = kind === 'diplodocus' ? 13 : kind === 'triceratops' ? 9 : 6
      plates(fresh(), fresh(), { trunk: Array.from({ length: count }, (_, i) => { const [y, z] = skin(spine, from + ((to - from) * i) / (count - 1), 1); return [z, y - 0.08 * S.plate] as const }), tail: [], size: S.plate, wide: 0.8 }, k, n, (y, z) => { const m = fresh(); standing.push({ m, y, z }); return m })
      for (const { m, y, z } of standing) { const bones = nearest(y, z); graft(c, m, () => bones) }
    } else {
      const m = fresh(), rings = S.neck.map((i) => { const [z, y, w, h] = ringAt(spine, i); return { at: [0, y, z] as V, w, h } })
      const [a, b] = [rings[0]!.at, rings[2]!.at], l = Math.hypot(b[1] - a[1], b[2] - a[2]), back: V = [0, (b[1] - a[1]) / l, (b[2] - a[2]) / l]
      ruff(m, { rings, back, up: [0, -back[2], back[1]], long: S.feather }, k, n)
      graft(c, m, nearest)
    }
  }
  if (look.throat) {
    const m = fresh(), [from, , to] = S.neck, first = Math.min(spine.length - 1, from + 0.6)
    pouch(m, { line: Array.from({ length: 5 }, (_, i) => skin(spine, first + ((to - first) * i) / 4, -1)), deep: S.feather * 0.55, wide: ringAt(spine, from)[2] * 0.6 }, look.throat)
    graft(c, m, nearest, true)
  }
}

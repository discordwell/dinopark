/**
 * R434: the open land of a road has something on every straight way (data/field.ts has what, and every number). Whoever comes out of a gate and goes straight for the lit letters of another keeps to no road, and what lies by the roads was
 * laid for who does. So those straight walks are found first, from every gate to every gate it leads to and round what stops them; along each is reckoned what he comes to notice, and where; and where the longest of them have nothing for the
 * longest something is set, by turns one that lives there, one that somebody left, and the lie of the land itself. From the road's spec and its ground alone. Pure.
 *
 * What of this asks for no road and no area, for whoever lays the land between zones the player has made himself (R449): the walks between any two lit places in three lanes (`walksOf`), what he has of a thing along one (`momentsOf`), what
 * is seen in this dark (`shownBy`, `seesIt`), the longest stretch of nothing as the measure of where something goes (`empty`, `besideWays`, `placeFor`), that what grows makes way (`clearFor`). `FIELD_HOME` should hang on a zone's kind there.
 */
import type { FieldKind, FieldLevel, FieldThing, HisOutAt, RoadLevel, RoadSpec } from '../../contract/journey.ts'
import { FIELD_KINDS } from '../../contract/journey.ts'
import type { LandLevel, LandStand } from '../../contract/land.ts'
import { kindOf } from '../data/areas.ts'
import { FIELD as F, FIELD_HOME, FIELD_MAKES, type FieldBody } from '../data/field.ts'
import { AT_LIGHTS, ROAD_LIES } from '../data/journey.ts'
import { WILD_PLACES } from '../data/wild.ts'
import { PLAYER } from '../data/breach.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import type { Collider } from '../geom/shapes.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { standOf } from '../land/place/dress.ts'
import { createRng, type Rng } from '../rng.ts'
import type { LandEnds } from './landEnds.ts'
import type { Kept } from './roadLand.ts'
import { ROAD_GROUND, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong, unit } from './roadLine.ts'

/** Something he can come upon: where, how high, how far round its middle it reaches, and from how far it is heard. */
interface Known { readonly at: Vec2; readonly high: number; readonly reach: number; readonly lit?: true; readonly heard?: number }
/** A walk between two gates: a place every `STEP` metres with the way he looks there and how high his eye is; `out`: it begins at the gate he comes out of; `middle`: it is the straight one itself. */
interface Walk { readonly box: { readonly min: Vec2; readonly max: Vec2 }; readonly at: readonly Vec2[]; readonly on: readonly Vec2[]; readonly eye: readonly number[]; readonly long: number; readonly out: boolean; readonly middle: boolean }
const STEP = 3

const side = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })
const shuffled = <T>(of: readonly T[], rng: Rng): T[] => { const out = [...of]; for (let i = out.length - 1; i > 0; i--) { const j = rng.int(i + 1); [out[i], out[j]] = [out[j]!, out[i]!] } return out }

const BELONGS: ReadonlySet<FieldKind> = new Set<FieldKind>([...Object.values(FIELD_HOME), 'bench'])
/** What a road has of the things that somebody left, the first of them first: in an order of the night's own, those he has not come by yet before those he has, and none that he has had as often as one is met in a night. */
export function fieldFor(spec: Pick<RoadSpec, 'seed' | 'field'>): readonly FieldKind[] {
  const had = (k: FieldKind): number => (spec.field?.had ?? []).filter((x) => x === k).length
  return shuffled(FIELD_KINDS.filter((k) => !BELONGS.has(k)), createRng(Math.floor(spec.seed / 16)).fork('field')).filter((k) => had(k) < F.often).sort((a, b) => had(a) - had(b))
}

// ---------------------------------------------------------------- the straight walks

const { min, max } = ROAD_GROUND, COLS = Math.floor((max.x - min.x) / F.grid) + 1, ROWS = Math.floor((max.z - min.z) / F.grid) + 1
const middle = (k: number): Vec2 => ({ x: min.x + (k % COLS) * F.grid, z: min.z + Math.floor(k / COLS) * F.grid })
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const

/** How far it is from one place to every other over the open land, by its grid. */
function spread(open: Uint8Array, from: number): Float64Array {
  const far = new Float64Array(COLS * ROWS).fill(Infinity), rings: number[][] = [[from]]
  far[from] = 0
  // By rings of one step each: near enough in order that each place is settled within the ring after its own.
  for (let r = 0; r < rings.length; r++) for (let q = 0; q < (rings[r]?.length ?? 0); q++) {
    const k = rings[r]![q]!, i = k % COLS, j = (k - i) / COLS
    if (Math.floor(far[k]!) < r) continue
    for (const [di, dj, d] of NEXT) {
      const x = i + di, z = j + dj, m = z * COLS + x, to = far[k]! + d
      if (x < 0 || z < 0 || x >= COLS || z >= ROWS || open[m] === 0 || to >= far[m]! - 1e-9) continue
      far[m] = to
      ;(rings[Math.floor(to)] ??= []).push(m)
    }
  }
  return far
}

/** The walks from every gate to every gate it leads to, straight where nothing is in the way. */
function walksOf(lies: Lies, ends: LandEnds, eyeAt: (p: Vec2) => number): Walk[] {
  const open = Uint8Array.from({ length: COLS * ROWS }, (_, k) => (ends.inside(middle(k)) > F.inside ? 1 : 0))
  const near = (p: Vec2): number => { let best = 0, d = Infinity; for (let k = 0; k < open.length; k++) if (open[k] === 1) { const m = middle(k), e = exact.square(m.x - p.x) + exact.square(m.z - p.z); if (e < d) { d = e; best = k } } return best }
  const clear = (a: Vec2, b: Vec2): boolean => { const n = Math.max(1, Math.ceil(distance(a, b) / 3)); for (let i = 1; i < n; i++) if (ends.inside({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }) < F.inside * 0.8) return false; return true }
  const gates = lies.ends.map((e) => near(add(e.at, scale(forward(e.yaw), 14))))
  const line = (from: number, far: Float64Array): Vec2[] => {
    const back = [from]
    for (let k = from; far[k]! > 0;) {
      const i = k % COLS, j = (k - i) / COLS
      let best = k
      for (const [di, dj] of NEXT) { const x = i + di, z = j + dj; if (x >= 0 && z >= 0 && x < COLS && z < ROWS && far[z * COLS + x]! < far[best]!) best = z * COLS + x }
      if (best === k) return []
      back.push((k = best))
    }
    // Pulled straight, and again from its new corners till it is as taut as a string round what is in the way.
    const pulled = (of: readonly Vec2[]): Vec2[] => { const out = [of[0]!]; for (let i = 0; i < of.length - 1;) { let n = of.length - 1; while (n > i + 1 && !clear(of[i]!, of[n]!)) n--; out.push(of[n]!); i = n } return out }
    let taut = pulled(back.map(middle))
    for (let turn = 0; turn < 4; turn++) { const long = metresOf(taut), n = Math.max(2, Math.round(long / (turn % 2 === 0 ? 11 : 7))); taut = pulled(Array.from({ length: n + 1 }, (_, i) => pointAlong(taut, (long * i) / n).at).reverse()) }
    return taut
  }
  return lies.ends.flatMap((to, j) => {
    if (to.to === null) return []
    const far = spread(open, gates[j]!)
    return lies.ends.flatMap((_, i): Walk[] => {
      const pts = i === j || !Number.isFinite(far[gates[i]!]!) ? [] : line(gates[i]!, far), long = metresOf(pts)
      if (pts.length < 2 || long < 30) return []
      const places = Array.from({ length: Math.floor(long / STEP) + 1 }, (_, n) => pointAlong(pts, n * STEP)), on = places.map((_, n) => unit(sub(places[Math.min(places.length - 1, n + 4)]!.at, places[Math.max(0, Math.min(places.length - 5, n))]!.at)))
      // Nobody walks on a string: the same way some steps to the left and to the right of it as well.
      return F.lanes.map((by): Walk => {
        const at = places.map((p, n) => { const q = add(p.at, scale(side(on[n]!), by)); return ends.inside(q) > F.inside ? q : p.at }), xs = at.map((p) => p.x), zs = at.map((p) => p.z)
        return { box: { min: { x: Math.min(...xs), z: Math.min(...zs) }, max: { x: Math.max(...xs), z: Math.max(...zs) } }, at, on, eye: at.map(eyeAt), long, out: i === 0, middle: by === 0 }
      })
    })
  })
}

// ---------------------------------------------------------------- what stands there, and what he has of it

/**
 * How much of a thing one sees by night, 0 to 1 of its height: what stands clear of the ground and the growth before it and behind it, and so before the sky. In this dark a thing 13 m off with a bank behind it is black on black (looked at on
 * the page, 2026-12-27: a scarecrow and nobody saw it).
 */
const CROWN = 2.6
export function shownBy(land: LandLevel): (eye: Vec2 & { readonly y: number }, at: Vec2, tall: number, reach?: number) => { readonly clear: number; readonly open: number } {
  // The ground at its nearest metre: near enough for what hides what, and asked some hundred thousand times a road.
  const g = groundOf(land), { min: low_ } = g.land.bounds, high = (x: number, z: number): number => g.top[Math.max(0, Math.min(g.rows - 1, Math.round(z - low_.z))) * g.cols + Math.max(0, Math.min(g.cols - 1, Math.round(x - low_.x)))]!
  const about = new Map<number, LandStand[]>(), square = (x: number, z: number): number => Math.floor(x / 8) * 1000 + Math.floor(z / 8)
  // What is behind a thing hides its outline, and a tree does that by its crown.
  for (const s of land.stands) if (s.top > 0.8) { const r = Math.max(s.kind === 'tree' ? CROWN : 0, Math.min(s.radius, s.kind === 'mark' ? 2 : 9) + (s.half ?? 0)); for (let x = Math.floor((s.at.x - r) / 8); x <= Math.floor((s.at.x + r) / 8); x++) for (let z = Math.floor((s.at.z - r) / 8); z <= Math.floor((s.at.z + r) / 8); z++) { const q = x * 1000 + z, had = about.get(q); if (had === undefined) about.set(q, [s]); else had.push(s) } }
  return (eye, at, tall, own = 0) => {
    const d = Math.max(0.5, distance(eye, at)), ux = (at.x - eye.x) / d, uz = (at.z - eye.z) / d, foot = high(at.x, at.z), [low, top] = [(foot - eye.y) / d, (foot + tall - eye.y) / d]
    /** The highest that anything stands to the eye at so many metres on. */
    const stands = (m: number, growth: boolean, behind: boolean): number => {
      const x = eye.x + ux * m, z = eye.z + uz * m
      let y = high(x, z)
      if (growth) for (const s of about.get(square(x, z)) ?? []) if (exact.hypot2(s.at.x - x, s.at.z - z) < (behind && s.kind === 'tree' ? CROWN : Math.min(s.radius, s.kind === 'mark' ? 2 : 9) * 0.9) && exact.hypot2(s.at.x - at.x, s.at.z - at.z) > Math.min(s.radius, 2) + 0.3 + own) y = Math.max(y, high(s.at.x, s.at.z) + s.top)
      return (y - eye.y) / m
    }
    let front = low, back = low
    for (let m = 1.5; m < d - own - 0.4; m += 1.8) front = Math.max(front, stands(m, true, false))
    if (front < top) for (let m = d + own + 1.2; m < d + 70; m += m < d + 14 ? 2.4 : 7) back = Math.max(back, stands(m, m < d + 12, true))
    const share = (from: number): number => Math.max(0, Math.min(1, (top - from) / (top - low)))
    return { open: share(front), clear: share(Math.max(front, back)) }
  }
}

function knownOn(land: LandLevel, road: Pick<RoadLevel, 'jeeps' | 'posts' | 'turns' | 'shut'>, finds: readonly { readonly at: Vec2; readonly kind: string }[], huts: readonly Vec2[]): Known[] {
  const H = AT_LIGHTS.heard as Readonly<Record<string, { readonly metres: number }>>
  return [
    ...land.stands.flatMap((s): Known[] => (s.kind === 'place' ? [{ at: s.at, high: WILD_PLACES[s.place!].top, reach: s.radius, ...(s.lamp ? { lit: true as const } : {}) }] : s.kind === 'mark' ? [{ at: s.at, high: 5, reach: s.radius, ...(s.lamp ? { lit: true as const } : {}) }] : [])),
    ...finds.map((f): Known => ({ at: f.at, high: 1.2, reach: 0.5, lit: true, ...(H[f.kind] === undefined ? {} : { heard: H[f.kind]!.metres }) })),
    ...road.jeeps.map((j): Known => ({ at: j.at, high: 1.7, reach: 2, lit: true, heard: 40 })), ...road.posts.map((p): Known => ({ at: p.at, high: 2.4, reach: 0.3 })), ...(road.turns ?? []).map((t): Known => ({ at: t.at, high: 3.5, reach: 1, lit: true })),
    ...(road.shut ?? []).map((g): Known => ({ at: g.at, high: 5, reach: 8 })), ...huts.map((at): Known => ({ at, high: 3, reach: 3, lit: true })),
    ...land.crossings.filter((c) => c.kind === 'deck').map((c): Known => ({ at: scale(add(c.a, c.b), 0.5), high: 0.8, reach: 2 })),
  ]
}

/** Whether he has it in his eye, so far off: by its own light, before the sky, or in what little light his own eyes have. */
export const seesIt = ({ clear, open }: { readonly clear: number; readonly open: number }, metres: number, lit: boolean): boolean => (lit ? open > 0.3 : clear >= F.clearOf || (metres <= F.lights && open > 0.4))

export interface FieldLaid { readonly land: LandLevel; readonly field: FieldLevel }

/** `taken`: what stands on the road already that is no part of its land. `large`: where the road's own large one has its ground. */
export function layField(spec: RoadSpec, lies: Lies, ends: LandEnds, bare: LandLevel, road: Pick<RoadLevel, 'jeeps' | 'posts' | 'turns' | 'shut'>, finds: readonly { readonly at: Vec2; readonly kind: string }[], rounds: readonly Vec2[], huts: readonly Vec2[], taken: readonly Kept[], large: Vec2 | null): FieldLaid {
  const rng = createRng(spec.seed).fork('field'), offRoad = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d)) - ROAD_LIES.half
  const ways = (of: LandLevel, which: (w: LandLevel['ways'][number]) => boolean) => of.ways.filter(which).map((w) => ({ half: w.half, line: w.at.map(([x, z]) => ({ x, z })) }))
  const water = ways(bare, (w) => w.kind === 'stream'), ditches = ways(bare, (w) => w.id.startsWith('ditch')), reach = (s: LandStand): number => s.radius + (s.half ?? 0)
  const stands: LandStand[] = [...bare.stands], mounds = [...bare.mounds], things: FieldThing[] = [], his: HisOutAt[] = [], prints: FieldLevel['prints'][number][] = [], set: { readonly at: Vec2; readonly radius: number }[] = []
  let land = bare, ground = groundOf(land)
  const high = (p: Vec2): number => surfaceAt(ground, p.x, p.z)
  /** What grows there by itself makes way for what was set there: a gate in its fence finds no fifteen metres without a fern. */
  const wild = (s: LandStand): boolean => /^(over|beside):/.test(s.id) && s.kind !== 'tree' && s.look === undefined
  /** How much room there is about a place, of what stays as it is: the land's end, the roads, the water, the ditches, what stands on the road already. Asked again and again of the same places. */
  const known_ = new Map<number, number>(), spots = [...finds.map((f) => f.at), ...rounds], lamps = bare.lamps.map((l) => l.at)
  const room = (p: Vec2): number => {
    const key = Math.round(p.x * 8) * 100_003 + Math.round(p.z * 8), had_ = known_.get(key)
    if (had_ !== undefined) return had_
    let least = ends.inside(p) - F.clear.end
    const no = (n: number): boolean => { least = Math.min(least, n); return least <= 0 }
    void (no(least) || taken.some((k) => no(distance(k.at, p) - k.radius)) || spots.some((q) => no(distance(q, p) - 4)) || lamps.some((q) => no(distance(q, p) - 1)) || no(offRoad(p) - F.clear.road) || ditches.some((w) => no(offLine(w.line, p).d - w.half - F.clear.ditch)) || water.some((w) => no(offLine(w.line, p).d - w.half - F.clear.river)))
    known_.set(key, least)
    return least
  }
  const free = (p: Vec2, r: number, clears = false): boolean => set.every((s) => distance(s.at, p) > s.radius + r + 3) && room(p) > r && stands.every((s) => (clears && wild(s)) || Math.abs(s.at.x - p.x) > 12 || distance(s.at, p) > reach(s) + r + F.clear.stand)

  // ---- what he has of a thing on a walk: how far along it he first hears it, and first sees it
  const walks = walksOf(lies, ends, (p) => high(p) + PLAYER.eyeHeight)
  let shown = shownBy(land)
  const sees = (w: Walk, i: number, k: Known): boolean => {
    const [p, on] = [w.at[i]!, w.on[i]!], d = distance(k.at, p), near = d - k.reach <= F.seen
    if (!near && (k.high < F.tall || d > F.sky)) return false
    if (d > 3 + k.reach && ((k.at.x - p.x) * on.x + (k.at.z - p.z) * on.z) / d < F.within) return false
    for (let m = 6; m < d - k.reach - 2; m += 6) if (ends.inside({ x: p.x + ((k.at.x - p.x) * m) / d, z: p.z + ((k.at.z - p.z) * m) / d }) < -0.5) return false
    return seesIt(shown({ x: p.x, z: p.z, y: w.eye[i]! }, k.at, k.high, Math.min(k.reach, 3)), d - k.reach, k.lit === true)
  }
  const momentsOf = (w: Walk, k: Known): number[] => {
    const out: number[] = [], far = Math.max(F.sky, k.heard ?? 0) + k.reach
    if (k.at.x < w.box.min.x - far || k.at.x > w.box.max.x + far || k.at.z < w.box.min.z - far || k.at.z > w.box.max.z + far) return out
    let heard = k.heard === undefined, seen = false
    for (let i = 0; i < w.at.length && !(heard && seen); i++) {
      const p = w.at[i]!, dx = p.x - k.at.x, dz = p.z - k.at.z, d = Math.sqrt(dx * dx + dz * dz)
      // As many places on as he would need to come within reach of it.
      if (d > far) { i += Math.max(0, Math.floor((d - far) / STEP) - 1); continue }
      if (!heard && d <= k.heard!) { heard = true; out.push(i * STEP) }
      if (!seen && sees(w, i, k)) { seen = true; out.push(i * STEP) }
    }
    return out
  }
  const known = knownOn(bare, road, finds, huts), river = offLine
  /** By walk: where on it he has something new, from its beginning to where the next gate's own lamps are. */
  const had: number[][] = walks.map((w) => [0, w.long - F.seen + 14, ...known.flatMap((k) => momentsOf(w, k)), ...w.at.flatMap((p, i) => (i > 0 && river(lies.river, p).d < 9 && river(lies.river, w.at[i - 1]!).d >= 9 ? [i * STEP] : []))].filter((s) => s >= 0))
  /** How much of a walk is nothing: its long ways between two things, the longest by far the most. */
  const empty = (at: readonly number[]): number => { const s = [...at].sort((a, b) => a - b); let n = 0; for (let i = 1; i < s.length; i++) n += exact.square(Math.max(0, s[i]! - s[i - 1]! - F.gap * 0.6)); return n }
  const longest = (at: readonly number[]): { readonly from: number; readonly to: number } => { const s = [...at].sort((a, b) => a - b); let best = { from: 0, to: 0 }; for (let i = 1; i < s.length; i++) if (s[i]! - s[i - 1]! > best.to - best.from) best = { from: s[i - 1]!, to: s[i]! }; return best }
  const weight = (w: Walk): number => (w.out ? 3 : 1)
  const gain = (more: (w: Walk) => readonly number[], middle = false): number => walks.reduce((n, w, i) => { if (middle && !w.middle) return n; const m = more(w); return m.length === 0 ? n : n + weight(w) * (empty(had[i]!) - empty([...had[i]!, ...m])) }, 0)
  const take = (more: (w: Walk) => readonly number[]): void => walks.forEach((w, i) => had[i]!.push(...more(w)))
  /** The places along the longest empty ways of all the walks, the emptiest first. */
  const along = (from = 0): { readonly w: Walk; readonly s: number }[] => walks.map((w, i) => ({ w, gap: longest(had[i]!) })).filter(({ gap }) => gap.to - gap.from > F.gap).sort((a, b) => weight(b.w) * (b.gap.to - b.gap.from) - weight(a.w) * (a.gap.to - a.gap.from))
    .slice(from, from + F.looks).flatMap(({ w, gap }) => { const out: { w: Walk; s: number }[] = []; for (let s = gap.from + 12; s < gap.to + 16 && s < w.long - 10; s += F.every) out.push({ w, s }); return out })
  const at = (w: Walk, s: number): { readonly p: Vec2; readonly on: Vec2 } => { const i = Math.max(0, Math.min(w.at.length - 1, Math.round(s / STEP))); return { p: w.at[i]!, on: w.on[i]! } }

  let top: Vec2 | null = null
  // ---- the lie of the land first, for all else stands on it: a hollow one goes down into and loses the letters, a rise from which the fires stand in a row
  for (const shape of [F.hollow, F.rise]) {
    const r = shape.radius, whole = (p: Vec2): boolean => ends.inside(p) > r * 0.75 && offRoad(p) > r * 0.8 && water.every((w) => offLine(w.line, p).d > w.half + r * 0.8) && ditches.every((w) => offLine(w.line, p).d > r * 0.7) && taken.every((k) => distance(k.at, p) > k.radius + r * 0.8)
      && mounds.every((m) => distance(m.at, p) > m.radius + r) && stands.every((s) => (s.kind !== 'place' && s.kind !== 'mark') || distance(s.at, p) > s.radius + r * 0.9) && [...finds.map((f) => f.at), ...huts].every((q) => distance(q, p) > r)
    const over = (p: Vec2) => (w: Walk): number[] => { const i = w.at.findIndex((q) => distance(q, p) < r * 0.55); return i < 0 ? [] : [Math.max(0, i * STEP - 3), i * STEP + r] }
    const best = along().filter(({ w }) => w.out).map(({ w, s }) => at(w, s).p).filter(whole).map((p) => ({ p, n: gain(over(p)) })).reduce<{ p: Vec2; n: number } | null>((a, b) => (b.n > (a?.n ?? 0) ? b : a), null)
    if (best === null) continue
    mounds.push({ at: best.p, radius: r, rise: shape.rise })
    if (shape === F.rise) top = best.p
    take(over(best.p))
  }
  land = { ...bare, mounds }
  ground = groundOf(land)
  shown = shownBy(land)
  walks.forEach((w) => w.at.forEach((p, i) => { (w.eye as number[])[i] = high(p) + PLAYER.eyeHeight }))

  /** Whether a thing's foot fits there, turned that way: free round it, and level. A long one is asked for along its own bodies. */
  const feetOf = (p: Vec2, facing: number, radius: number, bodies: readonly FieldBody[]): readonly Vec2[] => {
    const [c, s] = [exact.cos(facing), exact.sin(facing)], put = ([x, z]: readonly [number, number]): Vec2 => ({ x: p.x + x * c + z * s, z: p.z - x * s + z * c })
    return radius < 3 ? [p] : bodies.flatMap((b): Vec2[] => { if ('at' in b) return [put(b.at)]; const n = Math.ceil(Math.abs(b.b[0] - b.a[0]) / 1.8); return Array.from({ length: n + 1 }, (_, i) => put([b.a[0] + ((b.b[0] - b.a[0]) * i) / n, 0])) })
  }
  const fits = (p: Vec2, facing: number, radius: number, bodies: readonly FieldBody[], clears = radius >= 3, level: number = F.level): boolean => {
    const feet = feetOf(p, facing, radius, bodies)
    if (!feet.every((q) => free(q, radius < 3 ? radius : 0.9, clears))) return false
    const ys = [...feet, ...(radius < 3 ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ x: p.x + x! * radius * 0.8, z: p.z + z! * radius * 0.8 })) : [])].map(high)
    return Math.max(...ys) - Math.min(...ys) < level
  }
  /** It is set there, and what grew in its place is gone. */
  const clearFor = (feet: readonly Vec2[], r: number): void => { for (let i = stands.length - 1; i >= 0; i--) if (wild(stands[i]!) && feet.some((q) => distance(stands[i]!.at, q) <= reach(stands[i]!) + r + F.clear.stand)) stands.splice(i, 1) }
  const lay = (kind: FieldKind, p: Vec2, facing: number): void => {
    const make = FIELD_MAKES[kind]
    clearFor(feetOf(p, facing, make.radius, make.bodies), make.radius < 3 ? make.radius : 0.9)
    things.push({ kind, at: p, facing })
    set.push({ at: p, radius: make.radius })
  }
  /** Whether it stands before the sky for a while as he comes to it on that walk, some twenty metres to eight from it, and not only as he is on it. */
  const reads = (w: Walk, s: number, k: Known, least: number = F.reads): boolean => {
    let n = 0
    for (let i = Math.max(0, Math.round(s / STEP) - 9); i <= Math.round(s / STEP) + 2 && i < w.at.length; i++) { const p = w.at[i]!, d = distance(p, k.at) - k.reach; if (d > 6 && d < F.seen && shown({ x: p.x, z: p.z, y: w.eye[i]! }, k.at, k.high, Math.min(k.reach, 3)).clear >= F.clearOf) n++ }
    return n >= least
  }
  /** The best place for one: beside the emptiest ways or across them, where it does the most for all of them. */
  const placeFor = (radius: number, aside: readonly number[], bodies: readonly FieldBody[], as: (p: Vec2) => Known, no: (p: Vec2, w: Walk) => boolean = () => false, level?: number): { readonly at: Vec2; readonly facing: number; readonly w: Walk; readonly s: number; readonly k: Known } | null => {
    const hand = rng.next() < 0.5 ? 1 : -1, turn = (rng.next() - 0.5) * 0.7, long = aside[0] === 0
    for (let n = 0; n < walks.length; n += F.looks) {
    const all = along(n).flatMap(({ w, s }) => aside.flatMap((m) => (m === 0 ? [0] : [m * hand, -m * hand])).flatMap((off) => {
        const { p, on } = at(w, s), q = add(p, scale(side(on), off))
        if (ends.inside(q) < F.clear.end + 1 || no(q, w)) return []
        const to = long ? scale(on, -1) : unit(add(scale(on, -0.8), scale(side(on), -Math.sign(off)))), k = as(q)
        return [{ at: q, facing: exact.atan2(to.x, to.z) + (long ? 0 : turn), w, s, k, n: gain((v) => momentsOf(v, k), true) }]
      }))
      // Of two as good the first; the ground is asked last, for that is dear.
      // The likeliest by the straight walks alone, and of those the best by every lane of them.
      const some: (typeof all)[number][] = []
      for (const x of all.filter((q) => q.n > 0).sort((a, b) => b.n - a.n)) if (some.length < F.tries && reads(x.w, x.s, x.k) && fits(x.at, x.facing, radius, bodies, undefined, level)) some.push(x)
      const best = some.map((x) => ({ ...x, n: gain((v) => momentsOf(v, x.k)) })).sort((a, b) => b.n - a.n)[0]
      if (best !== undefined) return best
    }
    return null
  }

  /** Every place beside the walks, or across them, that `there` allows, the best for all of them first: for what has to stand somewhere, whether his way is empty there or not. `worth`: what a walk counts for that goes by it. */
  const besideWays = (aside: readonly number[], as: (p: Vec2) => Known, there: (w: Walk, s: number, p: Vec2) => boolean, worth: (w: Walk) => number) => walks.filter((w) => w.middle)
    .flatMap((w) => w.at.flatMap((q, i) => (i % 4 !== 0 ? [] : aside.flatMap((m) => (m === 0 ? [0] : [m, -m])).map((off) => ({ w, s: i * STEP, off, on: w.on[i]!, p: add(q, scale(side(w.on[i]!), off)) })))))
    .filter(({ w, s, p }) => ends.inside(p) > F.clear.end + 1 && there(w, s, p)).map((x) => { const k = as(x.p); return { ...x, k, n: walks.reduce((n, v, i) => { if (!v.middle) return n; const m = momentsOf(v, k); return m.length === 0 ? n : n + weight(v) * (empty(had[i]!) - empty([...had[i]!, ...m])) + worth(v) }, 0) } }).sort((a, b) => b.n - a.n)
  // ---- his own that is out: by a tree, alone (beside it as he comes: before its crown it is black on black), and the track it came by over his way
  // On a way out of the gate he comes from, and the second on one that does not go by the first.
  const met = new Set<Walk>()
  for (const one of (spec.field?.his ?? []).slice(0, F.his.most + (spec.field?.his[0]?.saddled === true ? 1 : 0))) {
    const all = besideWays(F.his.aside, (p) => ({ at: p, high: 2.4, reach: 1.5 }), (w, s, p) => w.out && !met.has(w) && s > w.long * F.his.from && s < w.long * F.his.to && (large === null || distance(p, large) > 60) && his.every((h) => distance(h.at, p) > 110), (v) => (v.out && !met.has(v) ? F.his.met : 0))
    const its = all.find((x) => reads(x.w, x.s, x.k) && fits(x.p, 0, F.his.radius, [], true, F.his.level))
    if (its === undefined) continue
    clearFor([its.p], F.his.radius)
    const spot = { at: its.p, k: its.k }, { w, s } = its, from = at(w, Math.max(0, s - 24)), away = unit(sub(spot.at, at(w, s).p)), tree = add(spot.at, add(scale(away, 5), scale(at(w, s).on, 1.2))), way = [add(from.p, scale(away, -9)), add(from.p, scale(away, 3)), add(spot.at, scale(unit(sub(from.p, spot.at)), 3.4))]
    his.push({ ...one, at: spot.at, facing: exact.atan2(away.x * 0.4 + at(w, s).on.x, away.z * 0.4 + at(w, s).on.z), ...(one.saddled !== true && his.length % 2 === 0 ? { along: true as const } : {}) })
    stands.push({ id: `field:tree:${his.length}`, at: tree, ...standOf('tree', 0.75, rng.next() * 6) })
    set.push({ at: spot.at, radius: F.his.radius })
    for (const v of walks) if (momentsOf(v, spot.k).length > 0) met.add(v)
    trail(way, 'heavy')
    const trod: Known = { at: from.p, high: 0.1, reach: 13 }
    take((v) => [...momentsOf(v, spot.k), ...(v === w ? momentsOf(v, trod) : [])])
  }
  // Where none of his is out, those of whoever hunts here, over his way from one side to the other.
  if (his.length === 0) {
    const best = along().map(({ w, s }) => ({ ...at(w, s), w })).filter(({ p }) => free(p, 1.2)).map((x) => ({ ...x, k: { at: x.p, high: 0.1, reach: 13 } as Known })).map((x) => ({ ...x, n: gain((v) => (v === x.w ? momentsOf(v, x.k) : [])) })).reduce<{ p: Vec2; on: Vec2; w: Walk; k: Known; n: number } | null>((a, b) => (b.n > (a?.n ?? 0) ? b : a), null)
    if (best !== null) { const over = unit(add(side(best.on), scale(best.on, 0.4))); trail([add(best.p, scale(over, -11)), best.p, add(best.p, scale(over, 11))], 'raptor'); take((v) => (v === best.w ? momentsOf(v, best.k) : [])) }
  }
  function trail(line: readonly Vec2[], of: 'heavy' | 'raptor'): void {
    const step = of === 'heavy' ? F.tracks.step : F.tracks.step * 0.62, long = metresOf(line)
    for (let s = 0, i = 0; s < long && i < F.tracks.n * 2; s += step, i++) {
      const { at: p, along: on } = pointAlong(line, s), q = add(p, scale(side(on), (i % 2 === 0 ? 1 : -1) * F.tracks.aside * (of === 'heavy' ? 1 : 0.35)))
      if (stands.every((t) => distance(t.at, q) > reach(t) + 0.2) && water.every((w) => offLine(w.line, q).d > w.half + 1) && ends.inside(q) > 1) prints.push({ at: q, facing: exact.atan2(on.x, on.z), of })
    }
  }

  // ---- on the rise a bench, a little aside of its top, turned to where the fires are
  if (top !== null) {
    const { p, on } = walks.filter((w) => w.out).flatMap((w) => w.at.map((p, i) => ({ p, on: w.on[i]! }))).reduce((a, b) => (distance(b.p, top!) < distance(a.p, top!) ? b : a)), make = FIELD_MAKES.bench
    const spot = [1, -1].flatMap((h) => [2.6, 3.6, 4.8].map((m) => add(p, scale(side(on), m * h)))).find((q) => fits(q, exact.atan2(on.x, on.z), make.radius, []))
    if (spot !== undefined) { lay('bench', spot, exact.atan2(on.x, on.z)); take((v) => momentsOf(v, { at: spot, high: make.high, reach: 1 })) }
  }

  // ---- the things: before each gate what belongs there, then what was left, as the night deals it: each once, and another of a kind only far from the first and on no walk that goes by it
  const put = (kind: FieldKind, no: (p: Vec2, w: Walk) => boolean): Known | null => {
    const make = FIELD_MAKES[kind], spot = placeFor(make.radius, make.aside, make.bodies, (p) => ({ at: p, high: make.high, reach: Math.min(2, make.radius), ...(make.sound === undefined ? {} : { heard: make.sound.metres }) }), no, make.level)
    if (spot === null) return null
    lay(kind, spot.at, spot.facing)
    take((v) => momentsOf(v, spot.k))
    return spot.k
  }
  // It stands there whether the walk is empty there or not: of the places where it is seen well the one that does the most.
  for (const e of lies.ends) {
    const area = e.to ?? spec.from
    if (area === 'town') continue
    const kind = FIELD_HOME[kindOf(area)], make = FIELD_MAKES[kind], as = (p: Vec2): Known => ({ at: p, high: make.high, reach: Math.min(2, make.radius), ...(make.sound === undefined ? {} : { heard: make.sound.metres }) })
    const all = besideWays(make.aside, as, (_w, _s, p) => distance(p, e.at) > F.home[0] && distance(p, e.at) < F.home[1], (v) => weight(v) * F.known)
    const turned = (x: (typeof all)[number]): number => { const to = make.aside[0] === 0 ? scale(x.on, -1) : unit(add(scale(x.on, -0.8), scale(side(x.on), -Math.sign(x.off)))); return exact.atan2(to.x, to.z) }
    // Where nowhere is as good as it should be, the best there is: it is what the land there is known by.
    const spot = [F.reads, 1, 0].reduce<(typeof all)[number] | undefined>((had_, least) => had_ ?? all.find((x) => reads(x.w, x.s, x.k, least) && fits(x.p, turned(x), make.radius, make.bodies, true, make.level)), undefined)
    if (spot === undefined) continue
    lay(kind, spot.p, turned(spot))
    take((v) => momentsOf(v, spot.k))
  }
  const deck = fieldFor(spec), most = F.each * walks.filter((w) => w.out).length + F.more, by = new Map<FieldKind, Known[]>()
  for (let round = 0; round < F.rounds; round++) for (const kind of deck) {
    if (things.length >= most) break
    const had_ = by.get(kind) ?? [], k = put(kind, (p, w) => had_.some((q) => distance(q.at, p) < F.again || momentsOf(w, q).length > 0))
    if (k !== null) by.set(kind, [...had_, k])
  }
  // What hunts goes round his own: no round stops by it.
  return { land: { ...land, stands, stops: land.stops.filter((s) => his.every((h) => distance(h.at, s.at) > F.his.shuns)) }, field: { things, his, prints } }
}

/** What of the things stops a body, as it is drawn; an eye by a hay rick alone, for one sees over the others or round them; and one gets over what is no higher than his waist. */
export function fieldBodies(land: LandLevel, field: FieldLevel): Collider[] {
  const g = groundOf(land)
  return field.things.flatMap((t, i) => FIELD_MAKES[t.kind].bodies.map((b, k): Collider => {
    const [c, s] = [exact.cos(t.facing), exact.sin(t.facing)], put = ([x, z]: readonly [number, number]): Vec2 => ({ x: t.at.x + x * c + z * s, z: t.at.z - x * s + z * c })
    const shape: Collider['shape'] = 'at' in b ? { kind: 'circle', center: put(b.at), radius: b.radius } : { kind: 'wall', a: put(b.a), b: put(b.b), thickness: b.thick }, ends = 'at' in b ? [put(b.at)] : [put(b.a), put(b.b)], foot = ends.map((p) => surfaceAt(g, p.x, p.z))
    return { id: `field:${i}:${k}`, shape, blocksMove: true, blocksSight: 'at' in b && b.radius > 1, band: { from: Math.min(...foot) - 0.5, to: Math.max(...foot) + b.high } }
  }))
}

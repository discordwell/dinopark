/**
 * The land (src/contract/land.ts) as a picture: cut from the same grids the rules walk on (src/core/land/ground.ts), so a foot
 * stands where the eye says it does. A patch every PATCH metres: the turf and its banks, the paving, the gravel and mud of the
 * cuts, a coursed stone wall with its coping along every edge, the water; and what stands on it (landPieces.ts too): boulders,
 * bales, crates, hedges, the footbridges, the culverts, the steps. A whole park is laid, and only the patches near the eye are
 * made (`follow`): those at once when it is put down, then one at a time well before it could see them. Drawn with the
 * look's stock, so the night lights and inks it as it does its own assets. The day draws banks of its own (builder/dayRelief.ts).
 */
import * as T from 'three'
import { Cut, lookStock, random, tile, type V } from '../../assets/looks/brochure/index.ts'
import type { LandCrossing, LandLevel, LandRun, LandStand, LandWay } from '../../contract/land.ts'
import type { SceneryView } from '../../contract/view.ts'
import { ROAD_LAMPS } from '../../core/data/journey.ts'
import { LAND } from '../../core/data/land.ts'
import { lampedAs } from '../../core/journey/roadside.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { alongWay, bollardOn, goesUp, groundOf, intoTheCut, noise, openBrink, pavedAt, railsOf, sampleAt, sidesOf, surfaceAt, trestlesOf, upLampOf, type Ground } from '../../core/land/ground.ts'
import { BALE, bedsOf, coursesOf, rockMake } from '../../core/land/bodies.ts'
import { standLies } from '../../core/land/rests.ts'
import { log } from './landLog.ts'
import { ROAD_BODY, roadside } from '../../assets/looks/brochure/roadside/index.ts'
import { hand as wild } from '../../assets/looks/brochure/wild/index.ts'
import { chute, crates, feed, hedge, mark, rubble, slabs, slip } from './landPieces.ts'

/** The side of one patch, metres: the view takes in or leaves out whole patches. */
const PATCH = 24

/** The inks. */
const INK = {
  turf: '#ffffff',
  paving: '#fff5d5',
  kerb: '#da8856',
  earth: '#93724c',
  mud: '#7d6748',
  gravel: '#b3ac9a',
  bed: '#5a5a48',
  rock: ['#a08a6c', '#8c775c', '#b59d7a', '#7b6a55'],
  boulder: ['#7f857d', '#6c726c', '#979c92', '#5e645f'],
  moss: '#5f7a45',
  wall: ['#9c8f7a', '#8a7e6b', '#a89a83', '#94876f'],
  coping: '#d8cbb0',
  painted: '#f6f1dd',
  tarred: '#4a473f',
  stone: '#9a937d',
  rail: '#ffe58a',
  timber: ['#8a6440', '#76532f', '#9a7450'],
  bale: ['#d3ae5c', '#c39d4c', '#dfbd70'],
  tin: '#7f9a94',
  water: '#2f6d74',
} as const

/** A corner of a piece of ground: place, how far out of the cut, out of each surface, and both layers' heights. */
type Corner = readonly [x: number, z: number, out: number, pave: number, earth: number, gravel: number, bed: number, top: number, floor: number]
const OUT = 2
const PAVE = 3
const EARTH = 4
const GRAVEL = 5
const BED = 6
const TOP = 7
const FLOOR = 8

const mix = (a: Corner, b: Corner, t: number): Corner => a.map((v, i) => v + (b[i]! - v) * t) as unknown as Corner

/** A convex piece of ground split where a field is 0: the part under it and the part over it. */
function split(piece: readonly Corner[], field: number | ((c: Corner) => number)): [Corner[], Corner[]] {
  const of = typeof field === 'number' ? (c: Corner): number => c[field]! : field
  const under: Corner[] = []
  const over: Corner[] = []
  piece.forEach((a, i) => {
    const b = piece[(i + 1) % piece.length]!
    const [va, vb] = [of(a), of(b)]
    const inA = va < 0
    ;(inA ? under : over).push(a)
    if (inA !== vb < 0) {
      const c = mix(a, b, va / (va - vb))
      under.push(c)
      over.push(c)
    }
  })
  return [under.length > 2 ? under : [], over.length > 2 ? over : []]
}

/** The half width of a shaft's hole in the ground: between its well and the foot of its hatch's rim (keeper.shaft 1.02, zone.hatch 1.08). */
const WELL = { radius: 1.04, sides: 12 } as const

/** What of a piece of ground lies outside a shaft's mouth. */
function roundWell(piece: readonly Corner[], w: { readonly x: number; readonly z: number }): readonly (readonly Corner[])[] {
  const out: (readonly Corner[])[] = []
  let inside = piece
  for (let k = 0; k < WELL.sides && inside.length > 0; k++) {
    const a = (k / WELL.sides) * 2 * Math.PI
    const [nx, nz] = [Math.sin(a), Math.cos(a)]
    const [under, over] = split(inside, (c) => (c[0] - w.x) * nx + (c[1] - w.z) * nz - WELL.radius)
    if (over.length > 0) out.push(over)
    inside = under
  }
  return out
}

/** Patches nearer the eye than this are made (the night's fog ends at 34 m); past `gone` they are let go. */
const NEAR = { made: 62, gone: 130 } as const
/** A tall mark is lost in the lit air by here (tile.wicket). */
const MARK_SEEN = 57
/** The far land: a square of it, metres; how far it lies under the ground it stands for, by which the near ground covers it; no piece where the land lies lower than this, for a ray that runs down meets the ground there without one (illumination.ts `air`). */
const FAR_LAND = { every: 12, under: 0.3, from: 0.5 } as const
/** The milliseconds of a frame given to cutting the next patch: at a run it is whole thirty metres before it can be seen. */
const CUT_MS = 2

export interface LandPicture {
  readonly group: T.Group
  /** Called each frame with the eye's place: cuts a little at the nearest patch still missing, or, at `once`, makes every one within reach. `sees`: what is farther from it is not drawn (NIGHT_PRINT.drawMetres). */
  follow(x: number, z: number, once?: boolean, sees?: number): void
  dispose(): void
}

/** R350: what a corner lays on the ground, at a place of it; null: the ground's own. `at`: whether it lays anything there. */
export interface CornerGround {
  at(x: number, z: number): boolean
  stone(x: number, z: number): string | null
  /** The earth beside the paving, `out` metres from its edge, and down in the pen. */
  verge(x: number, z: number, out: number): string | null
  floor(x: number, z: number): string | null
}

export function createLand(land: Ground['land'], wells: SceneryView['wells'] = [], corners: CornerGround | null = null): LandPicture {
  const g = groundOf(land)
  const press = lookStock('breach')
  const group = new T.Group()
  group.name = 'look.land'
  const { min } = land.bounds
  const n = Math.round(PATCH / LAND.step)
  const cols = Math.ceil((g.cols - 1) / n)
  const rows = Math.ceil((g.rows - 1) / n)
  const fields = surfaceFields(g)
  // What stands on each patch, once: a thing belongs to the patch its middle lies in.
  const on = Array.from({ length: cols * rows }, (): ((m: Cut) => void)[] => [])
  const put = (x: number, z: number, draw: (m: Cut) => void): void => {
    const [i, j] = [Math.floor((x - min.x) / PATCH), Math.floor((z - min.z) / PATCH)]
    if (i >= 0 && j >= 0 && i < cols && j < rows) on[j * cols + i]!.push(draw)
  }
  for (const e of g.edges) put((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2, (m) => wall(m, g, e))
  // The tall marks are seen past the fog, each by itself: in a patch one came into the picture with the whole of its patch.
  const alone = (s: LandStand): boolean => s.kind === 'mark' || s.kind === 'place', marks = land.stands.filter(alone), tall = new Map<LandStand, T.Mesh>()
  for (const s of land.stands) if (!alone(s)) put(s.at.x, s.at.z, (m) => stand(m, g, s))
  const far = farLand(g, press)
  if (far !== null) group.add(far)
  // Made the first time somebody is high enough to see it.
  let whole: T.Mesh | null = null
  for (const l of land.lamps) if (l.look !== undefined) put(l.at.x, l.at.z, (m) => m.at([l.at.x, surfaceAt(g, l.at.x, l.at.z) - 1.7, l.at.z], l.along ?? 0, () => roadside.draw(m, l.look!.of, 'lamp', Math.round(l.at.x * 7) % 997), LAMP_SIGN))
  for (const s of land.stakes ?? []) put(s.at.x, s.at.z, (m) => stake(m, surfaceAt(g, s.at.x, s.at.z), s))
  for (const c of land.crossings) put((c.a.x + c.b.x) / 2, (c.a.z + c.b.z) / 2, (m) => (c.kind === 'deck' ? footbridge(m, g, c) : culvert(m, c)))
  for (const r of land.runs) put((r.a.x + r.b.x) / 2, (r.a.z + r.b.z) / 2, (m) => run(m, g, r))
  for (const r of land.ramps) if (r.fallen === true) put(r.head[0], r.head[1], (m) => {
    const [dx, dz] = [r.foot[0] - r.head[0], r.foot[1] - r.head[1]]
    m.at([r.head[0], r.head[2], r.head[1]], Math.atan2(dx, dz), () => rubble(m, r.half, Math.hypot(dx, dz), r.head[2] - r.foot[2], Math.round(r.head[0])))
  })
  for (const o of land.outs ?? []) put(o.post.x, o.post.z, (m) => upLamp(m, g, o, Math.atan2(o.glass.x - o.post.x, o.glass.z - o.post.z)))
  for (const w of land.ways) {
    // Water and steps by the length, so a river's patches are drawn as they come into view.
    if (w.kind === 'stream') for (let k = 0; k + 1 < w.at.length; k++) put(w.at[k]![0], w.at[k]![1], (m) => water(m, w, k))
    if (w.kind === 'steps') put(w.at[0]![0], w.at[0]![1], (m) => steps(m, w))
    if (goesUp(w)) put(w.at[1]![0], w.at[1]![1], (m) => railed(m, g, w))
  }
  /** Whether two metres square of ground is as good drawn whole: one kind of ground, and so near a plane that its neighbours' edges meet it. */
  const kinds = [g.out, fields.pave, fields.earth, fields.gravel, fields.bed]
  const whole2 = (i: number, j: number): boolean => {
    if (i + 2 >= g.cols || j + 2 >= g.rows) return false
    const k = j * g.cols + i
    const at = [k, k + 1, k + 2, k + g.cols, k + g.cols + 1, k + g.cols + 2, k + 2 * g.cols, k + 2 * g.cols + 1, k + 2 * g.cols + 2]
    for (const f of kinds) for (const q of at) if (f[q]! < 0 !== f[k]! < 0) return false
    const h = g.out[k]! < 0 ? g.floor : g.top
    const [a, b, c, d] = [h[at[0]!]!, h[at[2]!]!, h[at[6]!]!, h[at[8]!]!]
    const off = Math.max(Math.abs(h[at[1]!]! - (a + b) / 2), Math.abs(h[at[3]!]! - (a + c) / 2), Math.abs(h[at[5]!]! - (b + d) / 2), Math.abs(h[at[7]!]! - (c + d) / 2))
    return off < 0.025 && Math.abs(h[at[4]!]! - (a + b + c + d) / 4) < 0.05
  }
  const made = new Map<number, T.Mesh>()
  /** The patch being cut, a strip at a time (`strips`: how many are cut), so that no frame of the walk waits for a whole one. */
  let cutting: { readonly k: number; readonly m: Cut; strips: number } | null = null
  /** Cuts at patch `k` until `enough` says so. */
  const make = (k: number, enough: () => boolean = () => false): void => {
    if (made.has(k)) return
    const [pi, pj] = [k % cols, Math.floor(k / cols)]
    if (cutting?.k !== k) cutting = { k, m: new Cut(press), strips: 0 }
    const { m } = cutting
    const [from, to] = [pj * n, Math.min(g.rows - 1, (pj + 1) * n)]
    for (let j = from + 2 * cutting.strips; j < to; j += 2) {
      for (let i = pi * n; i < Math.min(g.cols - 1, (pi + 1) * n); i += 2) {
        const well = wells.find((w) => Math.abs(w.x - min.x - i - 1) < 1 + WELL.radius && Math.abs(w.z - min.z - j - 1) < 1 + WELL.radius)
        // A corner's stones are a metre each, whatever the ground does.
        const own = corners?.at(min.x + i + 1, min.z + j + 1) === true ? corners : null
        if (own === null && whole2(i, j)) square(m, g, fields, i, j, 2, well)
        else for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) square(m, g, fields, i + di, j + dj, 1, well, own)
      }
      cutting.strips++
      if (enough()) return
    }
    cutting = null
    for (const draw of on[k]!) draw(m)
    const mesh = m.finish(false)
    mesh.name = `patch:land:${pi},${pj}`
    mesh.geometry.computeBoundingSphere()
    made.set(k, mesh)
    group.add(mesh)
  }
  const away = (k: number, x: number, z: number): number => {
    const [x0, z0] = [min.x + (k % cols) * PATCH, min.z + Math.floor(k / cols) * PATCH]
    return Math.hypot(Math.max(x0 - x, 0, x - x0 - PATCH), Math.max(z0 - z, 0, z - z0 - PATCH))
  }
  return {
    group,
    follow(x, z, once = false, sees = NIGHT_PRINT.drawMetres) {
      if (sees > WHOLE_LAND.sees && whole === null) group.add((whole = wholeLand(g, press, fields)))
      if (whole !== null) whole.visible = sees > WHOLE_LAND.sees
      const reach = Math.ceil(NEAR.made / PATCH) + 1
      const [ci, cj] = [Math.floor((x - min.x) / PATCH), Math.floor((z - min.z) / PATCH)]
      const missing: { k: number; d: number }[] = []
      for (let j = Math.max(0, cj - reach); j <= Math.min(rows - 1, cj + reach); j++)
        for (let i = Math.max(0, ci - reach); i <= Math.min(cols - 1, ci + reach); i++) {
          const k = j * cols + i
          const d = away(k, x, z)
          if (d < NEAR.made && !made.has(k)) missing.push({ k, d })
        }
      missing.sort((a, b) => a.d - b.d)
      // The nearest, a little a frame; what the eye could already see, at once (it was carried here: a lost night, a look tool).
      const until = performance.now() + CUT_MS
      if (!once && missing[0] !== undefined && missing[0].d >= 36) make(cutting !== null && missing.some((x) => x.k === cutting!.k) ? cutting.k : missing[0].k, () => performance.now() > until)
      else for (const { k, d } of missing) if (once || d < 36) make(k)
      for (const [k, mesh] of made) {
        const d = away(k, x, z)
        // Past the fog a patch waits, made and not drawn.
        mesh.visible = d < sees
        if (d <= NEAR.gone) continue
        mesh.removeFromParent()
        mesh.geometry.dispose()
        made.delete(k)
      }
      for (const s of marks) {
        const d = Math.hypot(s.at.x - x, s.at.z - z)
        let mesh = tall.get(s)
        if (d > NEAR.gone && mesh !== undefined) {
          mesh.removeFromParent()
          mesh.geometry.dispose()
          tall.delete(s)
        } else if (d < NEAR.made + 8 && mesh === undefined) {
          const m = new Cut(press)
          stand(m, g, s)
          mesh = m.finish(false)
          mesh.name = `patch:mark:${s.look?.of ?? s.of ?? s.place}`
          // It stands past the camera's far plane, where its depth is held (press.ts): the view's own test would drop it there.
          mesh.frustumCulled = false
          tall.set(s, mesh)
          group.add(mesh)
        }
        if (mesh !== undefined) mesh.visible = d < Math.max(sees, MARK_SEEN)
      }
    },
    dispose() {
      group.removeFromParent()
      far?.geometry.dispose()
      for (const mesh of tall.values()) mesh.geometry.dispose()
      for (const mesh of made.values()) mesh.geometry.dispose()
      made.clear()
    },
  }
}

/** The lie of the whole land in large squares, one piece: what of it stands over the level, dark against the lit air past the fog (tile.farland), so that whatever is seen out there has its ground under it. */
function farLand(g: Ground, press: ReturnType<typeof lookStock>): T.Mesh | null {
  const { min, max } = g.land.bounds, E = FAR_LAND.every
  const [cols, rows] = [Math.floor((max.x - min.x) / E), Math.floor((max.z - min.z) / E)]
  // A crest between two corners is not lost: each stands for the ground about it, nearer its highest than its middle.
  const high = Array.from({ length: (cols + 1) * (rows + 1) }, (_, k) => {
    const [x, z] = [min.x + (k % (cols + 1)) * E, min.z + Math.floor(k / (cols + 1)) * E]
    const ys = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].map(([dx, dz]) => surfaceAt(g, x + dx!, z + dz!)), mean = ys.reduce((a, b) => a + b, 0) / 5
    return mean + (Math.max(...ys) - mean) * 0.6 - FAR_LAND.under
  })
  const m = new Cut(press)
  m.surface = tile.farland
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const at = (di: number, dj: number): V => [min.x + (i + di) * E, high[(j + dj) * (cols + 1) + i + di]!, min.z + (j + dj) * E]
    const [a, b, c, d] = [at(0, 0), at(0, 1), at(1, 1), at(1, 0)]
    if (Math.max(a[1], b[1], c[1], d[1]) > FAR_LAND.from) m.quad(INK.turf, a, b, c, d)
  }
  if (m.vertexCount === 0) return null
  const mesh = m.finish(false)
  mesh.name = 'patch:farland'
  mesh.frustumCulled = false
  return mesh
}

/**
 * R402: all of the land in one coarse piece, low ground too, with its walks, its trodden earth and its streams in their inks: what lightning shows from high over it, past the patches that are made. (Seen on the page, 2026-12-27: trees and
 * whoever walked there stood on black.) It lies under the far land as that lies under the near.
 */
function wholeLand(g: Ground, press: ReturnType<typeof lookStock>, fields: ReturnType<typeof surfaceFields>): T.Mesh {
  const { min, max } = g.land.bounds, E = WHOLE_LAND.every, [cols, rows] = [Math.floor((max.x - min.x) / E), Math.floor((max.z - min.z) / E)]
  const high = Array.from({ length: (cols + 1) * (rows + 1) }, (_, k) => surfaceAt(g, min.x + (k % (cols + 1)) * E, min.z + Math.floor(k / (cols + 1)) * E) - WHOLE_LAND.under)
  const m = new Cut(press)
  m.surface = tile.land
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const at = (di: number, dj: number): V => [min.x + (i + di) * E, high[(j + dj) * (cols + 1) + i + di]!, min.z + (j + dj) * E]
    const node = Math.min(g.rows - 1, Math.round(((j + 0.5) * E) / LAND.step)) * g.cols + Math.min(g.cols - 1, Math.round(((i + 0.5) * E) / LAND.step))
    const ink = fields.bed[node]! < 0 ? WHOLE_LAND.water : fields.pave[node]! < 0 ? WHOLE_LAND.walk : fields.gravel[node]! < 0 ? INK.gravel : fields.earth[node]! < 0 ? INK.earth : WHOLE_LAND.turf
    m.quad(ink, at(0, 0), at(0, 1), at(1, 1), at(1, 0))
  }
  const mesh = m.finish(false)
  mesh.name = 'patch:wholeland'
  mesh.frustumCulled = false
  mesh.visible = false
  return mesh
}
/**
 * A square of it, metres, fine enough for a walk; how far it lies under the ground; from how far he sees on it is drawn; and its inks: wet grass as the near ground has it by that light, a walk paler, water palest. (On the lawn's own
 * surface it was black past 85 m, for that one goes over into the dark there.)
 */
const WHOLE_LAND = { every: 8, under: 0.45, sees: 75, turf: '#7d8f80', walk: '#b9b6a4', water: '#c3dbe0' } as const

/** Metres out of each kind of ground at every node: paving, trodden earth, gravel, the streams' beds. */
function surfaceFields(g: Ground): { readonly pave: Float32Array; readonly earth: Float32Array; readonly gravel: Float32Array; readonly bed: Float32Array } {
  const make = (): Float32Array => new Float32Array(g.cols * g.rows).fill(9)
  const fields = { pave: make(), earth: make(), gravel: make(), bed: make() }
  const { min } = g.land.bounds
  for (const w of g.land.ways) {
    if (w.bare === true) continue
    const field = w.kind === 'walk' ? fields.pave : w.kind === 'track' ? fields.earth : w.kind === 'stream' ? fields.bed : fields.gravel
    const reach = w.half + 3
    const xs = w.at.map((p) => p[0])
    const zs = w.at.map((p) => p[1])
    const [i0, i1] = [Math.max(0, Math.floor(Math.min(...xs) - reach - min.x)), Math.min(g.cols - 1, Math.ceil(Math.max(...xs) + reach - min.x))]
    const [j0, j1] = [Math.max(0, Math.floor(Math.min(...zs) - reach - min.z)), Math.min(g.rows - 1, Math.ceil(Math.max(...zs) + reach - min.z))]
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = alongWay(w, min.x + i, min.z + j).d - w.half - (w.kind === 'stream' ? 0.9 : 0)
        const k = j * g.cols + i
        // A trodden edge is ragged.
        field[k] = Math.min(field[k]!, w.kind === 'walk' ? d : d + (noise(i / 2.3, j / 2.3) - 0.5) * 0.7)
      }
  }
  for (const p of g.land.pits) {
    if (p.pen !== undefined) continue
    const [i0, i1, j0, j1] = [p.box.min.x - min.x - 3, p.box.max.x - min.x + 3, p.box.min.z - min.z - 3, p.box.max.z - min.z + 3].map(Math.round) as [number, number, number, number]
    for (let j = Math.max(0, j0); j <= Math.min(g.rows - 1, j1); j++)
      for (let i = Math.max(0, i0); i <= Math.min(g.cols - 1, i1); i++) {
        const [x, z] = [min.x + i, min.z + j]
        const d = Math.max(p.box.min.x - x, x - p.box.max.x, p.box.min.z - z, z - p.box.max.z)
        fields.gravel[j * g.cols + i] = Math.min(fields.gravel[j * g.cols + i]!, d)
      }
  }
  return fields
}

/** One square of ground, `wide` metres of it, cut along the edge and along each surface's own line. */
function square(m: Cut, g: Ground, f: ReturnType<typeof surfaceFields>, i: number, j: number, wide: number, well?: { readonly x: number; readonly z: number }, own: CornerGround | null = null): void {
  const { min } = g.land.bounds
  const corner = (di: number, dj: number): Corner => {
    const k = (j + dj) * g.cols + i + di
    return [min.x + i + di, min.z + j + dj, g.out[k]!, f.pave[k]!, f.earth[k]!, f.gravel[k]!, f.bed[k]!, g.top[k]!, g.floor[k]!]
  }
  // Wound so a face looks up. A square of two metres has the middle of a side with it where the ground bends there: its neighbour of one metre stands on that point,
  // and between the two a black line lay on the ground (seen in the town's street, 2026-12-24).
  const bends = (a: Corner, b: Corner, c: Corner): readonly Corner[] => (Math.abs(b[TOP]! - (a[TOP]! + c[TOP]!) / 2) > 0.004 ? [b] : [])
  const [p, q, r, t] = [corner(0, 0), corner(0, wide), corner(wide, wide), corner(wide, 0)]
  const whole = wide === 1 ? [p, q, r, t] : [p, ...bends(p, corner(0, 1), q), q, ...bends(q, corner(1, 2), r), r, ...bends(r, corner(2, 1), t), t, ...bends(t, corner(1, 0), p)]
  const [cx, cz] = [min.x + i + wide / 2, min.z + j + wide / 2]
  const lay = (piece: readonly Corner[], layer: number, surface: number, ink: string): void => {
    if (piece.length < 3) return
    m.surface = surface
    const at = (c: Corner): V => [c[0], c[layer]!, c[1]]
    for (let k = 2; k < piece.length; k++) m.tri(ink, at(piece[0]!), at(piece[k - 1]!), at(piece[k]!))
  }
  for (const piece of well === undefined ? [whole] : roundWell(whole, well)) {
    const [cut, top] = split(piece, OUT)
    if (top.length > 0) {
      const [paved, rest] = split(top, PAVE)
      const stone = own?.stone(cx, cz) ?? null
      lay(paved, TOP, stone === null ? tile.walk : tile.stone, stone ?? INK.paving)
      const [trod, wild] = split(rest, EARTH)
      lay(trod, TOP, tile.land, INK.earth)
      const [bed, dry] = split(wild, BED)
      lay(bed, TOP, tile.land, INK.bed)
      // The soil is the look's own over all of it (horror/earth.ts): a square of another colour in it is a black tile on a bank.
      const verge = dry.length > 0 ? own?.verge(cx, cz, f.pave[(j * g.cols) + i]!) ?? null : null
      if (dry.length > 0) lay(dry, TOP, verge === null ? tile.lawn : tile.land, verge ?? INK.turf)
    }
    if (cut.length > 0) {
      const [bed, dry] = split(cut, BED)
      lay(bed, FLOOR, tile.land, INK.bed)
      const [road, floor] = split(dry, GRAVEL)
      lay(road, FLOOR, tile.land, INK.gravel)
      lay(floor, FLOOR, tile.land, own?.floor(cx, cz) ?? INK.mud)
    }
  }
}

/** A metre of a cut's wall: courses of stone, no two in one plane, and a pale coping along the top. */
function wall(m: Cut, g: Ground, e: Ground['edges'][number]): void {
  const [ux, uz] = [e.b.x - e.a.x, e.b.z - e.a.z]
  const l = Math.hypot(ux, uz)
  if (l < 1e-3) return
  const { x: nx, z: nz } = intoTheCut(g, e)
  const mid = { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }
  // A culvert's mouth stands open in it.
  const mouth = g.land.crossings.find((c) => c.kind === 'pipe' && across(c, mid) < c.half + 0.25)
  const from = mouth === undefined ? e.low - 0.15 : mouth.lower + LAND.pipeHigh + 0.1
  const r = random(Math.round(mid.x * 71 + mid.z * 1289))
  const course = 0.55
  m.surface = tile.outcrop
  const at = (t: number, y: number, o: number): V => [e.a.x + ux * t + nx * o, y, e.a.z + uz * t + nz * o]
  const face = (ink: string, y0: number, y1: number, o: number, lean = 0): void => {
    // Seen from the cut: wound toward it whichever way the line runs.
    const quad: [V, V, V, V] = [at(-0.02, y0, o), at(1.02, y0, o), at(1.02, y1, o + lean), at(-0.02, y1, o + lean)]
    m.quad(ink, ...quad)
  }
  for (let y = from, k = 0; y < e.high - 0.05; y += course, k++) {
    const y1 = Math.min(e.high, y + course)
    const out = 0.05 + 0.07 * ((k + Math.floor(mid.x + mid.z)) % 2) + 0.03 * r()
    face(INK.wall[Math.floor(r() * 4)]!, y + 0.03, y1 - 0.02, out)
    // The dark joint under each course.
    m.quad('#2c2820', at(-0.02, y - 0.02, 0), at(1.02, y - 0.02, 0), at(1.02, y + 0.03, out), at(-0.02, y + 0.03, out))
  }
  // 433, 350 (three players with their nose on a black wall for twenty seconds, outside a pen's gate: "walls unreadable"): a hand's breadth of limewash runs along both walls of a sunk way at a man's hip, as wet as the lip of a
  // drop. It says nothing of where to go: whoever stands before a wall sees that it goes on to either side of him, and where it ends.
  if (e.pen === undefined && mouth === undefined && e.high - e.low > 1.6) {
    m.surface = tile.lip
    m.quad(INK.painted, at(-0.02, e.low + 1.04, 0.17), at(1.02, e.low + 1.04, 0.17), at(1.02, e.low + 1.15, 0.17), at(-0.02, e.low + 1.15, 0.17))
  }
  // The earth behind the stones, on the line itself, where one metre's end is the next one's beginning: at a bend the courses stand
  // proud of it to either side and part, and the sky showed between them (2026-12-23).
  m.surface = tile.land
  m.quad('#4a4234', at(0, from, 0), at(1, from, 0), at(1, e.high, 0), at(0, e.high, 0))
  m.surface = tile.outcrop
  const c = 0.17
  const brink = e.high - e.low > LAND.brink.from && openBrink(g.land, mid, e.pen)
  const [i, o] = [brink ? -0.5 : -0.34, 0.16]
  // 599 (far-11: three falls in a night into the keepers' lanes, "went past the stairs in the dark, held by an edge"): it lay flat, and from four steps off, against the black of the far wall, there was nothing to see. So where nothing
  // else stands between a foot and the drop it stands up from the ground a hand high, its face to whoever comes, and is pale all along.
  const top = e.high + (brink ? LAND.brink.kerb : 0.06)
  // Painted by turns, as a quay's edge is.
  const ink = !brink ? INK.coping : Math.floor(mid.x + mid.z + 0.5) % 2 === 0 ? INK.painted : INK.coping
  if (brink) m.surface = tile.lip
  m.quad(ink, at(-0.02, top - c, o), at(1.02, top - c, o), at(1.02, top, o), at(-0.02, top, o))
  m.quad(ink, at(-0.02, top, o), at(1.02, top, o), at(1.02, top, i), at(-0.02, top, i))
  if (!brink) return
  m.quad(ink, at(1.02, e.high - 0.04, i), at(-0.02, e.high - 0.04, i), at(-0.02, top, i), at(1.02, top, i))
  const post = bollardOn(g.land, e, () => ({ x: nx, z: nz }))
  if (post === null) return
  m.surface = tile.enamel
  const h = LAND.brink.high
  m.at([post.x, top, post.z], Math.atan2(ux, uz), () => {
    m.box(INK.painted, 0, h * 0.5, 0, 0.17, h, 0.17)
    m.box(INK.tarred, 0, h * 0.72, 0, 0.18, h * 0.26, 0.18)
    // What gives a light back, as on the stakes of the island's road, to both sides.
    m.surface = tile.lit
    m.box(INK.painted, 0, h * 0.72, 0, 0.09, h * 0.14, 0.2)
    m.box(INK.painted, 0, h * 0.72, 0, 0.2, h * 0.14, 0.09)
    m.surface = tile.enamel
  })
}

/** A post of the island road's edge: the painted one of a drop's edge, and near its top what gives a light back to whoever comes along the road. */
function stake(m: Cut, y: number, { at, yaw }: NonNullable<LandLevel['stakes']>[number]): void {
  const h = LAND.stake
  m.surface = tile.enamel
  m.at([at.x, y, at.z], yaw, () => {
    m.box(INK.painted, 0, h * 0.5 - 0.1, 0, 0.15, h + 0.2, 0.11)
    m.box(INK.tarred, 0, h * 0.8, 0, 0.16, h * 0.24, 0.12)
    m.surface = tile.lit
    m.box(INK.painted, 0, h * 0.8, 0, 0.07, h * 0.13, 0.135)
    m.surface = tile.enamel
  })
}

const across = (c: LandCrossing, p: { x: number; z: number }): number => {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const t = ((p.x - c.a.x) * ux + (p.z - c.a.z) * uz) / (ux * ux + uz * uz)
  return t < -0.05 || t > 1.05 ? Infinity : Math.hypot(p.x - c.a.x - ux * t, p.z - c.a.z - uz * t)
}

/** One thing of the land's by itself, as it is drawn on its ground: for whoever asks how it stands (tools/play/restsOf.ts). */
export function drawnAlone(land: LandLevel, s: LandStand | LandRun): T.Mesh {
  const m = new Cut(lookStock('breach'))
  if ('a' in s) run(m, groundOf(land), s)
  else stand(m, groundOf(land), s)
  return m.finish(false)
}

/** An area's sign on a lamp's post is drawn so much larger than it was made: at its own size it was lost at thirty paces. */
const LAMP_SIGN = 1.5
/** How far up from its lowest a stand's corners are its foot, which goes down to the ground under it: a boulder's lowest bed lies tilted. */
const FOOT = { rock: 0.5, log: 0.34, other: 0.32 } as const

/** What stands on the ground, with the whole of its foot on it. */
function stand(m: Cut, g: Ground, s: LandStand): void {
  const r = random(Math.round(s.at.x * 97 + s.at.z * 3571))
  if (s.kind === 'tree' || (s.kind === 'bed' && s.look === undefined)) return
  if (s.kind === 'thicket') return thicket(m, g, s, r)
  if (s.kind === 'reeds') return reeds(m, g, s, r)
  const over = (x: number, z: number): number => surfaceAt(g, x, z), y = over(s.at.x, s.at.z), from = m.vertexCount
  upright(m, s, y, r)
  if (s.end !== undefined) paintedEnd(m, s, y)
  // Then it goes over with the slope, and its foot's corners into the ground under each, so that no side of it hangs over a bank.
  const rise = standLies(over, s)
  settle(m, from, over, rise, FOOT[s.kind === 'rock' || s.kind === 'log' ? s.kind : 'other'])
}

/** Lifts every corner drawn since `from` by `rise`, and takes those of its foot down into the ground under them. */
function settle(m: Cut, from: number, over: (x: number, z: number) => number, rise: (x: number, z: number) => number, foot: number): void {
  let low = Infinity
  m.reshape((p) => { low = Math.min(low, p[1]); return p }, from)
  m.reshape(([x, y, z]) => { const on = y + rise(x, z); return [x, y > low + foot ? on : Math.min(on, over(x, z) - 0.06), z] }, from)
}

/** R370: the lamp left burning on a road's tall mark: a storm lantern on a short arm, its panes lit. */
function burning(m: Cut, s: LandStand, y: number): void {
  const name = s.lamp === true ? lampedAs(s) : null
  if (name === null) return
  const [x, high, z] = ROAD_LAMPS[name]
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    m.surface = tile.enamel
    m.box(INK.tarred, x, high + 0.2, z, 0.3, 0.06, 0.3)
    m.box(INK.tarred, x, high - 0.19, z, 0.28, 0.06, 0.28)
    m.beam(INK.tarred, [x, high + 0.24, z], [x, high + 0.42, z - 0.35], 0.05)
    m.surface = tile.interlock
    m.box('#ffd890', x, high, z, 0.2, 0.3, 0.2)
    m.surface = tile.enamel
  })
}

/** The end of what reaches into a walk, painted by turns as a drop's edge is, so that it is seen from some steps off whatever stands behind it. */
function paintedEnd(m: Cut, s: LandStand, y: number): void {
  // Against the end of what is drawn there: slabs are laid unevenly, a trunk is cut off at its half.
  const half = s.half ?? 0, reach = s.kind === 'slab' ? (half + s.radius * 0.8) * 0.94 : s.kind === 'log' ? half + 0.03 : half + s.radius * 0.88
  const [x, d, bands] = [s.end! * reach, s.radius * (s.kind === 'log' ? 0.8 : 0.9), 4], high = Math.min(1.15, s.top * 0.8)
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    for (let k = 0; k < bands; k++) {
      m.surface = k % 2 === 0 ? tile.lip : tile.enamel
      m.box(k % 2 === 0 ? INK.painted : INK.tarred, x, 0.32 + ((k + 0.5) * (high - 0.2)) / bands, 0, 0.16, (high - 0.2) / bands, 2 * d)
    }
  })
}

function upright(m: Cut, s: LandStand, y: number, r: () => number): void {
  const seed = Math.floor(r() * 997)
  if (s.look !== undefined && s.look.piece !== 'lamp') {
    // R370: whose land it is, as long, as deep and as high as what stood there.
    const { of, piece } = s.look, body = ROAD_BODY[piece], tall = piece === 'mark', heaped = piece === 'block' && s.half === undefined
    const size: V = tall ? [1, 1, 1] : heaped ? [0.72, s.top / body.top, 1.3] : [((s.half ?? 0) + s.radius) / body.x, s.top / body.top, s.radius / body.z]
    m.at([s.at.x, y, s.at.z], s.yaw, () => roadside.draw(m, of, piece, seed), size)
    return burning(m, s, y)
  }
  if (s.kind === 'crates') return m.at([s.at.x, y, s.at.z], s.yaw, () => crates(m, s.half ?? 0.5, s.radius, s.top, seed, coursesOf(s)))
  if (s.kind === 'slab') return m.at([s.at.x, y, s.at.z], s.yaw, () => slabs(m, s.half ?? 1, s.radius, s.top, seed))
  if (s.kind === 'mark') { m.at([s.at.x, y, s.at.z], s.yaw, () => mark(m, s.of!, seed)); return burning(m, s, y) }
  if (s.kind === 'place') return m.at([s.at.x, y, s.at.z], s.yaw, () => wild.place(m, s.place!, seed))
  if (s.kind === 'skip') return skip(m, s, y, r)
  if (s.kind === 'tank') return tank(m, s, y)
  if (s.kind === 'rock') return boulder(m, s, y, r)
  if (s.kind === 'stack') return bales(m, s, y, r)
  if (s.kind === 'seat') return seat(m, s, y, r)
  if (s.kind === 'log') return log(m, s, y, r)
  if (s.kind === 'shed') return shed(m, s, y)
}

/** The greens of a thicket's ferns, one set a thicket. */
const FERN = [['#1f5a38', '#3f8a40', '#74a83c'], ['#1a4f3d', '#2f7a4c', '#5d9a48'], ['#2a5a30', '#55883a', '#93a63e'], ['#1f4f35', '#3a7a44', '#6a9a44']] as const

/** A fern's leaf from the ground out: how high and how far its rib has gone at each joint, and how broad it is there. */
const LEAF = [[0.02, 0, 0.35], [0.3, 0.68, 0.75], [0.58, 0.98, 1], [0.84, 0.86, 0.62], [1, 0.62, 0.06]] as const

/** Ferns to creep into (home/world-enclosure's bed): long leaves up out of each crown, over and down, cut to leaflets along the rib, that lean away round you (tile.sedge). */
function thicket(m: Cut, g: Ground, s: LandStand, r: () => number): void {
  m.surface = tile.sedge
  const inks = FERN[Math.floor(r() * 4)]!
  const crowns = Math.max(2, Math.round(s.radius * 2.1))
  for (let k = 0; k < crowns; k++) {
    const [a, d] = [(k / crowns) * 6.283 + r(), k === 0 ? 0 : s.radius * (0.45 + 0.25 * r())]
    const [x, z] = [s.at.x + Math.cos(a) * d, s.at.z + Math.sin(a) * d]
    const y = surfaceAt(g, x, z) - 0.05
    if (pavedAt(g, x, z, 0.3)) continue
    const [tall, wide] = [s.top * (k === 0 ? 0.94 : 0.7 + 0.2 * r()), 0.8 + 0.35 * r()]
    const n = k === 0 ? 11 : 9
    for (let i = 0; i < n; i++) {
      const b = (i / n) * 6.283 + r() * 0.5
      // Some stand, some arch, some lie low over the foot, so that from afar it is a clump and no goblet.
      const [up, out] = ([[1, 0.6], [0.4, 1.2], [0.74, 1.05], [0.26, 0.95]] as const)[i % 4]!
      const [h, w] = [tall * up * (0.88 + r() * 0.2), wide * out * (0.86 + r() * 0.26)]
      const [sn, cs] = [Math.sin(b), Math.cos(b)]
      const broad = 0.2 + r() * 0.08
      const at = (j: number, side: number): readonly [V, number, number] => {
        const [t, v, b] = LEAF[j]!
        const out = side * broad * b
        // Its halves hang a little from the rib.
        return [[x + sn * w * t + cs * out, y + v * h - Math.abs(out) * 0.45, z + cs * w * t - sn * out], t, side]
      }
      for (const side of [-1, 1]) for (let j = 0; j + 1 < LEAF.length; j++) m.frond(inks[(i + (side > 0 ? 1 : 0)) % 3]!, y, [at(j, 0), at(j, side), at(j + 1, side), at(j + 1, 0)])
    }
  }
}

/** How far up a reed's blade each joint is and how broad it is there: narrow in the mud, broadest at the knee, drawn out to a point. */
const BLADE = [[0, 0.5], [0.34, 1], [0.72, 0.62], [1, 0.08]] as const

/** Reeds over your head: blades and a few dark heads out of the mud, lower toward the bed's edge, that lean away round whoever pushes in (tile.sedge). */
function reeds(m: Cut, g: Ground, s: LandStand, r: () => number): void {
  m.surface = tile.sedge
  const n = Math.round(25 * s.radius)
  for (let i = 0; i < n; i++) {
    const [a, out] = [r() * 6.283, Math.sqrt(r()) * 0.95]
    const [x, z] = [s.at.x + Math.cos(a) * out * s.radius, s.at.z + Math.sin(a) * out * s.radius]
    const tall = s.top * (0.72 + 0.42 * r()) * (1 - 0.3 * out * out)
    const [lx, lz] = [(r() - 0.5) * 0.9, (r() - 0.5) * 0.9]
    const w = 0.028 + 0.024 * r()
    const turn = r() * 3.14
    // The bed runs up to a walk and not over it (2026-12-23: "Reeds taller than me growing straight out of the paving stones").
    if (pavedAt(g, x, z, 0.1)) continue
    const y = surfaceAt(g, x, z) - 0.04
    const [wx, wz] = [Math.cos(turn) * w, Math.sin(turn) * w]
    const ink = ['#1d5a3a', '#35703a', '#5c8a3f', '#7d8f45'][i % 4]!
    const at = (t: number, side: number): V => [x + lx * t * t + side * wx, y + tall * t, z + lz * t * t + side * wz]
    const base: [number, number, number, number] = [y * 1024, 0, 0, 0]
    for (let k = 0; k + 1 < BLADE.length; k++) {
      const [[t0, b0], [t1, b1]] = [BLADE[k]!, BLADE[k + 1]!]
      m.quad(ink, at(t0, -b0), at(t0, b0), at(t1, b1), at(t1, -b1), base)
    }
    if (i % 7 === 0) m.quad('#3a2a1c', at(0.84, -1.3), at(0.84, 1.3), at(0.98, 1.1), at(0.98, -1.1), base)
  }
}

/** What stands along a line: at the ground under its middle, turned along it. */
function run(m: Cut, g: Ground, w: LandRun): void {
  const [dx, dz] = [w.b.x - w.a.x, w.b.z - w.a.z]
  const long = Math.hypot(dx, dz)
  const [x, z] = [(w.a.x + w.b.x) / 2, (w.a.z + w.b.z) / 2]
  const seed = Math.round(x * 7 + z * 13)
  const yaw = Math.atan2(-dz, dx)
  if (w.kind === 'hedge') {
    // In lengths, each at the foot of its own ground.
    const n = Math.max(1, Math.round(long / 3.2))
    for (let i = 0; i < n; i++) {
      const [px, pz] = [w.a.x + (dx * (i + 0.5)) / n, w.a.z + (dz * (i + 0.5)) / n]
      const y = Math.min(surfaceAt(g, px, pz), surfaceAt(g, px - (dx / n) * 0.45, pz - (dz / n) * 0.45), surfaceAt(g, px + (dx / n) * 0.45, pz + (dz / n) * 0.45))
      const from = m.vertexCount
      m.at([px, y - 0.05, pz], yaw, () => hedge(m, long / n + 0.12, w.half, w.top + 0.25, seed + i))
      settle(m, from, (x, z) => surfaceAt(g, x, z), () => 0, 0.3)
    }
    return
  }
  // R386: where a road's land ends. Rock and wire stand with their faces to the land, which lies on the right of the line they run along (their +Z, as they are turned; half a turn more, and one stood before the rock's
  // blank back, 2026-12-26); the water is drawn as water.
  if (w.kind === 'deep' || w.torn === true) return
  if (w.kind === 'crag' || w.kind === 'wire') {
    const from = m.vertexCount, n = Math.abs(seed * 7 + Math.round(z * 3)) % 997
    m.at([x, surfaceAt(g, x, z), z], yaw, () => {
      if (w.kind === 'wire') return wild.wire(m, long, w.top, n, n % 6 === 0)
      if (w.both !== true) return wild.crag(m, long, w.half, w.top, n)
      // Two of them back to back, each half as deep.
      for (const [turn, k] of [[0, n], [Math.PI, (n + 41) % 997]] as const) m.at([0, 0, turn === 0 ? w.half / 2 : -w.half / 2], turn, () => wild.crag(m, long, w.half / 2, w.top, k))
    })
    return settle(m, from, (px, pz) => surfaceAt(g, px, pz), w.kind === 'crag' ? () => 0 : (px, pz) => surfaceAt(g, px, pz) - surfaceAt(g, x, z), 0.42)
  }
  m.at([x, surfaceAt(g, x, z), z], yaw, () => {
    if (w.kind === 'slip') slip(m, long, LAND.slip.every, w.top)
    if (w.kind === 'chute') chute(m, long)
    if (w.kind === 'rail') feed(m, long, w.top, seed)
  })
}

/** A guests' seat: a low wall of dressed stone under a broad pale slab, a painted cap at each end. */
function seat(m: Cut, s: LandStand, y: number, r: () => number): void {
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    const half = s.half!
    m.surface = tile.outcrop
    const n = 4
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < n; i++) {
        const w = (2 * half) / n
        m.box(INK.wall[Math.floor(r() * 4)]!, -half + (i + 0.5) * w + (k ? 0.12 : -0.06), 0.18 + k * 0.4, 0.02 * (r() - 0.5), w - 0.05, 0.38, s.radius * 1.6)
      }
    m.surface = tile.enamel
    m.box(INK.coping, 0, s.top - 0.12, 0, 2 * half + 0.3, 0.16, s.radius * 2.1)
    for (const e of [-1, 1]) m.box(INK.kerb, e * (half + 0.12), s.top - 0.02, 0, 0.12, 0.08, s.radius * 2.1)
  })
}

/** An iron skip: sloped ends, ribbed sides, its paint gone at the rim, straw and rubbish over the top. */
function skip(m: Cut, s: LandStand, y: number, r: () => number): void {
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    m.surface = tile.enamel
    const [w, h, d] = [s.half! + s.radius, s.top - 0.12, s.radius]
    const paint = r() > 0.5 ? '#c78a2e' : '#3f7f86'
    const foot = 0.68
    const f: V[] = [[-w * foot, 0.1, d], [w * foot, 0.1, d], [w, h, d], [-w, h, d]]
    const b: V[] = f.map(([x, v, z]): V => [x, v, -z])
    m.quad(paint, f[0]!, f[1]!, f[2]!, f[3]!)
    m.quad(paint, b[1]!, b[0]!, b[3]!, b[2]!)
    m.quad('#8a5a2c', b[0]!, f[0]!, f[3]!, b[3]!)
    m.quad('#8a5a2c', f[1]!, b[1]!, b[2]!, f[2]!)
    m.quad('#1c1a15', [-w * 0.96, h - 0.12, d * 0.94], [w * 0.96, h - 0.12, d * 0.94], [w * 0.96, h - 0.12, -d * 0.94], [-w * 0.96, h - 0.12, -d * 0.94])
    for (const z of [d, -d]) {
      m.box('#d9c9a0', 0, h, z, 2 * w + 0.1, 0.1, 0.1)
      for (const x of [-0.5, 0, 0.5]) m.box('#6b4a25', x * w * 1.1, h * 0.52, z * 1.03, 0.1, h * 0.86, 0.08)
    }
    for (const x of [w, -w]) m.box('#d9c9a0', x, h, 0, 0.1, 0.1, 2 * d)
    for (let i = 0; i < 4; i++) m.at([(r() - 0.5) * w * 1.3, h - 0.02, (r() - 0.5) * d], r() * 3, () => m.box(INK.bale[i % 3]!, 0, 0, 0, 0.75, 0.24, 0.5), 1, (r() - 0.5) * 0.5)
  })
}

/** The keepers' water tank: a banded iron drum on a plinth, a pipe down it to a tap. */
function tank(m: Cut, s: LandStand, y: number): void {
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    const rad = s.radius
    m.surface = tile.outcrop
    m.post(INK.wall[1], 0, 0.2, 0, rad * 1.02, 0.44, rad * 0.98, 10)
    m.surface = tile.enamel
    m.post('#5d7f7c', 0, 0.4 + (s.top - 0.6) / 2, 0, rad * 0.92, s.top - 0.6, rad * 0.92, 10)
    for (const v of [0.7, 1.55, 2.4]) m.post('#c9b98f', 0, v, 0, rad * 0.95, 0.1, rad * 0.95, 10)
    m.post(INK.tin, 0, s.top - 0.06, 0, rad * 0.98, 0.3, 0.2, 10)
    // Its pipe down to a tap. No ladder (2026-12-23): it was the one thing in a yard that looked like a way up, and nobody could climb it.
    m.box('#c9b98f', 0.3, s.top * 0.42, rad * 0.98, 0.09, s.top * 0.7, 0.09)
    m.box(INK.kerb, 0.3, 0.72, rad * 1.06, 0.2, 0.06, 0.14)
  })
}

/** A boulder of the zoo's own rockwork: tilted beds of stone, each set back and turned on the one under it, their lips pale. */
function boulder(m: Cut, s: LandStand, y: number, r: () => number): void {
  m.surface = tile.outcrop
  const beds = bedsOf(s), make = rockMake(s.at)
  const dip = [0.18, 0.05, 0.26, 0.12][make]! * (0.6 + 0.8 * r()), inks = make === 0 || make === 3 ? INK.rock : INK.boulder
  m.at([s.at.x, y, s.at.z], 0, () => {
    beds.forEach(({ from, to, wide, turn, corners, x: ox, z: oz }, b) => {
      const sides = corners.length
      const ring = (h: number, k: number): V[] => corners.map((e, i): V => {
        const a = turn + (i / sides) * 2 * Math.PI
        const x = ox + Math.sin(a) * wide * e * k
        // A bed lies tilted: up at one side of the rock.
        return [x, h + x * dip, oz + Math.cos(a) * wide * e * k]
      })
      const [under, lip, top] = [ring(from, 0.93), ring(to - (to - from) * 0.28, 1.03), ring(to, 0.94)]
      const ink = inks[(b + Math.floor(r() * 2)) % 4]!
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides
        m.quad(ink, under[i]!, under[j]!, lip[j]!, lip[i]!)
        m.quad(inks[2], lip[i]!, lip[j]!, top[j]!, top[i]!)
      }
      for (let i = 1; i < sides - 1; i++) m.tri(b === beds.length - 1 || r() > 0.5 ? INK.moss : inks[0], top[0]!, top[i]!, top[i + 1]!)
    })
  })
}

/** Feed bales as the keepers leave them: two courses, the upper one short, a sheet of tin thrown over a tall stack. */
function bales(m: Cut, s: LandStand, y: number, r: () => number): void {
  m.surface = tile.enamel
  const { long: w, high: h, deep: d } = BALE
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    const { courses } = coursesOf(s)
    for (let k = 0; k < courses; k++)
      for (const x of [-0.6, 0.6])
        for (const z of [-0.42, 0.42]) {
          if (k > 0 && k === courses - 1 && x > 0 && z > 0) continue
          const ink = INK.bale[Math.floor(r() * 3)]!
          const [ox, oz] = [x + 0.06 * (r() - 0.5), z + 0.05 * (r() - 0.5)]
          m.box(ink, ox, k * h + h / 2, oz, w, h - 0.04, d)
          for (const t of [-0.3, 0.3]) m.box('#6b5a34', ox + t, k * h + h / 2, oz, 0.05, h, d + 0.03)
        }
    if (s.top > 1.6) m.at([0, courses * h + 0.05, 0], 0.1, () => m.box(INK.tin, 0, 0, 0, 2.7, 0.07, 1.9), 1, 0.06)
  })
}

/** The yard's store: a boarded hut under a tin roof, its door shut and barred (till 2026-12-23 ajar on the dark, and nobody could go in). */
function shed(m: Cut, s: LandStand, y: number): void {
  const [w, h, d] = [s.radius * 0.86, 2.5, s.radius * 0.72]
  m.at([s.at.x, y, s.at.z], s.yaw, () => {
    m.surface = tile.enamel
    const boards = 7
    for (const [side, len, turn] of [[d, w, 0], [d, w, Math.PI], [w, d, Math.PI / 2], [w, d, -Math.PI / 2]] as const)
      m.at([0, 0, 0], turn, () => {
        for (let i = 0; i < boards; i++) {
          const bw = (2 * len) / boards
          m.box(INK.timber[(i * 5 + Math.round(turn * 2)) % 3 < 0 ? 0 : Math.abs((i * 5 + Math.round(turn * 2)) % 3)]!, -len + (i + 0.5) * bw, h / 2 - 0.1, side, bw - 0.05, h + (i % 2) * 0.05, 0.08)
        }
      })
    m.at([0, h, 0], 0, () => {
      m.box(INK.tin, 0, 0.1, 0, 2 * w + 0.7, 0.09, 2 * d + 0.8)
      for (let i = -4; i <= 4; i++) m.box('#5f766f', (i * (2 * w + 0.5)) / 9, 0.17, 0, 0.07, 0.07, 2 * d + 0.8)
    }, 1, 0, 0.12)
    m.box('#14120e', -w * 0.35, 1.02, d + 0.05, 1.02, 2.06, 0.06)
    m.box(INK.timber[1], -w * 0.35, 1.02, d + 0.08, 0.94, 2, 0.07)
    for (const v of [0.4, 1.66]) m.box('#5f766f', -w * 0.35, v, d + 0.13, 0.94, 0.12, 0.04)
    m.box('#4a4740', -w * 0.35, 1.06, d + 0.17, 1.3, 0.13, 0.07)
  })
}

/** A guests' footbridge: planks on two beams, posts and two rails a side, its trestles down in the cut. */
function footbridge(m: Cut, g: Ground, c: LandCrossing): void {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = Math.hypot(ux, uz)
  const yaw = Math.atan2(ux, uz)
  m.surface = tile.enamel
  m.at([(c.a.x + c.b.x) / 2, c.upper, (c.a.z + c.b.z) / 2], yaw, () => {
    const planks = Math.round(l / 0.42)
    for (let i = 0; i < planks; i++) {
      const z = -l / 2 + ((i + 0.5) * l) / planks
      m.box(INK.timber[(i * 7) % 3]!, 0.03 * ((i * 5) % 3 - 1), 0.0, z, c.half * 2 + 0.36, 0.09, l / planks - 0.05)
    }
    for (const s of [-1, 1]) m.box(INK.timber[1], s * (c.half - 0.1), -0.22, 0, 0.22, 0.32, l)
    for (const { s, from, to, boarded } of sidesOf(g, c)) {
      // The rule's right hand, seen along the bridge, is this frame's left.
      const x = -s * (c.half + 0.12)
      const [z0, z1] = [-l / 2 + from * l, -l / 2 + to * l]
      const long = z1 - z0
      const posts = Math.max(1, Math.round(long / 2.3))
      for (let i = 0; i <= posts; i++) m.box(INK.timber[0], x, 0.5, z0 + (i * long) / posts, 0.13, 1.16, 0.13)
      m.box(INK.timber[2], x, 1.06, (z0 + z1) / 2, 0.16, 0.09, long + 0.1)
      if (!boarded) {
        m.box(INK.timber[2], x, 0.58, (z0 + z1) / 2, 0.07, 0.12, long)
        continue
      }
      const boards = Math.max(2, Math.round(long / 0.34))
      for (let i = 0; i < boards; i++) m.box(INK.timber[(i * 5 + 1) % 3]!, x, 0.54, z0 + ((i + 0.5) * long) / boards, 0.05, 0.98 - 0.05 * (i % 3), long / boards - 0.03)
    }
    for (const t of trestlesOf(c, g.land.ways)) {
      const z = -l / 2 + t * l
      const deep = c.upper - c.lower + 0.4
      for (const s of [-1, 1]) {
        m.beam(INK.timber[1], [s * (c.half - 0.1), -0.3, z], [s * (c.half + 0.35), -deep, z], 0.2)
        // Its struts over the head of whoever goes under it (till 2026-12-23 a beam from leg to leg, which one walked through).
        m.beam(INK.timber[0], [s * c.half, -0.75, z], [s * (c.half - 0.6), -0.3, z], 0.1)
      }
    }
  })
}

/** The night's light on a culvert's bricks, from its mouth inward. */
const MOUTH_LIGHT = ['#4d5d66', '#3a474e', '#29333a', '#1c2429'] as const

/** A culvert: a brick bore under the path, dark, with a ring of stone at each mouth. */
function culvert(m: Cut, c: LandCrossing): void {
  const [ux, uz] = [c.b.x - c.a.x, c.b.z - c.a.z]
  const l = Math.hypot(ux, uz)
  const [w, h] = [c.half, LAND.pipeHigh]
  m.at([(c.a.x + c.b.x) / 2, c.lower, (c.a.z + c.b.z) / 2], Math.atan2(ux, uz), () => {
    // Its section: the floor, two sides, two haunches, the crown.
    const ring: [number, number][] = [[-w, 0], [-w, h * 0.55], [-w * 0.55, h * 0.93], [w * 0.55, h * 0.93], [w, h * 0.55], [w, 0]]
    const rows = Math.round(l / 1.1)
    m.surface = tile.outcrop
    for (let i = 0; i < rows; i++) {
      const [z0, z1] = [-l / 2 + (i * l) / rows, -l / 2 + ((i + 1) * l) / rows]
      for (let k = 0; k + 1 < ring.length; k++) {
        const [[x0, y0], [x1, y1]] = [ring[k]!, ring[k + 1]!]
        const ink = ['#5d4a3c', '#6b5545', '#54443a'][(i + k) % 3]!
        m.quad(ink, [x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0])
      }
      m.quad(i % 2 ? '#3a3b33' : '#424338', [-w, 0.02, z1], [w, 0.02, z1], [w, 0.02, z0], [-w, 0.02, z0])
    }
    // 380 (playtest far-8, 2292 to 2329: sixty seconds turning round in the black of one): what is left of the sky's light comes in at each mouth and lies on the bore, less and less, so that he who is in it sees both his ways out.
    m.surface = tile.lit
    for (const o of [-1, 1]) for (const [i, ink] of MOUTH_LIGHT.entries()) {
      const [z0, z1] = [0.7 + i * 0.5, 1.2 + i * 0.5].map((d) => o * (l / 2 - d)).sort((a, b) => a - b) as [number, number]
      if (o * (z0 + z1) <= 0) continue
      for (let k = 0; k + 1 < ring.length; k++) {
        const [[x0, y0], [x1, y1]] = [ring[k]!, ring[k + 1]!], n = 0.985
        m.quad(ink, [x0 * n, y0, z0], [x0 * n, y0 * n, z1], [x1 * n, y1 * n, z1], [x1 * n, y1 * n, z0])
      }
    }
    m.surface = tile.outcrop
    // The mouths: wedges of pale stone round the bore, standing proud of the wall.
    const end = [-l / 2 + 1.05, l / 2 - 1.05]
    for (const [i, z] of end.entries()) {
      const o = i === 0 ? -1 : 1
      for (let k = 0; k + 1 < ring.length; k++) {
        const [[x0, y0], [x1, y1]] = [ring[k]!, ring[k + 1]!]
        const out = (x: number, y: number): [number, number] => [x * 1.34, y === 0 ? 0 : y * 1.12 + 0.24]
        const [[a0, b0], [a1, b1]] = [out(x0, y0), out(x1, y1)]
        const ink = k % 2 ? INK.coping : INK.wall[2]
        m.quad(ink, [x0, y0, z + o * 0.3], [a0, b0, z + o * 0.3], [a1, b1, z + o * 0.3], [x1, y1, z + o * 0.3])
        m.quad(INK.wall[1], [a0, b0, z + o * 0.3], [a0, b0, z - o * 0.1], [a1, b1, z - o * 0.1], [a1, b1, z + o * 0.3])
        m.quad('#3f362c', [x0, y0, z + o * 0.3], [x1, y1, z + o * 0.3], [x1, y1, z - o * 0.1], [x0, y0, z - o * 0.1])
      }
    }
  })
}

/** One length of water: a dark strip that catches the sky, lying in its bed; none where a ditch has run up out of it. */
function water(m: Cut, w: LandWay, k: number): void {
  if (w.at[k]![2] > -1.6) return
  m.surface = tile.brook
  const wide = w.half + LAND.waterMetres / LAND.streamSlope
  const side = (i: number): [V, V] => {
    const [x, z, y] = w.at[i]!
    const [px, pz] = w.at[Math.max(0, i - 1)]!
    const [qx, qz] = w.at[Math.min(w.at.length - 1, i + 1)]!
    const l = Math.hypot(qx - px, qz - pz)
    const [nx, nz] = [-(qz - pz) / l, (qx - px) / l]
    return [[x + nx * wide, y + LAND.waterMetres, z + nz * wide], [x - nx * wide, y + LAND.waterMetres, z - nz * wide]]
  }
  const [a, b] = [side(k), side(k + 1)]
  m.quad(INK.water, a[0], b[0], b[1], a[1])
}

/** Steps of stone laid on a cut's ramp: a tread every rise of 0.3 m, its nose pale. */
function steps(m: Cut, w: LandWay): void {
  m.surface = tile.outcrop
  for (let k = 0; k + 1 < w.at.length; k++) {
    const [[ax, az, ay], [bx, bz, by]] = [w.at[k]!, w.at[k + 1]!]
    const treads = Math.round(Math.abs(by - ay) / 0.3)
    if (treads === 0) continue
    const l = Math.hypot(bx - ax, bz - az)
    const yaw = Math.atan2(bx - ax, bz - az)
    for (let i = 0; i < treads; i++) {
      const t = (i + 0.5) / treads
      m.at([ax + (bx - ax) * t, ay + (by - ay) * ((i + 1) / treads) - 0.12, az + (bz - az) * t], yaw, () => {
        m.box(INK.wall[i % 4]!, 0, -0.12, 0, w.half * 2 - 0.1, 0.38, l / treads + 0.02)
        m.box(INK.painted, 0, 0.09, by > ay ? -l / treads / 2 + 0.09 : l / treads / 2 - 0.09, w.half * 2 - 0.1, 0.05, 0.18)
      })
    }
  }
}

/** The rails of a way up and its lamp (LAND.up): round its cut on the guests' ground, open at its head; and down its two sides from its foot. */
function railed(m: Cut, g: Ground, w: LandWay): void {
  const [foot, head] = [w.at[1]!, w.at[2]!]
  const long = Math.hypot(head[0] - foot[0], head[1] - foot[1])
  const [ux, uz] = [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long]
  const high = LAND.up.rail
  m.surface = tile.enamel
  /** `t` metres up it from its foot, `o` to its right. */
  const on = (t: number, o: number, y: number): V => [foot[0] + ux * t - uz * o, y, foot[1] + uz * t + ux * o]
  const floor = (t: number): number => foot[2] + (head[2] - foot[2]) * Math.max(0, Math.min(1, t / long))
  for (const { a, b } of railsOf(g, w)) {
    for (const p of [a, b]) m.beam(INK.rail, [p.x, p.y - 0.1, p.z], [p.x, p.y + high, p.z], 0.075)
    for (const h of [high, high * 0.52]) m.beam(INK.rail, [a.x, a.y + h, a.z], [b.x, b.y + h, b.z], 0.065)
  }
  for (const s of [-1, 1]) {
    const inner = s * (w.half - LAND.up.inner)
    for (const t of [0, long * 0.5]) m.beam(INK.rail, on(t, inner, floor(t)), on(t, inner, floor(t) + high), 0.07)
    m.beam(INK.rail, on(0, inner, floor(0) + high), on(long, inner, head[2] + high), 0.065)
  }
  upLamp(m, g, { ...upLampOf(w), high: LAND.up.lamp.high }, Math.atan2(ux, uz))
}

/** The green lamp of a way up out of a cut, or out of a pen (core/land/outs.ts): its post, and its glass on an arm over the way, turned so. */
function upLamp(m: Cut, g: Ground, { post, glass, high: top }: ReturnType<typeof upLampOf> & { readonly high: number }, yaw: number): void {
  m.surface = tile.enamel
  const y = surfaceAt(g, post.x, post.z)
  const arm: V = [post.x, y + top + 0.2, post.z]
  m.beam(INK.tarred, [post.x, y - 0.1, post.z], arm, 0.09)
  m.beam(INK.tarred, arm, [glass.x, y + top + 0.2, glass.z], 0.07)
  m.beam(INK.tarred, [post.x, y + top - 0.35, post.z], [(post.x + glass.x) / 2, y + top + 0.2, (post.z + glass.z) / 2], 0.05)
  m.at([glass.x, y, glass.z], yaw, () => {
    m.box(INK.tarred, 0, top + 0.17, 0, 0.42, 0.05, 0.26)
    m.surface = tile.interlock
    m.box('#c9ffd8', 0, top + 0.03, 0, 0.34, 0.2, 0.15)
    m.surface = tile.enamel
    for (const x of [-0.18, 0.18]) m.box(INK.tarred, x, top + 0.03, 0, 0.03, 0.26, 0.2)
  })
}

/** The pens whose floor the night draws as the day's exhibit: not a sunk one, whose ground is the land's own (the map keeps every pen's). */
export const penFloors = (land: LandLevel, pens: SceneryView['pens']): SceneryView['pens'] =>
  pens?.filter((p) => !land.pits.some((q) => q.y < 0 && (q.pen as number | undefined) === (p.pen as number)))

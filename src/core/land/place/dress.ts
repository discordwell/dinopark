/**
 * What stands on the land: the walk's own pieces where the day lays them along it, the park's lamps, earth heaped in the pens
 * and yards, the zone's tall mark, hedges, a barred slip, the feed on its rail; and, by each zone's own make
 * (LAND_CHARACTERS), something to get behind every few metres along every way and over the ground between.
 */
import type { LandCrossing, LandLamp, LandLevel, LandRun, LandStand, LandThing, LandWay, LandZone } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { CABLE } from '../../data/ownNight.ts'
import { LAND, LAND_CHARACTERS, PEN_OVER } from '../../data/land.ts'
import { collidersIn, type ColliderSet } from '../../geom/colliders.ts'
import { atan2, cos, sin } from '../../geom/exactMath.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld, cellX, cellY } from '../../ids.ts'
import { walkPieces } from '../../view/walkLife.ts'
import { groundOf, hash, isThick, outOfBox, sampleAt } from '../ground.ts'
import { outOfCuts, type Cuts } from './cuts.ts'
import { inside, middleOf, type Site } from './site.ts'
import { fromSegment, offAll, onto, type Tiles } from './route.ts'

type Mound = LandLevel['mounds'][number]
type Clearing = LandLevel['clearings'][number]

/** Circles of ground taken, asked for by place. */
class Shelf {
  private readonly cells = new Map<number, { x: number; z: number; r: number }[]>()
  private key(x: number, z: number): number {
    return Math.floor(z / 6) * 1024 + Math.floor(x / 6)
  }
  put(p: Vec2, r: number): void {
    const k = this.key(p.x, p.z)
    const c = this.cells.get(k)
    if (c === undefined) this.cells.set(k, [{ x: p.x, z: p.z, r }])
    else c.push({ x: p.x, z: p.z, r })
  }
  /** Whether a circle of `r` at `p` meets one put here (none is wider than 12 metres across). */
  meets(p: Vec2, r: number): boolean {
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      for (const c of this.cells.get(this.key(p.x + dx * 6, p.z + dz * 6)) ?? []) {
        const [x, z] = [c.x - p.x, c.z - p.z]
        if (x * x + z * z < (c.r + r) * (c.r + r)) return true
      }
    }
    return false
  }
}

/** The zone a point belongs to: the nearest. */
export function zoneAt(zones: readonly Pick<LandZone, 'box'>[], p: Vec2): number {
  let best = 0
  let d = Infinity
  zones.forEach((z, i) => {
    const o = outOfBox(z.box, 0, p.x, p.z) + distance(middleOf(z.box), p) * 0.02
    if (o < d) [d, best] = [o, i]
  })
  return best
}

/** How far a thing's body reaches from its middle, metres. */
const thingReach = (t: Pick<LandThing, 'asset'>): number => {
  const b = LAND.things[t.asset]
  return b === null ? 1 : b.half + b.radius
}

export interface Furniture {
  readonly things: LandThing[]
  readonly lamps: LandLamp[]
  readonly mounds: Mound[]
  readonly clearings: Clearing[]
  readonly marks: LandStand[]
  readonly beds: LandStand[]
}

/** What shapes the ground it stands on: laid before the grids are built. */
export function furnish(site: Site, tiles: Tiles, cuts: Cuts, ways: readonly LandWay[], crossings: readonly LandCrossing[], solids: ColliderSet, zones: readonly LandZone[]): Furniture {
  const out: Furniture = { things: [], lamps: [], mounds: [], clearings: [], marks: [], beds: [] }
  const paved = ways.filter((w) => w.kind === 'walk' || w.kind === 'drive')
  const offDecks = (p: Vec2, by: number): boolean => crossings.every((c) => fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) > c.half + by)
  const offSolids = (p: Vec2, by: number): boolean => collidersIn(solids, { min: { x: p.x - by, z: p.z - by }, max: { x: p.x + by, z: p.z + by } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance > by)
  const shelf = new Shelf()
  for (const s of site.spots) shelf.put(s.at, Math.min(6, s.radius * 0.7))
  const clear = (p: Vec2, r: number, own?: string): boolean =>
    inside(site.bounds, p, -r - 2) && !site.kept.some((b) => inside(b, p, r + 1)) && outOfCuts(cuts, p) > r + 0.8 && offDecks(p, r + 0.4) && offSolids(p, r + 0.3) && !shelf.meets(p, r) &&
    offAll(ways, p, (w) => (w.id === own ? -Infinity : (w.kind === 'stream' ? w.half + 3.5 : w.half) + r))

  // ---- each zone's tall mark, by its yard
  zones.forEach((zone, z) => {
    const yard = cuts.yards[z] ?? null
    if (yard === null) return
    let best: { at: Vec2; score: number } | null = null
    const R = LAND.mark.radius
    for (let x = yard.min.x - 26; x <= yard.max.x + 26; x += 3) for (let q = yard.min.z - 26; q <= yard.max.z + 26; q += 3) {
      const p = { x, z: q }
      const off = outOfBox(yard, 0, x, q)
      if (off < 2.5 || off > 24 || !clear(p, R)) continue
      const score = -off - Math.min(...paved.map((w) => onto(w.at, p).d)) * 0.7 + 6 * hash(x + z, q)
      if (best === null || score > best.score) best = { at: p, score }
    }
    const at = best?.at ?? null
    if (at === null) return
    out.marks.push({ id: `mark:${z}`, kind: 'mark', at, radius: R, top: LAND.mark.top, yaw: hash(z + 5, 9) * 6.28, of: zone.character })
    out.clearings.push({ at, radius: R + 0.8 })
    shelf.put(at, R + 1)
  })

  // ---- the walk's own pieces, laid along it as the day lays them
  let first = 0
  for (const w of paved) {
    if (w.kind !== 'walk') continue
    const path = w.at.map(([x, z]) => ({ x, y: 0, z }))
    const laid = walkPieces(w.id, path, 'breach', (p, r) => clear(p, Math.max(1, r - 0.6), w.id), [], first)
    first += laid.length
    for (const e of laid) {
      const at = { x: e.at.x, z: e.at.z }
      const garden = zones.length > 0 && zones[zoneAt(zones, at)]!.character === 'garden'
      // The gardens have all of it; elsewhere a part, so a kiosk is a place.
      if (!garden && hash(Math.round(at.x * 3), Math.round(at.z * 3)) > (e.asset === 'prop.flowerbed' ? 0.35 : 0.62)) continue
      if (shelf.meets(at, 1)) continue
      if (e.asset === 'prop.flowerbed') {
        out.beds.push({ id: `bed:${e.key}`, kind: 'bed', at, radius: 0.8, half: 1.6, top: 1.12, yaw: e.facing })
        shelf.put(at, 2)
        continue
      }
      const t: LandThing = { id: e.key, asset: e.asset as LandThing['asset'], at, facing: e.facing }
      out.things.push(t)
      out.clearings.push({ at, radius: thingReach(t) + 0.7 })
      shelf.put(at, thingReach(t) + 0.4)
    }
  }

  // ---- the lamps: beside the walk where the day's stand, at its own edge now
  const posts = new Shelf()
  for (const l of site.lamps) {
    const c = cellCentreWorld(l.cell, site.m)
    if (!l.on && hash(l.cell, 77) > 0.5) continue
    const box = { min: { x: cellX(l.cell as SiteCell) * site.m, z: cellY(l.cell as SiteCell) * site.m }, max: { x: (cellX(l.cell as SiteCell) + 1) * site.m, z: (cellY(l.cell as SiteCell) + 1) * site.m } }
    let best: { at: Vec2; d: number } | null = null
    for (const w of paved) for (let i = 0; i + 1 < w.at.length; i++) {
      const [a, b] = [w.at[i]!, w.at[i + 1]!]
      const mid = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }
      if (!inside(box, mid)) continue
      const l2 = distance({ x: a[0], z: a[1] }, { x: b[0], z: b[1] })
      const n = { x: -(b[1] - a[1]) / l2, z: (b[0] - a[0]) / l2 }
      for (const s of [1, -1]) {
        const p = add(mid, scale(n, s * (w.half + 0.75)))
        const d = distance(p, c) + 3 * hash(Math.round(p.x), Math.round(p.z))
        if ((best === null || d < best.d) && outOfCuts(cuts, p) > 0.9 && offDecks(p, 0.5) && offSolids(p, 0.6) && !shelf.meets(p, 0.5) && offAll(ways, p, (o) => o.half + 0.4)) best = { at: p, d }
      }
    }
    if (best === null || posts.meets(best.at, 4)) continue
    out.lamps.push({ at: best.at, on: l.on })
    posts.put(best.at, 4)
    shelf.put(best.at, 0.7)
  }
  // Down in each yard two on posts: what crosses them is seen from over the wall.
  cuts.yards.forEach((yard, z) => {
    if (yard === null) return
    const spots = [[0.24, 0.24], [0.76, 0.7], [0.76, 0.24], [0.24, 0.76]].map(([u, v]): Vec2 => ({ x: yard.min.x + (yard.max.x - yard.min.x) * u!, z: yard.min.z + (yard.max.z - yard.min.z) * v! }))
    const mast = site.zones[z]!.mast
    const taken = spots.filter((p) => distance(p, mast) > 4 && offDecks(p, 1) && offAll(cuts.ways, p, (w) => w.half + 0.5)).slice(0, 2)
    taken.forEach((at, i) => out.lamps.push({ at, on: i === 0 || hash(z, 3) > 0.6 }))
  })

  // ---- each yard's own works: its store and its tank, against the wall and out of the ways' line
  cuts.yards.forEach((yard, z) => {
    if (yard === null) return
    const mast = site.zones[z]!.mast
    const gates = site.zones[z]!.pens.flatMap((p) => (p.hatch === null ? [] : [p.hatch.gate.outside]))
    for (const [kind, radius, top] of [['shed', 2.6, 3], ['tank', 1.7, 3.2]] as const) {
      let best: { at: Vec2; score: number } | null = null
      for (let x = yard.min.x + radius + 1.2; x <= yard.max.x - radius - 1.2; x += 2) for (let q = yard.min.z + radius + 1.2; q <= yard.max.z - radius - 1.2; q += 2) {
        const at = { x, z: q }
        if (distance(at, mast) < radius + 4 || !offSolids(at, radius + 1.2) || gates.some((p) => distance(p, at) < radius + 5) || !offDecks(at, radius + 0.8) || cuts.ways.some((w) => onto(w.at, at).d < w.half + radius + 1)) continue
        if (out.marks.some((s) => distance(s.at, at) < s.radius + radius + 2) || out.lamps.some((l) => distance(l.at, at) < radius + 1)) continue
        const score = outOfBox(yard, 0, x, q) * 1.5 + 5 * hash(Math.round(x) + z, Math.round(q) + top)
        if (best === null || score > best.score) best = { at, score }
      }
      if (best !== null) out.marks.push({ id: `${kind}:yard:${z}`, kind, at: best.at, radius, top, yaw: hash(z, 71) * 0.3 })
    }
  })

  // ---- earth: heaps in the yards, hills in the pens
  const heapIn = (box: Bounds, count: number, radius: readonly [number, number], rise: readonly [number, number], salt: number, keep: readonly { at: Vec2; r: number }[]): void => {
    let put = 0
    for (let k = 0; k < count * 8 && put < count; k++) {
      const r = radius[0] + (radius[1] - radius[0]) * hash(salt + k, 41)
      const p = { x: box.min.x + r * 0.6 + (box.max.x - box.min.x - r * 1.2) * hash(salt + k, 43), z: box.min.z + r * 0.6 + (box.max.z - box.min.z - r * 1.2) * hash(salt + k, 47) }
      if (keep.some((q) => distance(q.at, p) < q.r + r * 0.9) || out.mounds.some((m) => distance(m.at, p) < (m.radius + r) * 0.75)) continue
      out.mounds.push({ at: p, radius: r, rise: rise[0] + (rise[1] - rise[0]) * hash(salt + k, 53) })
      put++
    }
  }
  cuts.yards.forEach((yard, z) => {
    if (yard === null) return
    const area = (yard.max.x - yard.min.x) * (yard.max.z - yard.min.z)
    const ends = cuts.ways.flatMap((w) => w.at.map(([x, q]) => ({ at: { x, z: q }, r: 2.5 })))
    const gates = site.zones[z]!.pens.flatMap((p) => (p.hatch === null ? [] : [{ at: p.hatch.gate.outside, r: 4 }]))
    heapIn(yard, Math.max(1, Math.round(area / 620)), [4, 5.6], [1.4, 1.9], z * 97 + 5, [{ at: site.zones[z]!.mast, r: 3 }, ...ends, ...gates, ...out.lamps.map((l) => ({ at: l.at, r: 1 })), ...out.marks.map((s) => ({ at: s.at, r: s.radius }))])
  })
  // The site's own ridges stand higher than any spoil.
  for (const at of site.ridges) out.mounds.push({ at: { x: at.x + 6 * (hash(at.x, 61) - 0.5), z: at.z + 6 * (hash(at.z, 67) - 0.5) }, radius: LAND.ridge.radius, rise: LAND.ridge.rise * (0.75 + 0.5 * hash(at.x, at.z)) })
  const H = LAND.hills
  for (const p of site.pens) {
    if (!p.sunk) continue
    const area = (p.box.max.x - p.box.min.x) * (p.box.max.z - p.box.min.z)
    const ramps = cuts.ramps.filter((r) => r.pit === `pen:${p.id}`).flatMap((r) => [{ at: { x: r.head[0], z: r.head[1] }, r: 3 }, { at: { x: r.foot[0], z: r.foot[1] }, r: 3 }])
    const ring = p.ring.flatMap((a, i) => {
      const b = p.ring[(i + 1) % p.ring.length]!
      return Array.from({ length: 12 }, (_, k) => ({ at: { x: a.x + ((b.x - a.x) * k) / 12, z: a.z + ((b.z - a.z) * k) / 12 }, r: -4 }))
    })
    const pipes = crossings.filter((c) => c.kind === 'pipe').map((c) => ({ at: c.b, r: 1.5 }))
    heapIn(p.box, Math.max(2, Math.round(area / H.each)), H.radius, H.rise, (p.id as number) * 131 + 7, [...p.level.map((at) => ({ at, r: 3 })), ...ramps, ...ring, ...pipes])
  }
  return out
}

/** Hedges, the slip across a keepers' road, the feed on its rail. */
export function runsOf(site: Site, cuts: Cuts, ways: readonly LandWay[], crossings: readonly LandCrossing[], zones: readonly LandZone[], furniture: Furniture, solids: ColliderSet): LandRun[] {
  const out: LandRun[] = []
  const H = LAND.hedge
  const taken = new Shelf()
  for (const c of furniture.clearings) taken.put(c.at, c.radius)
  for (const l of furniture.lamps) taken.put(l.at, 0.5)
  for (const b of furniture.beds) taken.put(b.at, 1.6)
  for (const s of site.spots) taken.put(s.at, Math.min(6, s.radius * 0.8))
  const offAll = (a: Vec2, b: Vec2, own: string): boolean => {
    const n = Math.ceil(distance(a, b))
    for (let i = 0; i <= n; i++) {
      const p = { x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }
      if (outOfCuts(cuts, p) < 1.4 || taken.meets(p, H.half + 0.3) || site.kept.some((k) => inside(k, p, 2)) || !inside(site.bounds, p, -2)) return false
      if (crossings.some((c) => fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) < c.half + 2.2)) return false
      if (ways.some((w) => w.id !== own && onto(w.at, p).d < (w.kind === 'stream' ? w.half + 3 : w.half + H.half + 0.4))) return false
      if (!collidersIn(solids, { min: { x: p.x - 1, z: p.z - 1 }, max: { x: p.x + 1, z: p.z + 1 } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance > H.half + 0.3)) return false
    }
    return true
  }
  const put = (id: string, kind: LandRun['kind'], a: Vec2, b: Vec2, half: number, top: number): void => {
    out.push({ id, kind, a, b, half, top })
    const n = Math.ceil(distance(a, b))
    for (let i = 0; i <= n; i++) taken.put({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n }, half + 0.6)
  }
  for (const w of ways) {
    if (w.kind !== 'walk') continue
    let next = 6
    let went = 0
    let n = 0
    for (let k = 0; k + 1 < w.at.length; k++) {
      const [a, b] = [{ x: w.at[k]![0], z: w.at[k]![1] }, { x: w.at[k + 1]![0], z: w.at[k + 1]![1] }]
      const l = distance(a, b)
      const u = scale({ x: b.x - a.x, z: b.z - a.z }, 1 / l)
      const across = { x: -u.z, z: u.x }
      for (; next < went + l; next += 1.5) {
        const p = add(a, scale(u, next - went))
        const make = LAND_CHARACTERS[zones[zoneAt(zones, p)]!.character]
        if (make.hedges === 0) continue
        // Across: from one side past the middle, then from the other.
        const s = n % 2 === 0 ? 1 : -1
        const [from, to] = [add(p, scale(across, s * H.reach)), add(p, scale(across, -s * H.past))]
        if (offAll(from, to, w.id)) {
          put(`hedge:${w.id}:${n++}`, 'hedge', from, to, H.half, H.top)
          next += H.every - 1.5
          continue
        }
      }
      went += l
      // Along: on the shoulder, a length at a time.
      for (const s of [1, -1]) {
        if (hash(Math.round(a.x * 3) + s, Math.round(a.z * 3)) > LAND_CHARACTERS[zones[zoneAt(zones, a)]!.character].hedges || l < 4) continue
        const [p, q] = [add(a, scale(across, s * (w.half + H.out))), add(b, scale(across, s * (w.half + H.out)))]
        if (offAll(p, q, w.id)) put(`hedge:${w.id}:${k}:${s}`, 'hedge', p, q, H.half, H.top)
      }
    }
  }
  site.zones.forEach((zone, z) => {
    // ---- the slip: across the zone's longest keepers' road, nearer the yard
    const roads = cuts.ways.filter((w) => w.kind === 'road' && w.id.startsWith(`road:${z}:`)).map((w) => ({ w, metres: w.at.reduce((s, q, i) => (i === 0 ? 0 : s + distance({ x: q[0], z: q[1] }, { x: w.at[i - 1]![0], z: w.at[i - 1]![1] })), 0) })).sort((a, b) => b.metres - a.metres)
    const road = roads[0]
    if (road !== undefined && road.metres > LAND.slipFrom) {
      const at = road.w.at
      const k = Math.max(1, Math.floor(at.length * 0.6))
      const [a, b] = [at[k - 1]!, at[k]!]
      const l = distance({ x: a[0], z: a[1] }, { x: b[0], z: b[1] })
      const n = { x: -(b[1] - a[1]) / l, z: (b[0] - a[0]) / l }
      const mid = { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 }
      const reach = road.w.half + 0.4
      out.push({ id: `slip:${z}`, kind: 'slip', a: add(mid, scale(n, -reach)), b: add(mid, scale(n, reach)), half: LAND.slip.post, top: LAND.slip.top })
    }
    // ---- the feed on its rail: down the yard of the works, and wherever feed goes to a pen by its chute
    const yard = cuts.yards[z] ?? null
    if (yard === null || zones[z]!.character !== 'works') return
    const alongX = yard.max.x - yard.min.x >= yard.max.z - yard.min.z
    const mid = middleOf(yard)
    const off = zone.mast[alongX ? 'z' : 'x'] - mid[alongX ? 'z' : 'x'] >= 0 ? -1 : 1
    const reach = Math.min(LAND.rail.long, (alongX ? yard.max.x - yard.min.x : yard.max.z - yard.min.z) - 6) / 2
    const c = alongX ? { x: mid.x, z: mid.z + off * Math.min(6, (yard.max.z - yard.min.z) / 4) } : { x: mid.x + off * Math.min(6, (yard.max.x - yard.min.x) / 4), z: mid.z }
    const d = alongX ? { x: 1, z: 0 } : { x: 0, z: 1 }
    out.push({ id: `rail:${z}`, kind: 'rail', a: add(c, scale(d, -reach)), b: add(c, scale(d, reach)), half: 0.12, top: LAND.rail.top })
  })
  return out
}

/** A stand's middle points, a metre apart along it. */
function spineOf(s: Pick<LandStand, 'at' | 'half' | 'yaw'>): Vec2[] {
  const half = s.half ?? 0
  const n = Math.ceil(half)
  const u = { x: cos(s.yaw), z: -sin(s.yaw) }
  return Array.from({ length: 2 * n + 1 }, (_, i) => add(s.at, scale(u, ((i - n) * half) / Math.max(1, n))))
}

/** One of a list by its shares, for a number in [0, 1). */
function drawn<T extends { readonly share: number }>(of: readonly T[], pick: number): T {
  let left = pick * of.reduce((s, x) => s + x.share, 0)
  for (const x of of) {
    left -= x.share
    if (left < 0) return x
  }
  return of[of.length - 1]!
}

export interface Planted {
  /** Everything put down so far. */
  readonly stands: LandStand[]
  /** Puts something to get behind by each line a player goes by, wherever it runs too long with nothing, and on none of them. */
  readonly cover: (lines: readonly (readonly Vec2[])[]) => void
}

/**
 * What stands on the land besides: along every way something to get behind every few metres, on one side and then the other,
 * and over the banks and in the pens planting, rock and trees where the ground leaves room. None on another way, at a wall's
 * edge, at a place guests stand, or on a pen's round. The same land always gets the same.
 */
export function scattered(site: Site, land: LandLevel, solids: ColliderSet): Planted {
  const g = groundOf(land)
  const out: LandStand[] = []
  const shelf = new Shelf()
  for (const s of land.stands) for (const q of spineOf(s)) shelf.put(q, s.radius + 0.4)
  for (const t of land.things) shelf.put(t.at, thingReach(t) + 0.5)
  for (const l of land.lamps) shelf.put(l.at, 0.8)
  for (const c of land.crossings) for (const p of [c.a, c.b]) shelf.put(p, 1.8)
  for (const p of land.level) shelf.put(p, 2.6)
  for (const r of land.ramps) for (let t = 0; t <= 1; t += 0.2) shelf.put({ x: r.head[0] + (r.foot[0] - r.head[0]) * t, z: r.head[1] + (r.foot[1] - r.head[1]) * t }, r.half + 0.3)
  for (const r of land.runs) {
    const n = Math.ceil(distance(r.a, r.b))
    for (let i = 0; i <= n; i++) shelf.put({ x: r.a.x + ((r.b.x - r.a.x) * i) / n, z: r.a.z + ((r.b.z - r.a.z) * i) / n }, r.kind === 'hedge' ? r.half + 0.5 : 1.2)
  }
  for (const c of land.crossings) if (c.kind === 'deck') for (let t = 0; t <= 1; t += 0.1) shelf.put({ x: c.a.x + (c.b.x - c.a.x) * t, z: c.a.z + (c.b.z - c.a.z) * t }, 0.8)
  for (const p of site.pens) p.ring.forEach((a, i) => {
    const b = p.ring[(i + 1) % p.ring.length]!
    const n = Math.ceil(distance(a, b) / 1.5)
    for (let k = 0; k < n; k++) shelf.put({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }, 0.9)
  })
  // The nearest way of every node and the next nearest, by how far out of each it is.
  const near = new Float32Array(g.cols * g.rows).fill(9)
  const next = new Float32Array(g.cols * g.rows).fill(9)
  const whose = new Int32Array(g.cols * g.rows).fill(-1)
  const wayAt = new Map(land.ways.map((w, i) => [w.id, i]))
  land.ways.forEach((w, n) => {
    for (let s = 0; s + 1 < w.at.length; s++) {
      const [a, b] = [w.at[s]!, w.at[s + 1]!]
      const by = w.half + 4
      for (let z = Math.max(0, Math.ceil(Math.min(a[1], b[1]) - by)); z <= Math.min(g.rows - 1, Math.max(a[1], b[1]) + by); z++)
        for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0]) - by)); x <= Math.min(g.cols - 1, Math.max(a[0], b[0]) + by); x++) {
          const k = z * g.cols + x
          const d = fromSegment(a, b, { x, z }) - w.half * (w.kind === 'stream' ? 1 : 1)
          if (whose[k] === n) near[k] = Math.min(near[k]!, d)
          else if (d < near[k]!) {
            next[k] = near[k]!
            near[k] = d
            whose[k] = n
          } else next[k] = Math.min(next[k]!, d)
        }
    }
  })
  const node = (p: Vec2): number => Math.min(g.rows - 1, Math.max(0, Math.round(p.z))) * g.cols + Math.min(g.cols - 1, Math.max(0, Math.round(p.x)))
  const spots = [...land.clearings]
  /** `close`: it may stand on the level round a big place too, only not in its middle. */
  const free = (s: Pick<LandStand, 'at' | 'radius' | 'half' | 'yaw' | 'kind'>, own: number, close = false): boolean => {
    if (!inside(site.bounds, s.at, -2.5) || site.kept.some((k) => inside(k, s.at, 2.5))) return false
    if (s.kind === 'tree' && site.cables.some(([a, b]) => fromSegment([a.x, a.z], [b.x, b.z], s.at) < CABLE.treesM)) return false
    const spine = spineOf(s)
    const road = own >= 0 && land.ways[own]!.kind === 'road'
    // Between two things that stop you there is room for you, or they would look as if there were (two-3, 1069; two-4, 231): leaves are pushed through, and in a keepers' road
    // a thing stands against its wall.
    const room = isThick(s) || road ? 0 : LAND.passes - 0.4
    for (const q of spine) {
      if (Math.abs(sampleAt(g, q.x, q.z).out) < (road ? -0.15 : 0.95) + s.radius || shelf.meets(q, s.radius + room)) return false
      const k = node(q)
      const other = whose[k] === own ? next[k]! : near[k]!
      if (own >= 0 ? other < s.radius - 0.4 : near[k]! < s.radius + 0.1) return false
      for (const c of collidersIn(solids, { min: { x: q.x - 2.5, z: q.z - 2.5 }, max: { x: q.x + 2.5, z: q.z + 2.5 } }, (x) => x.blocksMove)) if (signedDistance(c.shape, q).distance < s.radius + 0.3 + room) return false
    }
    return !spots.some((c) => distance(c.at, s.at) < (close ? Math.min(5.5, c.radius - 1.5) : c.radius - 1.5))
  }
  const place = (s: LandStand): void => {
    out.push(s)
    for (const q of spineOf(s)) shelf.put(q, s.radius + 0.4)
  }
  // The mouth of a keepers' road into its yard, and the bore of one before its gate, stay open.
  const MOUTH = 4
  for (const w of land.ways) if (w.id.startsWith('road:')) for (const end of [w.at[0]!, w.at.at(-1)!]) shelf.put({ x: end[0], z: end[1] }, MOUTH)
  // ---- beside the ways
  for (const w of land.ways) {
    if (w.kind === 'steps' || w.id.startsWith('ditch:') || w.id.startsWith('ramp:') || (w.kind === 'road' && w.half < LAND.lane.half)) continue
    const own = wayAt.get(w.id)!
    const every = LAND.beside[w.kind]
    let left = every * 0.6
    let since = 0
    let n = 0
    for (let k = 0; k + 1 < w.at.length; k++) {
      const [ax, az] = w.at[k]!
      const [bx, bz] = w.at[k + 1]!
      const l = Math.sqrt((bx - ax) * (bx - ax) + (bz - az) * (bz - az))
      if (l < 0.01) continue
      const u = { x: (bx - ax) / l, z: (bz - az) / l }
      for (; left < l; ) {
        const step = every * (0.8 + 0.4 * hash(Math.round(ax * 7 + left * 3), Math.round(az * 7)))
        const p = { x: ax + u.x * left, z: az + u.z * left }
        const pick = hash(Math.round(p.x * 5), Math.round(p.z * 5) + 71)
        const make = LAND_CHARACTERS[land.zones.length === 0 ? 'wood' : land.zones[zoneAt(land.zones, p)]!.character]
        // Across the way from its edge, as a planter narrows a path: it breaks the sight along it.
        const across = atan2(-u.x, -u.z) + (pick - 0.5) * 0.5
        const walk = w.kind === 'walk' || w.kind === 'drive'
        const tall = walk && make.across.every > 0 && since >= make.across.every
        for (const { every: _e, share: _s, inner, ...s } of tall ? [{ ...make.across, share: 0 }, { ...besides(w.kind, make, pick), every: 0 }] : [{ ...besides(w.kind, make, pick), every: 0 }]) {
          // In a keepers' road, against its wall.
          const off = w.kind === 'road' ? w.half - s.radius - (s.half ?? 0) : inner + s.radius + (s.half ?? 0)
          // One side, else the other, else nothing here.
          let put = false
          for (const side of n % 2 === 0 ? [1, -1] : [-1, 1]) {
            const at = { x: p.x - u.z * off * side, z: p.z + u.x * off * side }
            const yaw = s.half === undefined ? pick * 6.28 : across
            if (!free({ at, yaw, ...s }, own)) continue
            place({ id: `${s.kind}:${w.id}:${n}`, at, yaw, ...s })
            if (inner < 0) since = 0
            put = true
            break
          }
          if (put) break
        }
        n++
        since += step
        left += step
      }
      left -= l
    }
  }
  // ---- the day's own trees, where the ground leaves them room
  site.trees.forEach((at, i) => {
    const s: LandStand = { id: `tree:day:${i}`, kind: 'tree', at, radius: 0.34, top: 9, yaw: hash(i, 3) * 6.28 }
    if (free(s, -1)) place(s)
  })
  // ---- over the banks and in the pens
  const { every, pen: inPens, yard: inYards } = LAND.over
  for (let j = 0; j * every < site.bounds.max.z; j++) {
    for (let i = 0; i * every < site.bounds.max.x; i++) {
      const p = { x: (i + 0.1 + 0.8 * hash(i, j)) * every, z: (j + 0.1 + 0.8 * hash(i + 501, j)) * every }
      const pit = land.pits.find((q) => outOfBox(q.box, 0, p.x, p.z) < 0)
      const pick = hash(i, j + 901)
      const yaw = hash(i + 9, j + 5) * 6.28
      if (pit !== undefined && hash(i + 3, j + 311) > (pit.pen !== undefined ? inPens : inYards)) continue
      const zone = land.zones.length === 0 ? null : land.zones[zoneAt(land.zones, p)]!
      const kind = pit !== undefined && pit.pen === undefined ? (pick < 0.4 ? 'stack' : pick < 0.65 ? 'skip' : 'crates') : drawn(pit !== undefined ? PEN_OVER : LAND_CHARACTERS[zone?.character ?? 'wood'].over, pick).kind
      const s = standOf(kind, hash(i + 77, j + 33), yaw)
      if (free({ at: p, ...s }, -1)) place({ id: `${kind}:${i}:${j}`, at: p, ...s })
    }
  }
  // ---- by the lines a player goes by across a zone
  const hides = (o: LandStand): boolean => o.kind !== 'tree' && o.top >= 0.95
  const cover = (lines: readonly (readonly Vec2[])[]): void => {
    const C = LAND.cover
    const kept = new Shelf()
    for (const l of lines) for (let i = 0; i + 1 < l.length; i++) {
      const n = Math.ceil(distance(l[i]!, l[i + 1]!) / 0.7)
      for (let k = 0; k <= n; k++) kept.put({ x: l[i]!.x + ((l[i + 1]!.x - l[i]!.x) * k) / n, z: l[i]!.z + ((l[i + 1]!.z - l[i]!.z) * k) / n }, C.clear)
    }
    for (const line of lines) coverOne(line, kept)
  }
  /** What of `out` hides, by squares of 6 metres. */
  const hiding = new Map<number, LandStand[]>(), HIDES = 6
  let sorted = 0
  const hidden = (p: Vec2): boolean => {
    for (; sorted < out.length; sorted++) {
      const o = out[sorted]!, k = Math.floor(o.at.z / HIDES) * 4096 + Math.floor(o.at.x / HIDES)
      if (!hides(o)) continue
      const had = hiding.get(k)
      if (had === undefined) hiding.set(k, [o])
      else had.push(o)
    }
    const i = Math.floor(p.x / HIDES), j = Math.floor(p.z / HIDES)
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) for (const o of hiding.get((j + dj) * 4096 + i + di) ?? []) {
      if (Math.abs(o.at.x - p.x) < HIDES && Math.abs(o.at.z - p.z) < HIDES && distance(o.at, p) - (o.half ?? 0) * 0.6 - o.radius < LAND.cover.near) return true
    }
    return false
  }
  const coverOne = (line: readonly Vec2[], kept: Shelf): void => {
    const C = LAND.cover
    let bare = 0
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!]
      const l = distance(a, b)
      const u = scale({ x: b.x - a.x, z: b.z - a.z }, 1 / Math.max(1e-6, l))
      for (let t = 0; t < l; t += 1) {
        const p = add(a, scale(u, t))
        if (hidden(p)) {
          bare = 0
          continue
        }
        if (++bare < C.every) continue
        const pit = land.pits.find((q) => outOfBox(q.box, 0, p.x, p.z) < 0)
        const make = LAND_CHARACTERS[land.zones[zoneAt(land.zones, p)]!.character]
        const pick = hash(Math.round(p.x * 5) + 13, Math.round(p.z * 5))
        const kind = pit === undefined ? drawn([...make.walk, ...make.track].filter((k) => k.top >= 1.2), pick).kind : pit.pen === undefined ? 'crates' : 'rock'
        const yaw = atan2(-u.x, -u.z) + (pick - 0.5) * 0.8
        let put = false
        for (const size of [0.45, 0.1]) for (const side of pick < 0.5 ? [1, -1] : [-1, 1]) for (const off of [1, 1.5, 2.1]) {
          if (put) break
          const s = standOf(kind, size, yaw)
          const reach = s.radius + (s.half ?? 0) + off
          const at = { x: p.x - u.z * reach * side, z: p.z + u.x * reach * side }
          const k = node(at)
          // A keepers' road has its own, against its walls, and a drain's ditch and a way up are no wider than you: another would shut them (a furnished zoo's drain had a
          // rock in its ditch: one crept out into a hole).
          if (whose[k]! >= 0 && near[k]! < s.radius + (s.half ?? 0) && /^(road|ditch|ramp|steps):/.test(land.ways[whose[k]!]!.id)) continue
          if (spineOf({ at, ...s }).some((q) => kept.meets(q, s.radius)) || !free({ at, ...s }, near[k]! < s.radius ? whose[k]! : -1, true)) continue
          place({ id: `${kind}:by:${Math.round(p.x)}:${Math.round(p.z)}`, at, ...s })
          put = true
        }
        if (put) bare = 0
      }
    }
  }
  return { stands: out, cover }
}

/** What is found beside a way of this kind in a zone of this make: a stream its boulders and trunks, a keepers' road its bales and skips. */
function besides(kind: LandWay['kind'], make: (typeof LAND_CHARACTERS)['wood'], pick: number): (typeof LAND_CHARACTERS)['wood']['walk'][number] {
  if (kind === 'stream') return pick < 0.35 ? { kind: 'log', radius: 0.45, half: 1.8, top: 1.05, inner: 0.8, share: 0 } : { kind: 'rock', radius: 0.95 + 0.4 * pick, top: 1.35 + 0.5 * pick, inner: 0.95, share: 0 }
  if (kind === 'road') return pick < 0.6 ? { kind: 'stack', radius: 0.95, top: 1.3, inner: 0, share: 0 } : { kind: 'crates', radius: 0.7, half: 0.5, top: 1.3, inner: 0, share: 0 }
  return drawn(kind === 'track' ? make.track : make.walk, pick)
}

/** One thing on open ground, by what it is and how big the draw has it. */
export function standOf(kind: LandStand['kind'], size: number, yaw: number): Omit<LandStand, 'id' | 'at'> {
  const radius = 1.1 + 0.9 * size
  switch (kind) {
    case 'tree': return { kind, radius: 0.34, top: 9, yaw }
    case 'thicket': return { kind, radius: radius + 0.2, top: 1.5, yaw }
    case 'reeds': return { kind, radius: radius + 0.2, top: 2.1, yaw }
    case 'slab': return { kind, radius: 0.7 + 0.3 * size, half: 1 + size, top: 1.2 + size, yaw }
    case 'crates': return { kind, radius: 0.8, half: 0.6 + size, top: 1.2 + 0.9 * size, yaw }
    case 'stack': return { kind, radius: 1.2, top: size > 0.5 ? 1.9 : 1.3, yaw }
    case 'skip': return { kind, radius: 0.85, half: 1.05, top: 1.35, yaw }
    case 'log': return { kind, radius: 0.5, half: 1.8 + size, top: 1.1, yaw }
    default: return { kind, radius, top: 1 + radius * 0.75, yaw }
  }
}


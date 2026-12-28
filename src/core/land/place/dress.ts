/**
 * What stands on the land: what the day has beside his walks, at the place it has it there, with the walk's lamps; the clumps of the open ground and the trees of its woods, the same by day; earth and
 * planting in the sunk pens; and nothing else (the owner, 2026-12-27: what is there at night is the land's, or he built it, or the escape left it there: chaos.ts).
 */
import type { LandCrossing, LandLamp, LandLevel, LandStand, LandThing, LandWay, LandZone } from '../../../contract/land.ts'
import { CABLE } from '../../data/ownNight.ts'
import { LAND, PEN_OVER } from '../../data/land.ts'
import { partsOfGrowth } from '../../frontback/growth.ts'
import { collidersIn, type ColliderSet } from '../../geom/colliders.ts'
import { cos, sin } from '../../geom/exactMath.ts'
import { signedDistance } from '../../geom/shapes.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { groundOf, hash, isThick, outOfBox, sampleAt } from '../ground.ts'
import { outOfCuts, type Cuts } from './cuts.ts'
import { inside, middleOf, type Site } from './site.ts'
import { fromSegment, onto } from './route.ts'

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
  readonly beds: LandStand[]
}

/** What shapes the ground it stands on: laid before the grids are built. */
export function furnish(site: Site, cuts: Cuts, ways: readonly LandWay[], crossings: readonly LandCrossing[], solids: ColliderSet): Furniture {
  const out: Furniture = { things: [], lamps: [], mounds: [], clearings: [], beds: [] }
  const offDecks = (p: Vec2, by: number): boolean => crossings.every((c) => fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) > c.half + by)
  const offSolids = (p: Vec2, by: number): boolean => collidersIn(solids, { min: { x: p.x - by, z: p.z - by }, max: { x: p.x + by, z: p.z + by } }, (c) => c.blocksMove).every((c) => signedDistance(c.shape, p).distance > by)
  /** Where the night has dug, bridged or built there is no room for it; else it stands where it stood. */
  const room = (p: Vec2, r: number): boolean => outOfCuts(cuts, p) > r + 0.4 && offDecks(p, r + 0.2) && offSolids(p, r) && !site.kept.some((b) => inside(b, p, r)) && !(site.leaves && inside(site.leaves, p, r)) && ways.every((w) => (w.kind !== 'stream' && w.kind !== 'steps') || onto(w.at, p).d > w.half + r)

  for (const e of site.day.beside) {
    if (e.asset === 'prop.flowerbed') {
      if (room(e.at, 0.8)) out.beds.push({ id: `bed:${e.key}`, kind: 'bed', at: e.at, radius: 0.8, half: 1.6, top: 1.12, yaw: e.facing })
      continue
    }
    if (!(e.asset in LAND.things)) continue
    const t: LandThing = { id: e.key, asset: e.asset as LandThing['asset'], at: e.at, facing: e.facing, ...(e.variant === 0 ? {} : { variant: e.variant }) }
    if (!room(e.at, LAND.things[t.asset] === null ? 0.3 : thingReach(t))) continue
    out.things.push(t)
    if (LAND.things[t.asset] !== null) out.clearings.push({ at: e.at, radius: thingReach(t) + 0.7 })
  }
  for (const l of site.day.lamps) if (room(l.at, 0.4)) out.lamps.push({ at: l.at, on: site.burn.has(l.cell) })

  // ---- earth: the site's own ridges, and hills in the pens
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
    heapIn(p.box, Math.max(2, Math.round(area / H.each)), H.radius, H.rise, (p.id as number) * 131 + 7, [...p.level.map((at) => ({ at, r: 3 })), ...ramps, ...ring])
  }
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

/** The clumps of the open ground, each part where the day has it; the woods' own trees; and in the sunk pens the rock, planting and trunks their animals have. */
export function grown(site: Site, land: LandLevel, cuts: Cuts, solids: ColliderSet): LandStand[] {
  const g = groundOf(land)
  const out: LandStand[] = [], inACable = (p: Vec2): boolean => site.cables.some(([a, b]) => fromSegment([a.x, a.z], [b.x, b.z], p) < CABLE.treesM)
  for (const c of site.day.growth) partsOfGrowth(c).forEach((p, i) => {
    const s: LandStand = { id: `grown:${c.cell}:${i}`, kind: p.kind, at: { x: p.x, z: p.z }, radius: p.radius, top: p.top, yaw: p.yaw, ...(p.half === undefined ? {} : { half: p.half }) }
    if (spineOf(s).every((q) => sampleAt(g, q.x, q.z).out > 0.2 && !site.kept.some((b) => inside(b, q, p.radius)))) out.push(s)
  })
  site.trees.forEach((at, i) => {
    if (outOfCuts(cuts, at) < 0.9 || inACable(at) || site.kept.some((b) => inside(b, at, 0.4))) return
    out.push({ id: `tree:day:${i}`, kind: 'tree', at, radius: 0.34, top: 9, yaw: hash(i, 3) * 6.28 })
  })
  // ---- in the pens
  const shelf = new Shelf()
  for (const p of land.level) shelf.put(p, 2.6)
  for (const r of land.ramps) for (let t = 0; t <= 1; t += 0.2) shelf.put({ x: r.head[0] + (r.foot[0] - r.head[0]) * t, z: r.head[1] + (r.foot[1] - r.head[1]) * t }, r.half + 0.3)
  for (const s of out) for (const q of spineOf(s)) shelf.put(q, s.radius + 0.4)
  for (const p of site.pens) p.ring.forEach((a, i) => {
    const b = p.ring[(i + 1) % p.ring.length]!
    const n = Math.ceil(distance(a, b) / 1.5)
    for (let k = 0; k < n; k++) shelf.put({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }, 0.9)
  })
  const free = (s: Pick<LandStand, 'at' | 'radius' | 'half' | 'yaw' | 'kind'>): boolean => {
    // Between two things that stop you there is room for you, or they would look as if there were (two-3, 1069; two-4, 231): leaves are pushed through.
    const room = isThick(s) ? 0 : LAND.passes - 0.4
    for (const q of spineOf(s)) {
      if (Math.abs(sampleAt(g, q.x, q.z).out) < 0.95 + s.radius || shelf.meets(q, s.radius + room)) return false
      for (const c of collidersIn(solids, { min: { x: q.x - 2.5, z: q.z - 2.5 }, max: { x: q.x + 2.5, z: q.z + 2.5 } }, (x) => x.blocksMove)) if (signedDistance(c.shape, q).distance < s.radius + 0.3 + room) return false
    }
    return !land.clearings.some((c) => distance(c.at, s.at) < c.radius - 1.5)
  }
  const { every, pen: share } = LAND.over
  for (const pit of land.pits) if (pit.pen !== undefined && pit.y < 0) {
    for (let j = Math.floor(pit.box.min.z / every); j * every < pit.box.max.z; j++) for (let i = Math.floor(pit.box.min.x / every); i * every < pit.box.max.x; i++) {
      const at = { x: (i + 0.1 + 0.8 * hash(i, j)) * every, z: (j + 0.1 + 0.8 * hash(i + 501, j)) * every }
      if (outOfBox(pit.box, 0, at.x, at.z) >= 0 || hash(i + 3, j + 311) > share) continue
      const { kind } = drawn(PEN_OVER, hash(i, j + 901)), s = standOf(kind, hash(i + 77, j + 33), hash(i + 9, j + 5) * 6.28)
      if ((kind === 'tree' && inACable(at)) || !free({ at, ...s })) continue
      out.push({ id: `${kind}:${i}:${j}`, at, ...s })
      for (const q of spineOf({ at, ...s })) shelf.put(q, s.radius + 0.4)
    }
  }
  return out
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


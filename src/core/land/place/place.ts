/**
 * The land by rule (R255, R263; docs/design/round-13/land-by-rule.md): any park's night ground, from what its player placed.
 * `landOf` reads the park once (site.ts), digs (cuts.ts), lays the lines feet go by (paths.ts) and the ways water goes
 * (drains.ts), and stands on what is left what each zone is made of (dress.ts). Pure: the same level and park give the same
 * land on every machine. `landColliders` and `flatKept` say what of it stops a body or an eye, and what of the flat
 * night's own still does.
 */
import type { PenId } from '../../../contract/ids.ts'
import type { LandCharacter, LandLevel, LandWay, LandZone } from '../../../contract/land.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { ParkState } from '../../../contract/park.ts'
import { LAND } from '../../data/land.ts'
import { atan2, cos, sin } from '../../geom/exactMath.ts'
import { createColliderSet } from '../../geom/colliders.ts'
import { shapeBounds, signedDistance, type Collider, type Shape } from '../../geom/shapes.ts'
import { add, distance, forward, scale, type Vec2 } from '../../geom/vec2.ts'
import { cellCentreWorld } from '../../ids.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { groundOf, isThick, outOfBox, sampleAt, sideOf } from '../ground.ts'
import { dig, yardMiddle, type Cuts } from './cuts.ts'
import { drainsOf } from './drains.ts'
import { furnish, runsOf, scattered, zoneAt } from './dress.ts'
import { layTracks, layWalks, rolled, streamsOf } from './paths.ts'
import { Tiles } from './route.ts'
import { siteOf, type Site } from './site.ts'
import { waysAcross } from './across.ts'

/** What of the flat night never stands on the land: the river is waded, and what grew or stood along the walk is laid again. */
const GONE = /^(water|trunk|body):/

export function landOf(level: BreachLevel, park: ParkState): LandLevel | null {
  const site = siteOf(level, park)
  if (site.pens.length === 0) return null
  const stays = level.geometry.colliders.filter((c) => c.blocksMove && !GONE.test(c.id))
  const solids = createColliderSet(stays.filter((c) => !c.id.startsWith('site:')))
  const streams = streamsOf(site)
  const tiles = new Tiles(site.bounds)
  for (const c of stays) {
    const b = shapeBounds(c.shape)
    // Big shapes are asked for along themselves, not over their whole box.
    if (c.id.startsWith('site:')) continue
    tiles.solid(b, (p) => signedDistance(c.shape, p).distance)
  }
  for (const p of site.pens) tiles.solid(p.box, (q) => outOfBox(p.box, 0, q.x, q.z))
  for (const p of site.pads) tiles.solid(p.box, (q) => outOfBox(p.box, p.round, q.x, q.z))
  // The guard's post and the airfield are crossed by a walk and by nothing dug.
  for (const s of streams) tiles.line(s.at, s.half + 4, LAND.price.stream)
  const digging = new Tiles(site.bounds)
  digging.clear.set(tiles.clear)
  digging.laid.set(tiles.laid)
  for (const s of site.spots) digging.solid({ min: s.at, max: s.at }, (p) => distance(p, s.at) - s.radius + 1.5)
  const cuts = dig(site, digging)
  for (const w of cuts.ways) tiles.line(w.at, w.half + 1.2, LAND.price.road)
  for (const y of cuts.yards) tiles.over(y, 1, (k) => { tiles.laid[k] = LAND.price.road })
  const walks = layWalks(site, tiles, cuts, streams)
  const tracks = layTracks(site, tiles, cuts, streams, walks)
  const drains = drainsOf(site, tiles, cuts, [...walks.ways, ...tracks.ways], streams, [...walks.crossings, ...tracks.crossings])
  const dug: Cuts = { ...cuts, pits: [...cuts.pits, ...drains.pits] }
  const crossings = [...walks.crossings, ...tracks.crossings, ...drains.pipes]
  const lines = rolled(site, dug, [...streams, ...drains.ways], crossings, [...walks.ways, ...tracks.ways], tiles)
  const ways: LandWay[] = [...lines, ...cuts.ways, ...streams, ...drains.ways]
  const makes = charactersOf(site)
  const zones: LandZone[] = site.zones.map((z, i) => ({ character: makes[i]!, box: z.box, pens: z.pens.map((p) => p.id), yard: yardMiddle(z, cuts.yards[i]!), ways: [] }))
  const furniture = furnish(site, tiles, dug, [...lines, ...streams, ...drains.ways], crossings, solids, zones)
  const runs = [...drains.runs, ...runsOf(site, dug, [...lines, ...streams, ...drains.ways], crossings, zones, furniture, solids)]
  const { min, max } = site.bounds
  const bare: LandLevel = {
    bounds: site.bounds, sheet: site.bounds,
    rim: [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }],
    pits: dug.pits, ways, crossings, clearings: [...site.spots, ...furniture.clearings], pads: site.pads, level: dug.level, ramps: dug.ramps, mounds: furniture.mounds,
    stands: [...furniture.marks, ...furniture.beds], runs, things: furniture.things, lamps: furniture.lamps, rounds: [], zones, haha: dug.haha,
    stops: [
      ...crossings.filter((c) => c.kind === 'deck').map((c) => ({ at: { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, why: 'bridge' as const })),
      ...cuts.heads.map((h) => ({ at: h.at, why: 'ramp' as const })),
      ...streams.flatMap((s) => s.at.filter((_, i) => i % 6 === 3).map(([x, z]) => ({ at: { x, z }, why: 'water' as const }))),
      ...zones.map((z) => ({ at: z.yard, why: 'yard' as const })),
    ],
  }
  const stood: LandLevel = { ...bare, stands: [...bare.stands, ...scattered(site, bare, solids)] }
  return { ...stood, zones: zones.map((z, i) => ({ ...z, ways: waysAcross(site, level, stood, dug, drains, solids, i) })) }
}

/**
 * What each zone is known by: for every make, how much of what it comes from each zone has beside the others (its share over
 * the park's middle one); the strongest claim first, and no make given twice while there is another.
 */
function charactersOf(site: Site): LandCharacter[] {
  const count = site.zones.map(() => ({ garden: 1, wood: 0.3, quarry: 0, works: 0.3, water: 0.3, heaps: 0.5 }))
  if (count.length === 0) return []
  site.use.forEach((u, c) => {
    const n = count[zoneAt(site.zones, cellCentreWorld(c as SiteCell, site.m))]!
    if (u === 'walk') n.garden += 1
    if (u === 'forest') n.wood += 3
    if (u === 'water') n.water += 3
    if (u === 'square') n.works += 3
    if (u === 'road') n.works += 1
    if (u === 'open') n.heaps += 1
  })
  site.zones.forEach((z, i) => { count[i]!.quarry = z.pens.reduce((s, p) => s + ((p.box.max.x - p.box.min.x) * (p.box.max.z - p.box.min.z)) / 1000 * (p.tier === 3 ? 1.5 : 1), 0) })
  const kinds = Object.keys(count[0]!) as LandCharacter[]
  const claims = kinds.flatMap((kind) => {
    const all = count.map((n) => n[kind])
    const mean = all.reduce((s, x) => s + x, 0) / all.length
    return all.map((x, zone) => ({ kind, zone, claim: x / mean }))
  }).sort((a, b) => b.claim - a.claim || a.zone - b.zone || kinds.indexOf(a.kind) - kinds.indexOf(b.kind))
  const out: (LandCharacter | null)[] = count.map(() => null)
  while (out.includes(null)) {
    const given = new Set<LandCharacter>()
    for (const c of claims) {
      if (out[c.zone] !== null || given.has(c.kind)) continue
      out[c.zone] = c.kind
      given.add(c.kind)
    }
  }
  return out as LandCharacter[]
}

/** How far down a pen's floor lies; 0 for one that stands level. */
export const depthOf = (land: Pick<LandLevel, 'pits'>, pen: PenId): number => -(land.pits.find((p) => p.pen === pen)?.y ?? 0)

// ---------------------------------------------------------------- what stops a body or an eye

/** Whether something of the flat night still stands on the land: not the river, nor what the land lays again, nor a fence on a side guests look in from. */
export function flatKept(land: LandLevel, c: Collider): boolean {
  if (GONE.test(c.id)) return false
  const [kind, pen] = c.id.split(':')
  const b = shapeBounds(c.shape)
  const middle = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
  if (kind === 'groundFence') return !land.pits.some((p) => p.pen === undefined && outOfBox(p.box, 0, middle.x, middle.z) < 1)
  if (kind !== 'fence' && kind !== 'gate') return true
  if (c.id.endsWith(':keeper')) return true
  const pit = land.pits.find((p) => p.pen !== undefined && (p.pen as number) === Number(pen))
  const open = land.haha.find((h) => (h.pen as number) === Number(pen))?.sides
  return pit === undefined || open === undefined || !open.includes(sideOf(pit, middle))
}

/** The body of a stand on the land from outside: how round it is on the ground. */
const bodyOf = (at: Vec2, yaw: number, half: number, radius: number): Shape => {
  if (half === 0) return { kind: 'circle', center: at, radius }
  const u = { x: cos(yaw), z: -sin(yaw) }
  return { kind: 'wall', a: add(at, scale(u, -half)), b: add(at, scale(u, half)), thickness: radius * 2 }
}

/** Everything the land stands, as bodies: each hides what is behind it from its foot up to its top (`band`, world metres). */
export function landColliders(level: Pick<BreachLevel, 'room'>, land: LandLevel): Collider[] {
  const g = groundOf(land)
  const foot = (p: Vec2): number => {
    const s = sampleAt(g, p.x, p.z)
    return s.out < 0 ? s.floor : s.top
  }
  const body = (id: string, shape: Shape, at: Vec2, top: number, more: Partial<Collider> = {}): Collider => {
    const y = foot(at)
    return { id: `land:${id}`, shape, blocksMove: true, blocksSight: top > 0, ...(top > 0 ? { band: { from: y - 0.5, to: y + top } } : {}), ...more }
  }
  const post = (id: string, at: Vec2, radius: number): Collider => body(id, { kind: 'circle', center: at, radius }, at, 0)
  const out: Collider[] = []
  for (const s of land.stands) {
    if (isThick(s)) out.push(body(s.id, { kind: 'circle', center: s.at, radius: s.radius * 0.85 }, s.at, s.top, { blocksMove: false, soft: LAND.thicketMetres }))
    else out.push(body(s.id, bodyOf(s.at, s.yaw, s.half ?? 0, s.kind === 'rock' ? s.radius * 0.92 : s.radius), s.at, s.top))
  }
  for (const t of land.things) {
    const b = LAND.things[t.asset]
    if (b !== null) out.push(body(t.id, bodyOf(t.at, t.facing, b.half, b.radius), t.at, b.top))
  }
  for (const r of land.runs) {
    const mid = scale(add(r.a, r.b), 0.5)
    if (r.kind === 'hedge') out.push(body(r.id, { kind: 'wall', a: r.a, b: r.b, thickness: r.half * 2 }, mid, r.top))
    if (r.kind === 'rail') out.push(post(`${r.id}:a`, r.a, 0.18), post(`${r.id}:b`, r.b, 0.18))
    if (r.kind === 'slip') {
      const n = Math.round(distance(r.a, r.b) / LAND.slip.every)
      for (let i = 0; i <= n; i++) out.push(post(`${r.id}:${i}`, add(r.a, scale(add(r.b, scale(r.a, -1)), i / n)), r.half))
    }
  }
  land.lamps.forEach((l, i) => out.push(post(`lamp:${i}`, l.at, LAND.post)))
  // The prototype's one room has no bodies of its own above ground (home/rooms' zones do).
  level.room?.hatches.forEach((h, i) => {
    const to = forward(h.facing)
    const at = { x: h.at.x + to.x * LAND.hatch.back, z: h.at.z + to.z * LAND.hatch.back }
    out.push(body(`hatch:${i}`, bodyOf(at, atan2(-to.x, -to.z), LAND.hatch.half, LAND.hatch.radius), at, LAND.hatch.top))
  })
  if (level.room !== undefined) out.push(post('mast', level.room.mast.at, LAND.mast))
  return out
}


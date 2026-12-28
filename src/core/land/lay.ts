/**
 * The land by rule (R255, R263; docs/design/round-13/land-by-rule.md): any park's night ground, from what its player placed.
 * `landOf` reads the park once (site.ts), digs (cuts.ts), lays the lines feet go by (paths.ts) and the ways water goes
 * (drains.ts), and stands on what is left what each zone is made of (dress.ts). Pure: the same level and park give the same
 * land on every machine. `landColliders` and `flatKept` say what of it stops a body or an eye, and what of the flat
 * night's own still does.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { PenId } from '../../contract/ids.ts'
import * as exact from '../geom/exactMath.ts'
import type { LandCharacter, LandLevel, LandRun, LandWay, LandZone, LandStand } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import { LAND } from '../data/land.ts'
import { cos, sin } from '../geom/exactMath.ts'
import { createColliderSet, type ColliderSet } from '../geom/colliders.ts'
import { gapTo, shapeBounds, signedDistance, type Collider, type Shape } from '../geom/shapes.ts'
import { onTheTownsRoad } from '../breach/gateWay.ts'
import { openingGround } from '../breach/outPlace.ts'
import { townGround } from '../breach/townWall.ts'
import { standBodies, thingPieces } from './bodies.ts'
import { standLies } from './rests.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { alongWay, groundOf, isThick, outOfBox, sampleAt, sideOf, surfaceAt, type Ground } from './ground.ts'
import { bridgedOver, dig, yardMiddle, type Cuts } from './place/cuts.ts'
import { drainsOf } from './place/drains.ts'
import { furnish, runsOf, scattered, zoneAt } from './place/dress.ts'
import { layDoors, layTracks, layWalks, rolled, streamsOf, type Paths } from './place/paths.ts'
import { Tiles } from './place/route.ts'
import { decksOf, SIDES, siteOf, type Site, type SitePen } from './place/site.ts'
import { LAND_ENDS } from '../data/wild.ts'
import { outsOf } from './outs.ts'
import { waysAcross } from './place/across.ts'
import { GONE_ON_LAND } from './gone.ts'

/** The site with these pens level with the ground round them. */
function standingLevel(site: Site, pens: readonly SitePen['id'][]): Site {
  if (pens.length === 0) return site
  const up = (p: SitePen): SitePen => (pens.includes(p.id) ? { ...p, sunk: false } : p)
  return { ...site, pens: site.pens.map(up), zones: site.zones.map((q) => ({ ...q, pens: q.pens.map(up) })) }
}

/** Half as long as a deck's bench, and a hand. */
const BENCH = 1.05
/** What of a land hangs on the level alone, and not on which pens are sunk: read once however often it is dug. */
interface Unbroken { readonly park: ParkState; readonly site: Site; readonly stays: readonly Collider[]; readonly solids: ColliderSet; readonly streams: LandWay[]; readonly ground: Tiles }
const unbroken = new WeakMap<BreachLevel, Unbroken>()
function unbrokenOf(level: BreachLevel, park: ParkState): Unbroken {
  const had = unbroken.get(level)
  if (had !== undefined && had.park === park) return had
  const site = siteOf(level, park)
  const stays = level.geometry.colliders.filter((c) => c.blocksMove && !GONE_ON_LAND.test(c.id))
  // The benches the night draws beside its decks have their bodies only once all of it is laid (heights.ts): a kiosk stood round one, sunshades over others, and one in the mouth of a drain.
  const benches = site.benches.map((at, i): Collider => ({ id: `bench:${i}`, shape: { kind: 'circle', center: at, radius: BENCH }, blocksMove: true, blocksSight: false }))
  const solids = createColliderSet([...stays.filter((c) => !c.id.startsWith('site:')), ...benches])
  const streams = streamsOf(site)
  const ground = new Tiles(site.bounds)
  for (const c of stays) {
    const b = shapeBounds(c.shape)
    // Big shapes are asked for along themselves, not over their whole box.
    if (c.id.startsWith('site:')) continue
    ground.solid(b, (p) => gapTo(c.shape, p.x, p.z))
  }
  for (const p of site.pens) ground.solid(p.box, (q) => outOfBox(p.box, 0, q.x, q.z))
  for (const p of site.pads) ground.solid(p.box, (q) => outOfBox(p.box, p.round, q.x, q.z))
  // The guard's post and the airfield are crossed by a walk and by nothing dug.
  for (const s of streams) ground.line(s.at, s.half + 4, LAND.price.stream)
  const of: Unbroken = { park, site, stays, solids, streams, ground }
  unbroken.set(level, of)
  return of
}

/**
 * What stands on a walk leaves room to go by it (playtest far-5, 163, 165: "a slalom, six in a hundred metres, black against black", and he walked into two): what a zone puts across a walk to break
 * the sight along it reached past its middle. On the night across the island it ends `LAND.passes` and a little short of the middle, its other end where it was, and the end toward him is painted.
 */
export function passable(land: LandLevel): LandLevel {
  const walks = land.ways.filter((w) => w.kind === 'walk' || w.kind === 'drive'), clear = LAND.across.clear
  return {
    ...land, stands: land.stands.map((s): LandStand => {
      if (isThick(s) || s.kind === 'mark' || s.kind === 'tree') return s
      const half = s.half ?? 0, long = { x: cos(s.yaw), z: -sin(s.yaw) }
      const w = walks.find((q) => s.id.startsWith(`${s.kind}:${q.id}:`))
      if (w === undefined) return s
      const ends = ([1, -1] as const).map((k) => ({ k, d: alongWay(w, s.at.x + long.x * half * k, s.at.z + long.z * half * k).d })), near = ends[0]!.d < ends[1]!.d ? ends[0]! : ends[1]!
      // How far it reaches toward the middle, the nearest of it; a thing as long as it is wide gives way all round.
      const over = clear - (near.d - s.radius)
      if (over <= 0.05) return s
      if (half === 0) { const r = Math.max(0.8, s.radius - over / 2), to = sub(s.at, onWay(w, s.at)), l = Math.max(0.01, distance(to, { x: 0, z: 0 })); return { ...s, radius: r, top: Math.min(s.top, r * 1.6), at: add(s.at, scale(to, over / 2 / l)) } }
      const cut = Math.min(over, 2 * half - 0.6)
      return { ...s, half: half - cut / 2, at: add(s.at, scale(long, (-near.k * cut) / 2)), end: near.k }
    }),
  }
}
/**
 * R386 (playtest far-7, 2067 to 2108: "so dark that I walked my face into crates and walls again and again ... Felt clumsy, not frightening. Worst stretch"): what stands in a keepers' lane stood across it, from its
 * wall to a hand's breadth short of its middle, by turns from either side. On the night across the island it stands along the wall, so that whoever keeps to the middle meets nothing; none stands
 * where a way up, a drain or a gate opens; and along the foot of its walls stand the road's own painted posts, which give back the little light he has and show which way it runs.
 */
export function clearLanes(land: LandLevel): LandLevel {
  const lanes = land.ways.filter((w) => w.kind === 'road' && w.id.startsWith('road:') && w.half >= LAND.lane.half), K = LAND.laneSide
  if (lanes.length === 0) return land
  const mouths = [...land.ways.filter((w) => w.kind === 'steps' || w.id.startsWith('ramp:') || w.id.startsWith('ditch:')).flatMap((w) => [w.at[0]!, w.at.at(-1)!]).map(([x, z]) => ({ x, z })), ...land.crossings.filter((c) => c.kind === 'pipe').flatMap((c) => [c.a, c.b]), ...land.level]
  const stands = land.stands.flatMap((s): LandStand[] => {
    const w = lanes.find((q) => s.id.startsWith(`${s.kind}:${q.id}:`))
    if (w === undefined || (s.kind !== 'crates' && s.kind !== 'stack')) return [s]
    const on = onWay(w, s.at), off = distance(on, s.at), out = off < 1e-6 ? { x: 1, z: 0 } : scale(sub(s.at, on), 1 / off), deep = K.deep
    const at = add(on, scale(out, w.half - deep - K.gap))
    return mouths.some((p) => distance(p, at) < K.mouth) ? [] : [{ ...s, kind: 'crates', radius: K.deep, half: s.kind === 'stack' ? 0.8 : 0.5, at, yaw: exact.atan2(-out.x, -out.z) }]
  })
  const stakes = lanes.flatMap((w) => {
    const out: { at: Vec2; yaw: number }[] = []
    let left: number = K.posts / 2, hand = 1
    for (let i = 0; i + 1 < w.at.length; i++) {
      const [ax, az] = w.at[i]!, [bx, bz] = w.at[i + 1]!, l = distance({ x: ax, z: az }, { x: bx, z: bz })
      if (l < 0.01) continue
      const u = { x: (bx - ax) / l, z: (bz - az) / l }
      for (; left < l; left += K.posts, hand = -hand) {
        const at = { x: ax + u.x * left - u.z * hand * (w.half - K.post), z: az + u.z * left + u.x * hand * (w.half - K.post) }
        if (mouths.every((p) => distance(p, at) > K.mouth) && stands.every((s) => distance(s.at, at) > s.radius + (s.half ?? 0) + 0.3) && lanes.every((o) => o === w || alongWay(o, at.x, at.z).d > o.half)) out.push({ at, yaw: exact.atan2(u.x, u.z) })
      }
      left -= l
    }
    return out
  })
  return { ...land, stands, stakes: [...(land.stakes ?? []), ...stakes] }
}

/** The nearest place of a way's middle. */
function onWay(w: LandWay, p: Vec2): Vec2 {
  let best = { d: Infinity, at: p }
  for (let i = 0; i + 1 < w.at.length; i++) {
    const [ax, az] = w.at[i]!, [bx, bz] = w.at[i + 1]!, l = (bx - ax) * (bx - ax) + (bz - az) * (bz - az), t = l === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l)), at = { x: ax + (bx - ax) * t, z: az + (bz - az) * t }
    if (distance(at, p) < best.d) best = { d: distance(at, p), at }
  }
  return best.at
}

/** No heap of earth lies where a footbridge goes over: under one he had to creep, and stuck (playtest far-5, 4342 to 4345). The night across the island alone; a park's own ground stays. */
export const openUnder = (land: LandLevel): LandLevel => {
  const decks = land.crossings.filter((c) => c.kind === 'deck')
  const mounds = land.mounds.filter((m) => decks.every((c) => gapTo({ kind: 'wall', a: c.a, b: c.b, thickness: 2 * c.half }, m.at.x, m.at.z) > m.radius * 0.8))
  return mounds.length === land.mounds.length ? land : { ...land, mounds }
}

/** The hedges that stand across a walk cut down to a standing man's chest (LAND.hedge.low); those along it as they are. */
export const lowHedges = (land: LandLevel): LandLevel => ({ ...land, runs: land.runs.map((r) => (r.kind === 'hedge' && acrossAWalk(land, r) ? { ...r, top: LAND.hedge.low } : r)) })
const acrossAWalk = (land: LandLevel, r: LandRun): boolean => {
  const mid = scale(add(r.a, r.b), 0.5)
  return land.ways.some((w) => w.kind === 'walk' && alongWay(w, mid.x, mid.z).d < w.half)
}

export function landOf(level: BreachLevel, park: ParkState, raised: readonly SitePen['id'][] = []): LandLevel | null {
  const { site: whole, stays, solids, streams, ground } = unbrokenOf(level, park)
  let site = standingLevel(whole, raised)
  if (site.pens.length === 0) return null
  // What is dug, and the guests' and the keepers' lines over it. A pen that cannot be left by its keepers' gate stands level with the ground
  // outside it, and all of it is laid again round that.
  const laidOver = (over: Tiles): { readonly cuts: Cuts; readonly walks: Paths; readonly tracks: Paths } => {
    const digging = over.copy()
    for (const b of townGround(level)) digging.solid(b, (p) => outOfBox(b, 0, p.x, p.z))
    for (const s of site.spots) digging.solid({ min: s.at, max: s.at }, (p) => distance(p, s.at) - (s.keep ?? s.radius - 1.5))
    const cuts = dig(site, digging)
    // A walk goes over a road on a footbridge; over a flight of steps its rail would stand where they come up, so it keeps off a gate's own court too.
    for (const w of cuts.ways) over.line(w.at, w.half + 1.2, w.kind === 'steps' ? LAND.price.steps : LAND.price.road)
    for (const y of cuts.yards) if (y !== null) over.over(y, 1, (k) => { over.laid[k] = LAND.price.road })
    for (const q of cuts.pits) if (q.id.startsWith('court:')) over.over(q.box, LAND.half.walk, (k) => { over.laid[k] = LAND.price.steps })
    const walks = layWalks(site, over, cuts, streams)
    layDoors(site, over, cuts, streams, walks)
    const tracks = layTracks(site, over, cuts, streams, walks)
    return { cuts: { ...cuts, shut: [...cuts.shut, ...bridgedOver(cuts, [...walks.crossings, ...tracks.crossings])] }, walks, tracks }
  }
  let tiles = ground.copy()
  let { cuts, walks, tracks } = laidOver(tiles)
  while (cuts.shut.length > 0) {
    site = standingLevel(site, cuts.shut)
    tiles = ground.copy()
    ;({ cuts, walks, tracks } = laidOver(tiles))
  }
  // No drain comes out under a viewing deck: its stair stood over the ditch, and who had crept through could not get up out of it (2026-12-23).
  const dry = tiles.copy()
  for (const b of [...decksOf(stays), ...site.benches.map((p) => ({ min: { x: p.x - BENCH, z: p.z - BENCH }, max: { x: p.x + BENCH, z: p.z + BENCH } })), ...townGround(level)]) dry.solid(b, (q) => outOfBox(b, 0, q.x, q.z))
  // Nor does one run under the opening's bite (446: on island 1 the two fought over a ditch two metres deep, standing on the air).
  for (const s of openingGround(level)) dry.solid({ min: s.at, max: s.at }, (p) => distance(p, s.at) - s.radius)
  const drains = drainsOf(site, dry, cuts, [...walks.ways, ...tracks.ways], streams, [...walks.crossings, ...tracks.crossings])
  const dug: Cuts = { ...cuts, pits: [...cuts.pits, ...drains.pits], level: [...cuts.level, ...drains.level] }
  const crossings = [...walks.crossings, ...tracks.crossings, ...drains.pipes]
  const lines = rolled(site, dug, [...streams, ...drains.ways], crossings, [...walks.ways, ...tracks.ways], tiles)
  const lain: LandWay[] = [...lines, ...cuts.ways, ...streams, ...drains.ways]
  const makes = charactersOf(site)
  const zones: LandZone[] = site.zones.map((z, i) => ({ character: makes[i]!, box: z.box, pens: z.pens.map((p) => p.id), yard: yardMiddle(z, cuts.yards[i] ?? null), ways: [] }))
  const furniture = furnish(site, tiles, dug, [...lines, ...streams, ...drains.ways], crossings, solids, zones)
  const runs = [...drains.runs, ...runsOf(site, dug, [...lines, ...streams, ...drains.ways], crossings, zones, furniture, solids)]
  const { min, max } = site.bounds
  // What a heart digs in its own ground (`HousesLevel.pits`), beside the rule's own cuts.
  const own = level.houses?.pits ?? []
  const bare: LandLevel = {
    bounds: site.bounds, sheet: site.bounds,
    rim: [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }],
    pits: [...dug.pits, ...own.map((p, i) => ({ id: `heart:${i}`, box: p.box, y: p.y, round: p.round }))], ways: lain, crossings, clearings: [...site.spots, ...furniture.clearings], pads: site.pads, level: dug.level, mounds: furniture.mounds,
    ramps: [...dug.ramps, ...own.flatMap((p, i) => (p.slopes ?? []).map((q, k) => ({ id: `heart:${i}:${k}`, pit: `heart:${i}`, head: [q.head.x, q.head.z, 0] as const, foot: [q.foot.x, q.foot.z, p.y] as const, half: q.half, ...(q.fallen === undefined ? {} : { fallen: q.fallen }) })))],
    stands: [...furniture.marks, ...furniture.beds], runs, things: furniture.things, lamps: furniture.lamps, zones, haha: dug.haha,
    stops: [
      ...crossings.filter((c) => c.kind === 'deck').map((c) => ({ at: { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, why: 'bridge' as const })),
      ...cuts.heads.map((h) => ({ at: h.at, why: 'ramp' as const })),
      ...streams.flatMap((s) => s.at.filter((_, i) => i % 6 === 3).map(([x, z]) => ({ at: { x, z }, why: 'water' as const }))),
      ...zones.flatMap((z, i) => (cuts.yards[i] === null ? [] : [{ at: z.yard, why: 'yard' as const }])),
    ],
  }
  // A table, a kiosk or a pair of flags stands on level ground or not at all (two-1, 1395: "Two parasol tables stand on steep banks"): what the ground is there is known only now.
  const laid = groundOf(bare)
  const even = (t: LandLevel['things'][number]): boolean => {
    const b = LAND.things[t.asset]
    const r = b === null ? 1 : b.half + b.radius
    const y = Array.from({ length: 8 }, (_, i) => surfaceAt(laid, t.at.x + cos(i * 0.7854) * r, t.at.z + sin(i * 0.7854) * r))
    return Math.max(...y) - Math.min(...y) <= LAND.stepUp
  }
  const flat: LandLevel = { ...bare, things: bare.things.filter(even), runs: [...bare.runs, ...brokenInto(site, bare, laid)] }
  const planted = scattered(site, flat, solids)
  // Ferns filled the open gate and a boulder lay in the road beyond (two nights by hand, 2026-12-23).
  const off = (s: LandStand): boolean => level.way === undefined || !onTheTownsRoad(level.way, s.at, s.radius)
  const stood: LandLevel = { ...flat, stands: [...flat.stands, ...planted.stands.filter(off)] }
  const ways = zones.map((_, i) => waysAcross(site, level, stood, dug, drains, solids, i))
  planted.cover(ways.flat().map((w) => w.at))
  const stands = [...bare.stands, ...planted.stands.filter(off)]
  return { ...stood, stands, zones: zones.map((z, i) => ({ ...z, ways: ways[i]! })), outs: outsOf(site.pens, bare.ramps, stands) }
}

/**
 * 597's class, found by tools/play/gates.ts on two of 170 pens (island 1008, 2026-12-27): on the sides guests look in from a sunk pen has its own wall and no fence, and where a keepers' lane went round its corner the
 * one cut ran into the other: one walked out of a pen that stood whole, its gate shut, by a gap of a metre or two. The reserve's wire stands across it.
 */
function brokenInto(site: Site, land: LandLevel, g: Ground): LandRun[] {
  const low = (p: Vec2): boolean => surfaceAt(g, p.x, p.z) < -1
  return land.haha.flatMap(({ pen, sides }) => {
    const pit = land.pits.find((p) => p.pen === pen)
    if (pit === undefined || site.pens.find((p) => p.id === pen)?.whole !== true) return []
    const { min, max } = pit.box
    return SIDES.filter((s) => sides.includes(s.side)).flatMap(({ side, out }) => {
      const from = { x: out.x > 0 ? max.x : min.x, z: out.z > 0 ? max.z : min.z }, along = { x: Math.abs(out.z), z: Math.abs(out.x) }, long = along.x * (max.x - min.x) + along.z * (max.z - min.z), runs: LandRun[] = []
      const open = (m: number): boolean => { const p = add(from, scale(along, m)); return low(add(p, scale(out, 0.3))) && low(add(p, scale(out, -0.6))) }
      for (let m = 0.15; m < long; m += 0.25) {
        if (!open(m)) continue
        const begins = m
        while (m < long && open(m)) m += 0.25
        runs.push(LAND_ENDS.stand('wire', `broken:${pen}:${side}:${runs.length}`, add(from, scale(along, begins - 0.5)), add(from, scale(along, m + 0.5)), 0))
      }
      return runs
    })
  })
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

/** The feed chutes that go through a pen's fence, from the yard that lies against it (one off a keepers' road goes under the ground, a crossing of its own). */
const throughFence = (land: LandLevel): LandRun[] => land.runs.filter((r) => r.kind === 'chute' && !land.crossings.some((c) => c.id === r.id))

/** The chute through a length of a pen's fence, if there is one, and how far along it its middle is, metres. */
function chuteIn(land: LandLevel, c: Collider): { readonly run: LandRun; readonly along: number } | null {
  if (!c.id.startsWith('fence:') || c.shape.kind !== 'wall') return null
  const { a, b } = c.shape
  for (const run of throughFence(land)) {
    if (!c.id.startsWith(`fence:${run.id.split(':')[1]}:`)) continue
    const mid = scale(add(run.a, run.b), 0.5)
    if (signedDistance(c.shape, mid).distance < 0) return { run, along: distance(a, mid) < distance(a, b) ? distance(a, mid) : distance(a, b) }
  }
  return null
}

/** Whether something of the flat night still stands on the land: not the river, nor what the land lays again, nor a fence on a side guests look in from. */
export function flatKept(_level: BreachLevel, land: LandLevel, c: Collider): boolean {
  if (GONE_ON_LAND.test(c.id)) return false
  const [kind, pen] = c.id.split(':')
  const b = shapeBounds(c.shape)
  const middle = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 }
  if (kind === 'groundFence') return !land.pits.some((p) => p.pen === undefined && outOfBox(p.box, 0, middle.x, middle.z) < 1)
  if (kind !== 'fence' && kind !== 'gate') return true
  if (c.id.endsWith(':keeper')) return true
  // Laid again in two lengths, the chute between them.
  if (chuteIn(land, c) !== null) return false
  const pit = land.pits.find((p) => p.pen !== undefined && (p.pen as number) === Number(pen))
  const open = land.haha.find((h) => (h.pen as number) === Number(pen))?.sides
  return pit === undefined || open === undefined || !open.includes(sideOf(pit, middle))
}

/** A planter hides him to the tops of its flowers, and he steps up into it no higher than its rim. */
const BED_RIM = 0.52
const middleOf = (s: Shape): Vec2 => (s.kind === 'circle' ? s.center : s.kind === 'wall' ? scale(add(s.a, s.b), 0.5) : scale(add(s.min, s.max), 0.5))
/** A length of wall whose ends lie so much higher and lower that one height is not its own, in pieces of a metre or so. */
function lengthsOf(s: Shape, rise: (x: number, z: number) => number): readonly Shape[] {
  if (s.kind !== 'wall' || Math.abs(rise(s.a.x, s.a.z) - rise(s.b.x, s.b.z)) < 0.15) return [s]
  const n = Math.max(1, Math.round(distance(s.a, s.b)))
  const at = (k: number): Vec2 => add(s.a, scale({ x: s.b.x - s.a.x, z: s.b.z - s.a.z }, k / n))
  return Array.from({ length: n }, (_, k) => ({ ...s, a: at(k), b: at(k + 1) }))
}

/** How high its leaves reach at a place along a clipped hedge: it is drawn in lengths of some three metres, each level and at the foot of the lowest ground under it (game/scene/land.ts). */
export function hedgeTop(r: Pick<LandRun, 'a' | 'b' | 'top'>, foot: (p: Vec2) => number): (p: Vec2) => number {
  const long = distance(r.a, r.b), n = Math.max(1, Math.round(long / 3.2)), along = { x: (r.b.x - r.a.x) / long, z: (r.b.z - r.a.z) / long }, at = (metres: number): Vec2 => add(r.a, scale(along, metres))
  const tops = Array.from({ length: n }, (_, i) => Math.min(...[0.05, 0.5, 0.95].map((k) => foot(at(((i + k) * long) / n)))) + r.top + 0.2)
  return (p) => tops[Math.max(0, Math.min(n - 1, Math.floor((((p.x - r.a.x) * along.x + (p.z - r.a.z) * along.z) * n) / long)))]!
}
/** How far the ledges of the rock a road's land ends at stand out from its half, and how far it is drawn past either end, metres. */
const CRAG = { /** At 0.3 nobody stood in it any more, and one was held a step off it at 450 places in six roads where it had been 110. */ out: 0.17, past: 0.35 } as const
/** Everything the land stands, as bodies: each hides what is behind it from its foot up to its top (`band`, world metres). */
export function landColliders(level: BreachLevel, land: LandLevel): Collider[] {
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
    else {
      // As high over its foot at each end as it is drawn there: a long one on a bank in lengths, each at its own height.
      const y = foot(s.at), rise = standLies((x, z) => foot({ x, z }), s)
      standBodies(s, { x: rise(s.at.x + 1, s.at.z) - rise(s.at.x, s.at.z), z: rise(s.at.x, s.at.z + 1) - rise(s.at.x, s.at.z) }).flatMap((p) => lengthsOf(p.shape, rise).map((shape) => ({ ...p, shape }))).forEach((p, i) => {
        const mid = middleOf(p.shape), by = y + rise(mid.x, mid.z), top = p.to ?? s.top
        out.push(body(i === 0 ? s.id : `${s.id}#${p.name ?? ''}${i}`, p.shape, s.at, top, top > 0 ? { band: { from: by + (p.from ?? -0.5), to: by + top }, ...(p.through === true ? { blocksSight: false } : {}), ...(s.kind === 'bed' && s.look === undefined ? { top: by + BED_RIM } : {}) } : {}))
      })
    }
  }
  for (const t of land.things) thingPieces(t.asset, t.at, t.facing).forEach((p, i) => out.push(body(i === 0 ? t.id : `${t.id}#${i}`, p.shape, t.at, LAND.things[t.asset]?.top ?? 0, { top: foot(t.at) + assetSpec(t.asset).size[1] })))
  for (const r of land.runs) {
    const mid = scale(add(r.a, r.b), 0.5)
    // Its body ends where its leaves do: a wall's own round ends would stand half a metre past them.
    if (r.kind === 'hedge') {
      const inward = scale({ x: r.b.x - r.a.x, z: r.b.z - r.a.z }, Math.min(0.49, (r.half - 0.1) / distance(r.a, r.b)))
      // 506 (playtest far-10, 2026-12-27: "stepped right through two clipped hedges as high as my chest; others stop me, I cannot tell which"): on a slope one is in lengths, each as high over its own ground, as it is drawn. In one length, as high as at
      // its middle, its upper end stood no higher over the ground there than a step. And no higher than its leaves (`hedgeTop`): where a bank rises at its end they sink into it, and the body stood up out of it with nothing to be seen.
      const tops = hedgeTop(r, foot)
      lengthsOf({ kind: 'wall', a: add(r.a, inward), b: add(r.b, scale(inward, -1)), thickness: r.half * 2 }, (x, z) => foot({ x, z })).forEach((s, i) => {
        const at = middleOf(s)
        out.push(body(i === 0 ? r.id : `${r.id}#${i}`, s, at, Math.max(0.05, Math.min(r.top, tops(at) - foot(at)))))
      })
    }
    // R386: where a road's land ends.
    // 494: its ledges stand out from it and it is drawn past its ends (assets/looks/brochure/wild/a-edge.ts): of a thousand places on two roads where one stood inside what is drawn 640 were in it.
    if (r.kind === 'crag') out.push(body(r.id, { kind: 'wall', a: add(r.a, scale(sub(r.a, r.b), CRAG.past / distance(r.a, r.b))), b: add(r.b, scale(sub(r.b, r.a), CRAG.past / distance(r.a, r.b))), thickness: (r.half + CRAG.out) * 2 }, mid, r.top, { band: { from: -9, to: foot(mid) + r.top } }))
    if (r.kind === 'wire' || r.kind === 'deep') out.push(body(r.id, { kind: 'wall', a: r.a, b: r.b, thickness: r.half * 2 }, mid, 0, { blocksSight: false }))
    if (r.kind === 'rail') out.push(post(`${r.id}:a`, r.a, 0.18), post(`${r.id}:b`, r.b, 0.18))
    if (r.kind === 'slip') out.push(body(r.id, { kind: 'wall', a: r.a, b: r.b, thickness: 0.2 }, mid, r.top, { blocksSight: false, lets: 'person' }))
  }
  for (const c of level.geometry.colliders) {
    const cut = chuteIn(land, c)
    if (cut === null || c.shape.kind !== 'wall') continue
    const { a, b, thickness } = c.shape
    const u = scale({ x: b.x - a.x, z: b.z - a.z }, 1 / distance(a, b))
    const half = distance(cut.run.a, cut.run.b) / 2
    const [near, far] = [add(a, scale(u, cut.along - half)), add(a, scale(u, cut.along + half))]
    out.push({ ...c, id: `${c.id}:chute:a`, shape: { kind: 'wall', a, b: near, thickness } }, { ...c, id: `${c.id}:chute:b`, shape: { kind: 'wall', a: far, b, thickness } })
    // Its flap and the hopper over it: crept under and not walked through, and seen past by nobody.
    const n = { x: -u.z, z: u.x }
    const y = Math.max(...[-1.2, 0, 1.2].map((d) => foot(add(scale(add(near, far), 0.5), scale(n, d)))))
    out.push(body(cut.run.id, { kind: 'wall', a: near, b: far, thickness: 0.4 }, near, cut.run.top, { band: { from: y + LAND.chuteMetres, to: y + 2.6 } }))
  }
  land.lamps.forEach((l, i) => out.push(post(`lamp:${i}`, l.at, LAND.post)))
  // Knee-high and as thick as an arm: an animal goes by it, and he gets over it.
  land.stakes?.forEach((s, i) => out.push(body(`stake:${i}`, { kind: 'circle', center: s.at, radius: 0.09 }, s.at, LAND.stake, { blocksSight: false, lets: 'animal' })))
  return out
}


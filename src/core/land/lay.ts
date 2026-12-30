/**
 * The land by rule (R255, R263; docs/design/round-13/land-by-rule.md): any park's night ground, from what its player placed.
 * `landOf` reads the park once (site.ts), digs (cuts.ts), lays the lines feet and water go by (paths.ts) and stands on it what the day has there (dress.ts). Pure: the same level and park give the same
 * land on every machine. `landColliders` and `flatKept` say what of it stops a body or an eye, and what of the flat
 * night's own still does.
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { PenId } from '../../contract/ids.ts'
import * as exact from '../geom/exactMath.ts'
import type { LandCharacter, LandLevel, LandRun, LandWay, LandZone, LandStand } from '../../contract/land.ts'
import type { LaidBy } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import { LAND } from '../data/land.ts'
import { createColliderSet, type ColliderSet } from '../geom/colliders.ts'
import { gapTo, shapeBounds, type Collider, type Shape } from '../geom/shapes.ts'
import { partsOfGrowth } from '../frontback/growth.ts'
import { gatesWay, onTheTownsRoad } from '../breach/gateWay.ts'
import { townGround } from '../breach/townWall.ts'
import { standBodies, thingPieces } from './bodies.ts'
import { standLies } from './rests.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { alongWay, groundOf, isThick, outOfBox, sampleAt, sideOf, surfaceAt, type Ground } from './ground.ts'
import { tunnelsBelow } from './place/below.ts'
import { bridgedOver, dig, outOfCuts, penY, type Cuts } from './place/cuts.ts'
import { furnish, grown, zoneAt } from './place/dress.ts'
import { escaped } from './place/escape.ts'
import { bridgeDown, bridgeHarm, marksOf, overWalks, penHarm, walksBroken } from './place/harm.ts'
import { layDoors, layLevelLanes, layRest, layRide, layTracks, layWalks, rolled, streamsOf, type Paths } from './place/paths.ts'
import { Tiles } from './place/route.ts'
import { searchedWalks } from './place/searchedWalks.ts'
import { SIDES, siteOf, type Site, type SitePen } from './place/site.ts'
import { LAND_ENDS } from '../data/wild.ts'
import { outsOf } from './outs.ts'
import { GONE_ON_LAND } from './gone.ts'

/** The site with these pens level with the ground round them. */
function standingLevel(site: Site, pens: readonly SitePen['id'][]): Site {
  if (pens.length === 0) return site
  const up = (p: SitePen): SitePen => (pens.includes(p.id) ? { ...p, sunk: false } : p)
  return { ...site, pens: site.pens.map(up), zones: site.zones.map((q) => ({ ...q, pens: q.pens.map(up) })) }
}

/** Before the keepers' gate of a pen that stands level: a bank began at its very leaf, and one who came up in the pen had a wall of turf to walk out against (island 6's cliffs, 2026-12-28). */
const gatesOnTheLevel = (site: Site): { at: Vec2; radius: number }[] => site.pens.flatMap(({ sunk, hatch }) => (sunk || hatch === null ? [] : [{ at: add(hatch.gate.at, scale(hatch.out, 1.5)), radius: 6 }]))

/** Half as long as a deck's bench, and a hand. */
const BENCH = 1.05
/** What of a land hangs on the level alone, and not on which pens are sunk: read once however often it is dug. */
interface Unbroken { readonly park: ParkState; readonly laidBy: LaidBy | undefined; readonly site: Site; readonly stays: readonly Collider[]; readonly solids: ColliderSet; readonly streams: LandWay[]; readonly ground: Tiles }
const unbroken = new WeakMap<BreachLevel, Unbroken>()
function unbrokenOf(level: BreachLevel, park: ParkState, laidBy: LaidBy | undefined): Unbroken {
  const had = unbroken.get(level)
  if (had !== undefined && had.park === park && had.laidBy === laidBy) return had
  const site = siteOf(level, park, laidBy)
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
  const of: Unbroken = { park, laidBy, site, stays, solids, streams, ground }
  unbroken.set(level, of)
  return of
}

/** No heap of earth lies where a footbridge goes over: under one he had to creep, and stuck (playtest far-5, 4342 to 4345). The night across the island alone; a park's own ground stays. */
export const openUnder = (land: LandLevel): LandLevel => {
  const decks = land.crossings
  const mounds = land.mounds.filter((m) => decks.every((c) => gapTo({ kind: 'wall', a: c.a, b: c.b, thickness: 2 * c.half }, m.at.x, m.at.z) > m.radius * 0.8))
  return mounds.length === land.mounds.length ? land : { ...land, mounds }
}

/** A land without the paving laid last (LandWay.rest); undefined where it has none. */
export const withoutRest = (land: LandLevel): LandLevel | undefined => (land.ways.every((w) => w.rest !== true) ? undefined : { ...land, ways: land.ways.filter((w) => w.rest !== true), crossings: land.crossings.filter((c) => !c.id.includes(':rest:')) })

/** `raised`: pens that are not sunk after all. `mended`: no bridge is down, for with one down something was shut off. `levelled`: squares of his lanes that are not sunk either. `laidBy`: a leg begun under older rules, laid by those. */
export function landOf(level: BreachLevel, park: ParkState, raised: readonly SitePen['id'][] = [], mended = false, levelled: ReadonlySet<number> = new Set(), laidBy?: LaidBy): LandLevel {
  const { site: whole, solids, streams, ground } = unbrokenOf(level, park, laidBy)
  let site = standingLevel(levelled.size === 0 ? whole : { ...whole, lanes: new Set([...whole.lanes].filter((c) => !levelled.has(c))) }, raised)
  // What is dug, and the guests' and the keepers' lines over it. A pen that cannot be left by its keepers' gate stands level with the ground
  // outside it, and all of it is laid again round that.
  const laidOver = (over: Tiles): { readonly cuts: Cuts; readonly walks: Paths; readonly tracks: Paths; readonly below: LandLevel['below'] } => {
    const digging = over.copy()
    for (const b of townGround(level)) digging.solid(b, (p) => outOfBox(b, 0, p.x, p.z))
    for (const s of site.spots) digging.solid({ min: s.at, max: s.at }, (p) => distance(p, s.at) - (s.keep ?? s.radius - 1.5))
    // What stands on the open ground by day stands there first: nothing is dug or trodden through it.
    for (const t of [digging, over]) for (const c of site.day.growth) for (const p of partsOfGrowth(c)) if (p.kind !== 'thicket') t.solid({ min: { x: p.x - (p.half ?? 0), z: p.z - (p.half ?? 0) }, max: { x: p.x + (p.half ?? 0), z: p.z + (p.half ?? 0) } }, (q) => distance(q, p) - (p.half ?? 0) - p.radius)
    const cuts = dig(site, digging, laidBy !== 2 && level.way !== undefined ? gatesWay(level.way) : undefined)
    // His tunnels go under all of it; the open ramp at a yard alone is a cut.
    const dug = tunnelsBelow(site, (p) => (p.sunk ? penY(p) : 0))
    cuts.pits.push(...(dug?.pits ?? []))
    cuts.ramps.push(...(dug?.ramps ?? []))
    // A walk goes over a road on a footbridge; over a flight of steps its rail would stand where they come up, so it keeps off a gate's own court too.
    for (const w of cuts.ways) over.line(w.at, w.half + 1.2, w.kind === 'steps' ? LAND.price.steps : LAND.price.road)
    for (const q of cuts.pits) if (q.id.startsWith('court:')) over.over(q.box, LAND.half.walk, (k) => { over.laid[k] = LAND.price.steps })
    const walks = laidBy === undefined ? layWalks(site, over, cuts, streams) : searchedWalks(site, over, cuts, streams)
    layDoors(site, over, cuts, streams, walks)
    const ride = layRide(site, cuts, streams), flat = layLevelLanes(site, cuts, streams)
    walks.ways.push(...flat.ways)
    walks.crossings.push(...flat.crossings)
    for (const w of ride.ways) over.line(w.at, w.half, LAND.price.walk)
    const open = layTracks(site, over, cuts, streams, walks), tracks: Paths = { ways: [...ride.ways, ...open.ways], crossings: [...ride.crossings, ...open.crossings] }
    return { cuts: { ...cuts, shut: [...cuts.shut, ...bridgedOver(cuts, [...walks.crossings, ...tracks.crossings])] }, walks, tracks, below: dug?.below }
  }
  let tiles = ground.copy()
  let { cuts, walks, tracks, below } = laidOver(tiles)
  while (cuts.shut.length > 0) {
    site = standingLevel(site, cuts.shut)
    tiles = ground.copy()
    ;({ cuts, walks, tracks, below } = laidOver(tiles))
  }
  // What an animal has done is an area's: a park made by hand has none.
  const gate = level.way?.town.at ?? cellCentreWorld(level.door, site.m), seed = level.seed as number, harmed = park.stands !== undefined && park.laid !== undefined
  const down = harmed && !mended ? bridgeDown(site, cuts, walks.ways, walks.crossings, gate, seed) : undefined
  const crossings = [...walks.crossings, ...tracks.crossings].filter((c) => c !== down)
  const lines = rolled(site, cuts, streams, crossings, [...(down === undefined ? walks.ways : walksBroken(walks.ways, down)), ...tracks.ways], tiles)
  const lain: LandWay[] = [...lines, ...cuts.ways, ...streams]
  const makes = charactersOf(site)
  const zones: LandZone[] = site.zones.map((z, i) => ({ character: makes[i]!, box: z.box, pens: z.pens.map((p) => p.id), yard: z.mast }))
  const furniture = furnish(site, cuts, [...lines, ...streams, ...cuts.ways], crossings, solids)
  const { min, max } = site.bounds
  // What a heart digs in its own ground (`HousesLevel.pits`), beside the rule's own cuts.
  const own = level.houses?.pits ?? []
  const bare: LandLevel = {
    bounds: site.bounds, sheet: site.bounds,
    rim: [min, { x: max.x, z: min.z }, max, { x: min.x, z: max.z }],
    ...(below === undefined ? {} : { below }),
    pits: [...cuts.pits, ...own.map((p, i) => ({ id: `heart:${i}`, box: p.box, y: p.y, round: p.round }))], ways: lain, crossings, clearings: [...site.spots, ...gatesOnTheLevel(site), ...furniture.clearings], pads: site.pads, level: cuts.level, mounds: furniture.mounds,
    ramps: [...cuts.ramps, ...own.flatMap((p, i) => (p.slopes ?? []).map((q, k) => ({ id: `heart:${i}:${k}`, pit: `heart:${i}`, head: [q.head.x, q.head.z, 0] as const, foot: [q.foot.x, q.foot.z, p.y] as const, half: q.half, ...(q.fallen === undefined ? {} : { fallen: q.fallen }) })))],
    stands: furniture.beds, stakes: besideTheTrail(lines, cuts), runs: [], things: furniture.things, lamps: furniture.lamps, zones, haha: cuts.haha,
    stops: [
      ...crossings.map((c) => ({ at: { x: (c.a.x + c.b.x) / 2, z: (c.a.z + c.b.z) / 2 }, why: 'bridge' as const })),
      ...cuts.heads.map((at) => ({ at, why: 'ramp' as const })),
      ...streams.flatMap((s) => s.at.filter((_, i) => i % 6 === 3).map(([x, z]) => ({ at: { x, z }, why: 'water' as const }))),
    ],
  }
  const flat: LandLevel = { ...bare, runs: brokenInto(site, bare, groundOf(bare)) }, planted = grown(site, flat, cuts, solids)
  // Ferns filled the open gate and a boulder lay in the road beyond (two nights by hand, 2026-12-23).
  const off = (s: LandStand): boolean => level.way === undefined || !onTheTownsRoad(level.way, s.at, s.radius)
  const stood = [...flat.stands, ...planted.filter(off)], lies = harmed ? overWalks(site, { ...flat, stands: stood }, cuts, solids, gate, seed, down) : []
  const stands = [...stood.filter((s) => !lies.some((l) => l.felled === s.id)), ...lies.map((l) => l.stand)]
  const grownLand: LandLevel = { ...flat, stands, outs: outsOf(site.pens, flat.ramps, stands), ...(harmed ? { harm: [...(down === undefined ? [] : [bridgeHarm(down)]), ...lies.map((l) => l.harm), ...penHarm(site)] } : {}) }
  // A park made by hand has no escape to have left anything.
  if (park.laid === undefined) return grownLand
  const land: LandLevel = { ...grownLand, things: [...escaped(site, grownLand, cuts, solids, gate, seed), ...marksOf(site, grownLand.harm ?? [])] }
  if (laidBy === 2) return land
  // Last of all, so that nothing else has another place for it.
  const rest = layRest(site, cuts, streams, laidBy === undefined ? ['drive'] : ['walk', 'drive'], { ways: [...walks.ways, ...tracks.ways, ...cuts.ways], crossings: [...walks.crossings, ...tracks.crossings] })
  if (rest.ways.length === 0) return land
  const over = [...crossings, ...rest.crossings]
  return { ...land, ways: [...land.ways, ...rolled(site, cuts, streams, over, rest.ways, tiles)], crossings: over }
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
    if (u === 'lane') n.works += 1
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

/** The pale posts along both sides of the riders' trail. */
function besideTheTrail(ways: readonly LandWay[], cuts: Cuts): NonNullable<LandLevel['stakes']> {
  const { post, every } = LAND.ride
  return ways.filter((w) => w.id === 'ride:0').flatMap((w) => {
    const out: { at: Vec2; yaw: number }[] = []
    let left = 5
    for (let i = 1; i < w.at.length; i++) {
      const [ax, az] = w.at[i - 1]!, [bx, bz] = w.at[i]!, l = distance({ x: ax, z: az }, { x: bx, z: bz })
      if (l < 0.01) continue
      const u = { x: (bx - ax) / l, z: (bz - az) / l }
      for (; left < l; left += every) for (const s of [-1, 1]) {
        const at = { x: ax + u.x * left + u.z * post * s, z: az + u.z * left - u.x * post * s }
        if (outOfCuts(cuts, at) > 0.6 && ways.every((o) => o === w || o.bare === true || alongWay(o, at.x, at.z).d > o.half + 0.2)) out.push({ at, yaw: exact.atan2(u.x, u.z) })
      }
      left -= l
    }
    return out
  })
}

/** How far down a pen's floor lies; 0 for one that stands level. */
export const depthOf = (land: Pick<LandLevel, 'pits'>, pen: PenId): number => -(land.pits.find((p) => p.pen === pen)?.y ?? 0)

// ---------------------------------------------------------------- what stops a body or an eye

/** Whether something of the flat night still stands on the land: not the river, nor what the land lays again, nor a fence on a side guests look in from. */
export function flatKept(_level: BreachLevel, land: LandLevel, c: Collider): boolean {
  if (GONE_ON_LAND.test(c.id)) return false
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
    // R386: where a road's land ends.
    // 494: its ledges stand out from it and it is drawn past its ends (assets/looks/brochure/wild/a-edge.ts): of a thousand places on two roads where one stood inside what is drawn 640 were in it.
    if (r.kind === 'crag') out.push(body(r.id, { kind: 'wall', a: add(r.a, scale(sub(r.a, r.b), CRAG.past / distance(r.a, r.b))), b: add(r.b, scale(sub(r.b, r.a), CRAG.past / distance(r.a, r.b))), thickness: (r.half + CRAG.out) * 2 }, mid, r.top, { band: { from: -9, to: foot(mid) + r.top } }))
    if (r.kind === 'wire' || r.kind === 'deep') out.push(body(r.id, { kind: 'wall', a: r.a, b: r.b, thickness: r.half * 2 }, mid, 0, { blocksSight: false }))
  }
  land.lamps.forEach((l, i) => out.push(post(`lamp:${i}`, l.at, LAND.post)))
  // Knee-high and as thick as an arm: an animal goes by it, and he gets over it.
  land.stakes?.forEach((s, i) => out.push(body(`stake:${i}`, { kind: 'circle', center: s.at, radius: 0.09 }, s.at, LAND.stake, { blocksSight: false, lets: 'animal' })))
  return out
}


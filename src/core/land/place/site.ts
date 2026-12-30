/**
 * What the player placed by day, as the land's rule reads it (src/core/land/lay.ts): every cell's use, the pens
 * with their gates and the sides guests look in from, the zones with their keepers' yard and hatches (`BreachLevel.rooms`),
 * and everything the land has to leave standing on level ground. Read once a level; the rest
 * of the rule reads nothing else of the park.
 */
import type { PenId, SiteCell } from '../../../contract/ids.ts'
import type { LaidBy } from '../../../contract/journey.ts'
import type { LandSide } from '../../../contract/land.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import type { FenceTier, LaidByDay, ParkState } from '../../../contract/park.ts'
import { growsOn } from '../../frontback/growth.ts'
import { onPaving } from '../../frontback/meadow.ts'
import { buildingDoor, gateInside, viewBenchSpot } from '../../../level/geometry.ts'
import { openingGround } from '../../breach/outPlace.ts'
import { penSquare } from '../../breach/roomPlace.ts'
import { openingPoint } from '../../geom/planPoint.ts'
import { ownInPen, ownSpots } from '../../breach/ownScenery.ts'
import { linePads } from '../../breach/cableways.ts'
import { coasterPads, lowRails } from '../../breach/coasters.ts'
import { tunnelPads } from '../../breach/tunnels.ts'
import { gateFrame } from '../../breach/gateWay.ts'
import { TOWN_GATE } from '../../data/mapNight.ts'
import { SITE } from '../../data/scale.ts'
import { SQUARE_CELLS } from '../../data/squares.ts'
import { atan2 } from '../../geom/exactMath.ts'
import { penCells as cellsOfPen } from '../../park/footprint.ts'
import { shapeBounds, type Collider } from '../../geom/shapes.ts'
import { add, distance, scale, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../../ids.ts'

export type Use = 'pen' | 'water' | 'building' | 'walk' | 'lane' | 'square' | 'open' | 'forest' | 'kept'

export interface SiteHatch {
  readonly at: Vec2
  readonly gate: { readonly at: Vec2; readonly inside: Vec2; readonly outside: Vec2 }
  /** Out of the pen through the gate, a unit step. */
  readonly out: Vec2
}

export interface SitePen {
  readonly id: PenId
  readonly box: Bounds
  readonly tier: FenceTier
  /** Dug; one whose keepers' gate opens on ground something else lays (`BreachLevel.houses`) stands level with it. */
  readonly sunk: boolean
  /** Its fence stands all round tonight, its big gate shut; else it lies broken and the gate hangs open. */
  readonly whole: boolean
  /** Its big gate, on the fence's line, and the way out through it. */
  readonly gate: { readonly at: Vec2; readonly out: Vec2 }
  readonly hatch: SiteHatch | null
  /** The sides guests look in from, the viewing deck's first. */
  readonly looks: readonly LandSide[]
  /** Places its floor is kept level at. */
  readonly level: readonly Vec2[]
  /** The round its own animals walk inside its fence, kept clear; empty for none. */
  readonly ring: readonly Vec2[]
}

export interface SiteZone {
  /** The mast over its room, or the middle of its pens where the night has no room there. */
  readonly mast: Vec2
  readonly room: boolean
  /** Its room lies under ground something else lays: the land digs it no yard. */
  readonly kept: boolean
  /** Its sunk pens are drained: not where a park's own heart was laid by hand with the ways into them (compact's). */
  readonly drained: boolean
  readonly pens: readonly SitePen[]
  readonly box: Bounds
}

export interface Site {
  readonly m: number
  readonly bounds: Bounds
  readonly use: readonly Use[]
  readonly pens: readonly SitePen[]
  readonly zones: readonly SiteZone[]
  /** Pairs of paved cells the guests' round walks between, one after the other. */
  readonly steps: ReadonlySet<number>
  /** Level ground round a thing that stands; nothing is dug within `keep` of it (absent: all of it but a metre and a half). */
  readonly spots: readonly { readonly at: Vec2; readonly radius: number; readonly keep?: number }[]
  /** Level ground under a building. */
  readonly pads: readonly { readonly box: Bounds; readonly round: number }[]
  /** Ground something else lays (`BreachLevel.houses`), and the openings in its wall. */
  readonly kept: readonly Bounds[]
  readonly doors: readonly { readonly at: Vec2; readonly out: Vec2 }[]
  /** Where his last steps go, out between the leaves of the gate he leaves by: a parasol of the walk stood in them. */
  readonly leaves: Bounds | undefined
  /** The squares of his keepers' lanes that are sunk, all but where the gate he leaves by stands on one: behind its leaves was a pit with no way out (islands 2 and 7, day-6's high land); and where a cable's stair comes down: the old cable's hung over the lane, and it is the only way to that hall (2026-12-28); and where his riders' trail or his guests' walk goes along one (`alongside`, `walkedAlong`). What else holds him in one once all of it stands is asked then (breach/opened.ts `levelled`). */
  readonly lanes: ReadonlySet<number>
  readonly doorsOfLanes: readonly number[]
  /** Whether a place lies on the paving of his walk, which is known before anything is dug. Absent: a park made by hand, or a leg begun before, whose walks are searched for when all is dug. */
  readonly paving?: (p: Vec2) => boolean
  /** What of the day stands beside his ways and on the open ground (contract/park.ts). */
  readonly day: Pick<LaidByDay, 'walk' | 'joins' | 'lane' | 'tunnels' | 'penDoors' | 'ride' | 'growth' | 'lamps' | 'beside' | 'houses'>
  /** The squares of water a way of his goes over. */
  readonly wet: ReadonlySet<number>
  /** The squares whose walk lamp burns tonight. */
  readonly burn: ReadonlySet<number>
  /** The middles of the cells the site's own ridges run through, where nothing was built over them. */
  readonly ridges: readonly Vec2[]
  /** R294, R326: the ways of the player's gondolas from post to post, and the lower lengths of his coasters' rails: no tree of the land's grows into a cabin or a train. */
  readonly cables: readonly (readonly [Vec2, Vec2])[]
  /** The benches beside the viewing decks, which the night draws there. */
  readonly benches: readonly Vec2[]
  /** Where the park's own trees stand by day. */
  readonly trees: readonly Vec2[]
}

export const SIDES: readonly { readonly side: LandSide; readonly out: Vec2 }[] = [
  { side: 'north', out: { x: 0, z: -1 } },
  { side: 'south', out: { x: 0, z: 1 } },
  { side: 'west', out: { x: -1, z: 0 } },
  { side: 'east', out: { x: 1, z: 0 } },
]
export const pairKey = (a: number, b: number): number => (a < b ? a * 4096 + b : b * 4096 + a)
export const inside = (b: Bounds, p: Vec2, by = 0): boolean => p.x >= b.min.x - by && p.x <= b.max.x + by && p.z >= b.min.z - by && p.z <= b.max.z + by
export const middleOf = (b: Bounds): Vec2 => ({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2 })
export const boundsOf = (bs: readonly Bounds[]): Bounds => ({
  min: { x: Math.min(...bs.map((b) => b.min.x)), z: Math.min(...bs.map((b) => b.min.z)) },
  max: { x: Math.max(...bs.map((b) => b.max.x)), z: Math.max(...bs.map((b) => b.max.z)) },
})
const grown = (b: Bounds, by: number): Bounds => ({ min: { x: b.min.x - by, z: b.min.z - by }, max: { x: b.max.x + by, z: b.max.z + by } })

/** The ground each viewing deck stands over, from leg to leg. */
export function decksOf(solids: readonly Collider[]): Bounds[] {
  const legs = new Map<string, Bounds>()
  for (const c of solids) {
    const deck = /^view:\d+:/.exec(c.id)?.[0]
    if (deck === undefined) continue
    const [b, had] = [shapeBounds(c.shape), legs.get(deck)]
    legs.set(deck, had === undefined ? b : boundsOf([had, b]))
  }
  return [...legs.values()]
}

/** The unit step out of a box through the side `p` is on. */
export function outOf(box: Bounds, p: Vec2): Vec2 {
  const gap = (o: Vec2): number => (o.x !== 0 ? Math.abs(p.x - (o.x < 0 ? box.min.x : box.max.x)) : Math.abs(p.z - (o.z < 0 ? box.min.z : box.max.z)))
  return SIDES.reduce((a, b) => (gap(b.out) < gap(a.out) ? b : a)).out
}

/** `laidBy`: a leg begun under older rules, laid by those. */
export function siteOf(level: BreachLevel, park: ParkState, laidBy?: LaidBy): Site {
  const m = level.cellWorldMetres
  const kept = level.houses?.area ?? []
  const centre = (c: SiteCell): Vec2 => cellCentreWorld(c, m)
  const cellBox = (c: SiteCell): Bounds => ({ min: { x: cellX(c) * m, z: cellY(c) * m }, max: { x: (cellX(c) + 1) * m, z: (cellY(c) + 1) * m } })

  // ---- every cell's use
  const penCells = new Set<number>(level.animals.flatMap((a) => a.cells))
  const walked = new Set<number>(park.walk)
  // On the journey an area has neither his chair nor the airfield's shelter: their squares are open ground (journey/byRoad.ts).
  const stands = new Set<number>([...level.stations.map((s) => s.cell), ...(level.byRoad === true ? [] : [...(level.noShelter === true ? [] : [level.strongpoint]), level.bunker, level.door])])
  const { laid } = park, walk = new Set<number>(laid?.walk ?? park.walk), lane = new Set<number>(laid?.lane ?? level.grid.flatMap((k, c) => (k === 'path' && !walked.has(c) ? [c] : [])))
  const use = level.grid.map((kind, i): Use => {
    const c = i as SiteCell
    if (kept.some((b) => inside(b, centre(c)))) return 'kept'
    if (kind === 'glass') return 'walk'
    if (penCells.has(c)) return 'pen'
    // Every square of his walk is walk, whether the rules' own walk comes to it or not (frontback/night.ts tourOf).
    if (laidBy === undefined && laid !== undefined && walk.has(c) && !stands.has(c)) return 'walk'
    if (park.terrain[c] === 'water') return 'water'
    if (stands.has(c) || kind === 'station' || kind === 'strongpoint') return 'square'
    if (kind === 'blocked' || kind === 'bunker') return 'building'
    // What joins his ways for the rules' own walk (frontback/night.ts tourOf) is no way of his: open ground.
    if (kind === 'path') return walk.has(c) ? 'walk' : lane.has(c) ? 'lane' : 'open'
    return kind === 'forest' ? 'forest' : 'open'
  })

  // ---- the pens
  const rooms = level.rooms ?? []
  const fenced = new Set<number>()
  for (const c of level.geometry.colliders) {
    const [kind, pen] = c.id.split(':')
    if (kind === 'fence') fenced.add(Number(pen))
  }
  const pens = level.animals.map((a): SitePen => {
    const state = park.pens.find((p) => p.id === a.pen)!
    const box = penSquare(a.cells, m)
    const door = gateInside(park, state)
    const [i, o] = [centre(door.inside), centre(door.outside)]
    const at = { x: (i.x + o.x) / 2, z: (i.z + o.z) / 2 }
    const own = rooms.flatMap((r) => r.hatches).find((h) => h.pen === a.pen && h.stall === undefined)
    const hatch: SiteHatch | null = own === undefined ? null : { at: own.at, gate: own.gate, out: outOf(box, own.gate.at) }
    // The deck's side first, then every side a guests' walk runs along.
    const deck = park.views.find((v) => v.pen === a.pen)?.cells[0]
    const runs = SIDES.map(({ side, out }) => {
      const along = a.cells.filter((c) => {
        const n = cellAt(cellX(c) + out.x, cellY(c) + out.z)
        return n !== null && !a.cells.includes(n) && use[n] === 'walk'
      }).length
      const seen = deck !== undefined && distance(centre(deck), middleOf(box)) > 0 && sideToward(box, centre(deck)) === side
      return { side, share: (along * m) / (box.max.x - box.min.x) + (seen ? 10 : 0) }
    })
    return {
      id: a.pen, box, tier: state.tier, whole: fenced.has(a.pen as number) && own?.fence !== 'broken',
      sunk: !kept.some((b) => inside(b, middleOf(box)) || (own !== undefined && inside(b, own.gate.outside, 1))),
      gate: { at, out: { x: Math.sign(o.x - i.x), z: Math.sign(o.z - i.z) } },
      hatch,
      looks: runs.filter((r) => r.share > 0.3).sort((p, q) => q.share - p.share).map((r) => r.side),
      level: [...(own === undefined ? [] : [own.at, own.gate.inside]), ...(own?.bed === undefined ? [] : [own.bed]), ...ownInPen(level, a.pen as number)],
      ring: own?.keeps?.ring ?? own?.holder?.ring ?? [],
    }
  })

  // ---- the zones: the rooms', and the pens no room has by the quarter of the site they lie in
  const penOf = (id: PenId): SitePen => pens.find((p) => p.id === id)!
  const zoneOf = (mast: Vec2, room: boolean, of: readonly SitePen[], drained = true): SiteZone => ({ mast, room, kept: kept.some((b) => inside(b, mast)), drained, pens: of, box: grown(boundsOf(of.length === 0 ? [{ min: mast, max: mast }] : of.map((p) => p.box)), 12) })
  const zones: SiteZone[] = rooms.map((r) => zoneOf(r.mast.at, true, r.hatches.flatMap((h) => (h.stall === undefined ? [penOf(h.pen)] : [])), !kept.some((b) => inside(b, r.mast.at)) || r.hatches.some((h) => h.stall !== undefined)))
  const loose = pens.filter((p) => !zones.some((z) => z.pens.includes(p)))
  const half = { x: (SITE.width * m) / 2, z: (SITE.height * m) / 2 }
  for (const q of [0, 1, 2, 3]) {
    const of = loose.filter((p) => {
      const c = middleOf(p.box)
      return (c.x >= half.x ? 1 : 0) + (c.z >= half.z ? 2 : 0) === q
    })
    if (of.length > 0) zones.push(zoneOf(middleOf(boundsOf(of.map((p) => p.box))), false, of))
  }
  // Where he has no pen and no house with a way down, a town or a wood, all of it is one.
  if (zones.length === 0) zones.push(zoneOf(half, false, []))

  // ---- what stands: level ground round it
  const way = level.way
  const spots: { at: Vec2; radius: number; keep?: number }[] = [
    ...level.stations.map((s) => ({ at: centre(s.cell), radius: 8, keep: 4.4 })),
    // The guard's post, the tunnel's door and the ground before it, where the night begins.
    { at: openingPoint(level, { u: 0, v: -6 }), radius: 12 },
    { at: openingPoint(level, { u: 0, v: -17 }), radius: 6 },
    { at: openingPoint(level, { u: 0, v: 6 }), radius: 7 },
    // And where the opening's bite is played before it: a thicket, a stack of crates or rocks stood in the middle of it on 8 islands of 24 (446).
    ...openingGround(level),
    ...(level.byRoad === true ? [] : [...(level.noShelter === true ? [] : [{ at: centre(level.strongpoint), radius: 13 }]), { at: centre(level.strongpointStep), radius: 11 }]),
    ...level.relays.flatMap((r) => (r.zone === undefined ? [{ at: r.box, radius: 4.5 }] : [])),
    ...park.views.flatMap((v) => (v.kind === 'glass' ? [] : [{ at: centre(v.cells[0]!), radius: 5.5 }])),
    ...(level.closedCenters ?? []).map((c) => ({ at: centre(c.step), radius: 7 })),
    ...ownSpots(level, park),
  ]
  if (way !== undefined) {
    spots.push({ at: way.town.at, radius: 8 }, { at: add(way.town.at, scale(sideStep(way.town.gate.yaw), 9)), radius: 6 }, { at: way.airfield.radio, radius: 6 })
    for (const w of way.airfield.wrecks) spots.push({ at: w.at, radius: 7 })
    for (const s of way.signs ?? []) spots.push({ at: s.at, radius: 3.5 })
  }
  const pads: { box: Bounds; round: number }[] = use.flatMap((u, c) => (u === 'building' ? [{ box: grown(cellBox(c as SiteCell), 1.5), round: 2 }] : []))
  // The guests' way in, from the road behind it to its door: the zoo's stands by the south edge, an area's by whichever its road comes to. (Till
  // 2026-12-23 it was level from its building to the south edge, which on the landing is the whole of the area: a strip 54 m wide and flat, end to end.)
  if (park.visitorCenter !== null) pads.push({ box: grown(entrance(park, park.visitorCenter, m), 3), round: 3 })
  // The control room's dome and its tunnel, where the night begins.
  pads.push({ box: grown(boundsOf([-9, 9].flatMap((u) => [1, 41].map((v) => openingPoint(level, { u, v }))).map((p) => ({ min: p, max: p }))), 1), round: 2 })
  for (const b of kept) pads.push({ box: grown(b, 2), round: 2 })
  const underStairs = linePads(level, park)
  pads.push(...underStairs, ...coasterPads(level, park), ...tunnelPads(level, park))

  const steps = new Set<number>(), oneWay = new Set([...alongside(laid?.ride ?? [], lane, m), ...walkedAlong(walk, lane), ...deckedOver(park, lane)])
  park.walk.forEach((c, i) => {
    const next = park.walk[i + 1]
    if (next !== undefined && next !== c) steps.add(pairKey(c, next))
  })
  const free = (c: number): boolean => use[c] === 'open'
  // Under a guests' deck that stands on a walk over the river that runs in a pipe, and the ground is level: the deck's foot was on its bed, and from its planks nobody saw over the fence (3 of 1332 zones, 2026-12-29).
  const wet = overWater(use)
  if (laidBy !== 2) for (const c of deckedOver(park, wet)) wet.delete(c)
  const joins = new Map<number, number>(laid?.walk.map((c, i) => [c, laid.joins[i]!]))
  const paving = (p: Vec2): boolean => { const c = cellAt(Math.floor(p.x / m), Math.floor(p.z / m)), j = c === null ? undefined : joins.get(c); return j !== undefined && onPaving(c!, j, p.x, p.z) }
  return {
    ...(laid === undefined || laidBy !== undefined ? {} : { paving }),
    m, bounds: { min: { x: 0, z: 0 }, max: { x: SITE.width * m, z: SITE.height * m } }, use, pens, zones, steps, spots, pads, kept, doors: level.houses?.doors ?? [],
    lanes: new Set([...lane].filter((c) => !oneWay.has(c) &&(use[c] === 'lane' || use[c] === 'walk') && (way === undefined || distance(centre(c as SiteCell), way.town.gate.at) > m / 2) && !underStairs.some(({ box: b }) => { const q = cellBox(c as SiteCell); return b.min.x < q.max.x && b.max.x > q.min.x && b.min.z < q.max.z && b.max.z > q.min.z }))), doorsOfLanes: laid?.doors ?? [], burn: new Set<number>(way?.lamps ?? []), wet, leaves: way && lastSteps(way.town.gate),
    // Nor does a kiosk of the day's walk stand in the middle of the way in from the gate to the road, which by day is an arch and no gate (672: island 47, 2026-12-28, one eight metres before it: he went by it at its side).
    day: laid ? { ...laid, growth: laid.growth.filter((p) => free(p.cell)), beside: laid.beside.filter(({ at }) => way === undefined || !beforeGate(way, at)) } : { ...walksOf(use), lane: [...lane] as SiteCell[], ride: [], growth: growsOn(park, free), lamps: [], beside: [], houses: [] },
    ridges: use.flatMap((u, c) => ((u === 'open' || u === 'forest') && park.terrain[c] === 'ridge' ? [centre(c as SiteCell)] : [])),
    cables: level.own === undefined ? [] : [...lowRails(level, park), ...[...(park.own?.lines ?? []), ...(park.own?.passing ?? [])].flatMap(({ posts, ring }) => posts.flatMap((p, i) => { const q = posts[i + 1] ?? (ring ? posts[0] : undefined); return q === undefined ? [] : [[p, q] as const] }))],
    benches: park.views.flatMap((v) => {
      const pen = park.pens.find((p) => p.id === v.pen)
      if (v.kind === 'glass' || pen === undefined) return []
      const at = centre(v.cells[0]!), to = middleOf(boundsOf(cellsOfPen(pen).map(cellBox))), off = viewBenchSpot(atan2(to.x - at.x, to.z - at.z))
      return [{ x: at.x + off.x, z: at.z + off.z }]
    }),
    // None where the night has a hut of its own, on a park made by hand (nor a clump, above).
    trees: laid?.trees.filter((p) => { if (laidBy !== undefined && p.byWalk === true) return false; const u = use[cellAt(Math.floor(p.x / m), Math.floor(p.z / m)) ?? 0]; return u !== 'square' && u !== 'building' }) ?? level.geometry.colliders.flatMap((c) => (c.id.startsWith('trunk:') && c.shape.kind === 'circle' ? [c.shape.center] : [])),
  }
}

/**
 * The squares of his lanes that his riders' trail goes along, and not only across: by day the two are one way there. Sunk, the trail was bridged over all of it at once, straight from where it came on to the lane to where it left it, and
 * where it goes round his barns that was 192 m of planks and rails through both of them: a stall and an aisle nobody got out of (island 42, 2026-12-28).
 */
function alongside(ride: readonly Vec2[], lane: ReadonlySet<number>, m: number): ReadonlySet<number> {
  const on = ride.map((p) => cellAt(Math.floor(p.x / m), Math.floor(p.z / m)) as number).filter((c, i, all) => c !== all[i - 1])
  return new Set(on.filter((c, i) => lane.has(c) && [on[i - 1], on[i + 1]].some((n) => n !== undefined && lane.has(n))))
}

/**
 * And those his guests' walk goes along: squares of both, side by side. Sunk, the walk was one footbridge of 71 m over the lane, and where the lane came up it came up under the planks; whoever fell in did not get out (the landing of
 * island 18, 2026-12-28). One square of both is a crossing, and has its bridge.
 */
const walkedAlong = (walk: ReadonlySet<number>, lane: ReadonlySet<number>): number[] => {
  const both = (c: number | null): boolean => c !== null && walk.has(c) && lane.has(c)
  return [...lane].filter((c) => both(c) && SIDES.some(({ out: o }) => both(cellAt(cellX(c as SiteCell) + o.x, cellY(c as SiteCell) + o.z))))
}

/** Whether a place is in the middle of the way in from the gate to the road, as wide as the walk there. */
const beforeGate = (way: NonNullable<BreachLevel['way']>, p: Vec2): boolean => { const f = gateFrame(way, p); return f.out > -1 && f.out < TOWN_GATE.way.out && Math.abs(f.across) < TOWN_GATE.gap.half }

/** Those of some squares a guests' deck before a pen stands on. Of his lanes: by day it stands on the level, and with the lane sunk under it its foot was on that floor, two metres and more down (687, 2026-12-28: 12 of 373 zones with lanes). */
const deckedOver = (park: Pick<ParkState, 'views'>, of: ReadonlySet<number>): number[] => park.views.flatMap((v) => (v.kind === 'glass' ? [] : v.cells.filter((c) => of.has(c))))

/** Of a park made by hand, which says nothing of its day: the squares its walk lies on, each going on to those beside it. */
function walksOf(use: readonly Use[]): Pick<LaidByDay, 'walk' | 'joins'> {
  const is = (c: number | null): boolean => c !== null && (use[c] === 'walk' || use[c] === 'square'), walk = use.flatMap((_, c) => (is(c) ? [c as SiteCell] : []))
  return { walk, joins: walk.map((c) => ([[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]] as const).reduce((m, [x, y, bit]) => (is(cellAt(cellX(c) + x, cellY(c) + y)) ? m | bit : m), 0)) }
}

/** The squares a walk, a lane or a strip of ground lies on over the river, which runs on under it. */
function overWater(use: readonly Use[]): Set<number> {
  const wet = (c: number, dx: number, dz: number): boolean => { const n = cellAt(cellX(c as SiteCell) + dx, cellY(c as SiteCell) + dz); return n !== null && use[n] === 'water' }
  return new Set(use.flatMap((u, c) => (['water', 'pen', 'building', 'kept'].includes(u) || !((wet(c, 1, 0) && wet(c, -1, 0)) || (wet(c, 0, 1) && wet(c, 0, -1))) ? [] : [c])))
}

/** From the middle of the gate he leaves by, 5.5 m to either side and out as far as he is seen to go. */
function lastSteps({ at, yaw }: { readonly at: Vec2; readonly yaw: number }): Bounds {
  const out = scale(sideStep(yaw), -14), wide = { x: out.z === 0 ? 0 : 5.5, z: out.x === 0 ? 0 : 5.5 }
  return boundsOf([at, add(at, out)].map((p) => ({ min: { x: p.x - wide.x, z: p.z - wide.z }, max: { x: p.x + wide.x, z: p.z + wide.z } })))
}

/**
 * The guests' building and the ground behind it, away from its door, as far as the edge of the square of the grid it stands in (squares.ts SQUARE_CELLS). In the zoo that is the site's own edge, beside which it stands; a
 * zone's house stands with its back to the outside, and what lies beyond is not his: until 2026-12-28 a strip of level ground 54 m wide ran on from there to the end of the block.
 */
function entrance(park: ParkState, corner: SiteCell, m: number): Bounds {
  const [x, z] = [cellX(corner), cellY(corner)], from = (c: number): number => Math.floor(c / SQUARE_CELLS) * SQUARE_CELLS, to = (c: number): number => from(c + 1) + SQUARE_CELLS
  const door = buildingDoor(park, 'visitorCenter', corner)
  let [dx, dz] = [cellX(door.inside) - cellX(door.outside), cellY(door.inside) - cellY(door.outside)]
  // Its door at its side, as the landing's where the path comes to it from there: the outside is the edge it stands at, and what lies opposite the door is his own ground (level for 96 m over half the landing, 2026-12-29).
  const [west, east, north, south] = [x - from(x), to(x) - x - 2, z - from(z), to(z) - z - 2], opposite = dx < 0 ? west : dx > 0 ? east : dz < 0 ? north : south
  if (opposite > 2 && (dx === 0 ? [west, east] : [north, south]).includes(0)) [dx, dz] = [0, 0]
  return {
    min: { x: (dx < 0 ? from(x) : x) * m, z: (dz < 0 ? from(z) : z) * m },
    max: { x: (dx > 0 ? to(x) : x + 2) * m, z: (dz > 0 ? to(z) : z + 2) * m },
  }
}

/** The side of a box a point outside it looks at it from. */
function sideToward(box: Bounds, p: Vec2): LandSide {
  const gaps: readonly [LandSide, number][] = [['north', box.min.z - p.z], ['south', p.z - box.max.z], ['west', box.min.x - p.x], ['east', p.x - box.max.x]]
  return gaps.reduce((a, b) => (b[1] > a[1] ? b : a))[0]
}

/** A unit step the way `yaw` looks (PlayerState.yaw), for the four ways a gate can face. */
const sideStep = (yaw: number): Vec2 => {
  const q = ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4
  return [{ x: 0, z: -1 }, { x: -1, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 0 }][q]!
}

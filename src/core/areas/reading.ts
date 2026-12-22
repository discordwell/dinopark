/**
 * What the island is worth as it stands (R254): who would come and for what, where they sleep, how they get there, what
 * each area takes and costs, and the one thing that holds the guests back now. A guest comes by plane, sleeps in a
 * resort, goes by road to an area and does one thing there; so the guests are the least of the seats, the rooms and
 * those who want to come. A pure function of the island, kept once a value.
 */
import {
  AREAS, BREAKOUT, HATCHERY, HEART, HOLD, LOAN, LOUD, NET, PEN, PLANES, RANGE, RATING, RESORT, RIDE, ROAD, type AreaId, type HeartId,
} from '../data/areas.ts'
import { FB_SPECIES } from '../data/frontBack.ts'
import { HUNTER, PREY } from '../data/island.ts'
import { reading as readSite } from '../frontback/hand.ts'
import { N, buildingsOf, cellOf, cheb, isPath, penEnds, sideOf, squareCells, xOf, yOf, type FbGround, type FbPen, type Turn } from '../frontback/park.ts'
import type { Lack, ParkReading } from '../frontback/rules.ts'
import { coatShare, readBrood, type BroodReading } from './hatchery.ts'
import { readSky, shadeOf, type SkyReading } from './net.ts'
import { atJeepGate, holds, rangeLand, starvesIn, suggestedKeep, type RangeLand } from './range.ts'
import { readRide, type RideReading } from './ride.ts'
import { groundOf, pieceCells, resortDoor } from './site.ts'
import type { Area, Isle, Range, Resort } from './state.ts'

/** Roads between two areas: 0 for the same one. */
const hopsOf = new Map<AreaId, ReadonlyMap<AreaId, number>>()
export function roadHops(from: AreaId, to: AreaId): number {
  let m = hopsOf.get(from)
  if (!m) {
    const d = new Map<AreaId, number>([[from, 0]])
    const queue: AreaId[] = [from]
    for (const at of queue) for (const n of AREAS.find((a) => a.id === at)!.roads) if (!d.has(n)) { d.set(n, d.get(at)! + 1); queue.push(n) }
    m = d
    hopsOf.set(from, m)
  }
  return m.get(to) ?? ROAD.share.length - 1
}
const roadShare = (hops: number): number => ROAD.share[Math.min(hops, ROAD.share.length - 1)]!

/** The cells where the planes or the guns are heard. */
export function loudCells(area: Area): { readonly strip: Uint8Array | null; readonly guns: Uint8Array | null } {
  const near = (cells: readonly number[], reach: number): Uint8Array => {
    const out = new Uint8Array(N)
    for (const c of cells) for (let y = yOf(c) - reach; y <= yOf(c) + reach; y++) for (let x = xOf(c) - reach; x <= xOf(c) + reach; x++) {
      const n = cellOf(x, y)
      if (n >= 0) out[n] = 1
    }
    return out
  }
  const strip = HEART[area.id].pieces.filter((p) => p.what === 'strip').flatMap(pieceCells)
  const guns = area.ranges.filter((r) => r.hunted).flatMap((r) => groundOf(area, r.id)?.cells ?? [])
  return { strip: strip.length ? near(strip, LOUD.strip) : null, guns: guns.length ? near(guns, LOUD.guns) : null }
}

export interface ResortReading {
  readonly resort: Resort
  readonly beds: number
  readonly loud: 'strip' | 'guns' | null
  /** What its front looks on, each once: water, a herd, an animal of the zoo's. */
  readonly views: readonly string[]
  /** Rooms people take: its beds, or half of them where it is loud, or none with no path to its door. */
  readonly rooms: number
  readonly joined: boolean
  readonly roomM: number
}

export interface PenRow {
  readonly pen: number
  readonly guests: number
  readonly loud: 'strip' | 'guns' | null
  /** It stands under the cliffs' net: nothing gets out, and guests see little of it (R275). */
  readonly dark: boolean
  readonly lack: Lack
  /** Its coat of two colours is worn by no other of its kind here, so it draws as the first does (hatchery.ts). */
  readonly newCoat: boolean
}

export interface RangeReading {
  readonly range: Range
  readonly ground: FbGround
  readonly land: RangeLand
  readonly holds: number
  readonly keep: number
  readonly suggests: number
  /** The jeeps' gate opens into it. */
  readonly jeeps: boolean
  /** Guests a month who come for it, and hunters among them. */
  readonly wanted: number
  readonly hunters: number
  readonly feeM: number
  readonly starvesIn: number | null
}

export type AreaLack = 'road' | 'rating' | null
export interface AreaReading {
  readonly area: Area
  readonly site: ParkReading
  readonly pens: readonly PenRow[]
  readonly resorts: readonly ResortReading[]
  readonly ranges: readonly RangeReading[]
  readonly ride: RideReading | null
  readonly brood: BroodReading | null
  readonly sky: SkyReading | null
  /** 0 to 10, and the share of guests it lets come. */
  readonly rating: number
  readonly comfort: number
  /** The share of guests the road from the beds leaves. */
  readonly road: number
  /** Guests a month who want to come to it, and who come now. */
  readonly wanted: number
  readonly guests: number
  readonly takesM: number
  readonly costsM: number
}

/** The one thing that holds guests back: no more want to come, no room for them, or no seat. */
export type HeldBy = 'wanted' | 'beds' | 'seats'
export interface IsleReading {
  readonly areas: readonly AreaReading[]
  readonly seats: number
  readonly beds: number
  readonly rooms: number
  readonly wanted: number
  /** Guests a month who would come as the island stands. */
  readonly guests: number
  readonly heldBy: HeldBy
  readonly takesM: number
  readonly costsM: number
  /** Breakouts expected a month, for the account. */
  readonly outs: number
  readonly leaseM: number
}

const FACING: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }

/** The ground a resort's rooms look over: what lies within RESORT.viewCells of it on the side of its door. */
export function viewCells(r: Pick<Resort, 'corner' | 'side' | 'turn'>): number[] {
  const cells = squareCells(r.corner, r.side) ?? []
  const [ox, oy] = FACING[r.turn]
  const out = new Set<number>()
  for (const c of cells) {
    for (let d = 1; d <= RESORT.viewCells + r.side; d++) {
      const n = cellOf(xOf(c) + ox * d, yOf(c) + oy * d)
      if (n >= 0 && !cells.includes(n) && Math.min(...cells.map((k) => cheb(k, n))) <= RESORT.viewCells) out.add(n)
    }
  }
  return [...out]
}

function readResort(area: Area, r: Resort, loud: ReturnType<typeof loudCells>): ResortReading {
  const cells = squareCells(r.corner, r.side) ?? []
  const hears = loud.guns && cells.some((c) => loud.guns![c]) ? 'guns' as const : loud.strip && cells.some((c) => loud.strip![c]) ? 'strip' as const : null
  const door = resortDoor(r)
  const views = new Set<string>()
  const animals = new Map<number, string>()
  for (const p of area.site.pens) animals.set(p.id, p.species)
  for (const g of area.ranges) if (g.prey || g.pack) animals.set(g.id, 'herd')
  const shade = area.sky?.flyers.length ? shadeOf(area) : null
  for (const n of viewCells(r)) {
    if (shade?.[n]) views.add('flyers')
    if (area.site.terrain[n] === 'water') views.add('water')
    const a = animals.get(area.site.owner[n]!)
    if (a) views.add(a)
  }
  const joined = door >= 0 && isPath(area.site.kind[door]!)
  const rooms = joined ? Math.round(RESORT.beds * (hears ? LOUD.roomsLet : 1)) : 0
  return { resort: r, beds: RESORT.beds, loud: hears, views: [...views].sort(), rooms, joined, roomM: RESORT.roomM + RESORT.viewM * Math.min(views.size, RESORT.viewsMost) }
}

function readRange(area: Area, range: Range): RangeReading {
  const ground = groundOf(area, range.id)!
  const land = rangeLand(area, ground.cells)
  const jeeps = atJeepGate(area, ground)
  const heads = (n: number): number => Math.min(n, RANGE.countMost)
  const draw = (range.prey ? PREY[range.prey.kind].draw * heads(range.prey.n) : 0) + (range.pack ? HUNTER[range.pack.kind].draw * heads(range.pack.n) : 0)
  const room = Math.min(1, land.cells / RANGE.roomCells)
  const reached = jeeps || (ground.front >= 0 && isPath(area.site.kind[ground.front]!))
  const keep = range.keep ?? suggestedKeep(land, range.prey?.kind)
  const over = range.pack ? Math.max(0, range.pack.n - keep) : 0
  // Hunters come for what may be shot: the pack over its keep, and what it will breed.
  const hunters = range.hunted && jeeps && range.pack ? Math.min(RANGE.huntersMost, Math.max(2, over + Math.floor(range.pack.n * HUNTER[range.pack.kind].young))) : 0
  const share = jeeps ? RANGE.drive * (0.35 + 0.65 * room) : RANGE.look
  return {
    range, ground, land, holds: holds(land, range.prey?.kind ?? 'gallimimus'), keep, suggests: suggestedKeep(land, range.prey?.kind), jeeps,
    wanted: reached ? draw * share * (range.hunted ? 0.7 : 1) + hunters : 0, hunters, feeM: jeeps ? RANGE.driveFeeM : RANGE.lookFeeM, starvesIn: starvesIn(range, land),
  }
}

/** A pen with any of its squares under the cliffs' net. */
export const underNet = (area: Area, p: Pick<FbPen, 'corner' | 'species'>): boolean => !!area.sky && squareCells(p.corner, sideOf(p.species))!.some((c) => shadeOf(area)[c])

/** The rating: hunters loose and behind wire take from it, stations and the command center add. */
export function ratingOf(area: Area): number {
  const loose = area.ranges.reduce((n, r) => n + (r.pack?.n ?? 0), 0)
  const stations = buildingsOf(area.site, 'station').length
  const wire = area.site.pens.filter((p) => p.fence === 'wire' && FB_SPECIES[p.species].tags.includes('hunter') && !underNet(area, p)).length
  const r = RATING.base + (loose > 0 ? RATING.loose : 0) + (loose > RATING.many ? RATING.manyLoose : 0) + Math.max(RATING.wireHunterMost, RATING.wireHunter * wire)
    + (stations > 0 ? RATING.station[0] : 0) + (stations > 1 ? RATING.station[1] : 0) + (buildingsOf(area.site, 'control').length ? RATING.control : 0)
  return Math.max(0, Math.min(10, r))
}

const kept = new WeakMap<Area, Omit<AreaReading, 'road' | 'guests' | 'takesM'> & { readonly plain: number; readonly feesM: number }>()
/** What an area is by itself, before the roads and the beds of the rest: kept once an area value. */
function readArea(area: Area) {
  let r = kept.get(area)
  if (r) return r
  const site = readSite(area.site)
  const loud = loudCells(area)
  const pens = site.pens.map((p): PenRow => {
    const { front } = penEnds(p.pen)
    const hears = front >= 0 && loud.guns?.[front] ? 'guns' as const : front >= 0 && loud.strip?.[front] ? 'strip' as const : null
    const coat = coatShare(area, p.pen, p.nth), dark = underNet(area, p.pen)
    return { pen: p.pen.id, guests: (p.guests / PEN.per) * coat * (hears ? LOUD.penDraw : 1) * (dark ? NET.dark : 1), loud: hears, dark, lack: p.lack, newCoat: coat > 1 }
  })
  const resorts = area.resorts.map((x) => readResort(area, x, loud))
  const ranges = area.ranges.map((x) => readRange(area, x))
  const ride = area.ride ? readRide(area, area.ride) : null
  const brood = readBrood(area, site), sky = readSky(area)
  const riders = ride ? Math.min(ride.wanted, ride.saddles) : 0
  const rating = ratingOf(area)
  const comfort = RATING.comfort[Math.round(rating)]!
  const items = [
    ...pens.map((p) => [p.guests, PEN.feeM] as const), ...ranges.map((x) => [x.wanted, x.feeM] as const), ...(ride ? [[riders, ride.feeM] as const] : []),
    ...(brood ? [[brood.wanted, HATCHERY.feeM] as const] : []), ...(sky ? [[sky.wanted, sky.feeM] as const] : []),
  ]
  const plain = items.reduce((n, [g]) => n + g, 0)
  const feesM = items.reduce((n, [g, fee]) => n + g * fee, 0)
  const b = area.site.buildings
  const big = (s: (typeof area.site.pens)[number]['species']): number => (FB_SPECIES[s].large ? PEN.upkeepM.rex : FB_SPECIES[s].side >= 4 ? PEN.upkeepM.large : PEN.upkeepM.small)
  const costsM = HOLD.areaM + (HEART[area.id].pieces.some((p) => p.what === 'strip') ? HOLD.strips : 0)
    + area.resorts.length * RESORT.upkeepM + area.ranges.length * RANGE.upkeepM + (area.ride ? RIDE.upkeepM : 0) + (brood ? HATCHERY.upkeepM : 0)
    + b.filter((x) => x.kind === 'station').length * HOLD.station + b.filter((x) => x.kind === 'yard').length * HOLD.yard + b.filter((x) => x.armoury).length * HOLD.armoury
    + area.site.pens.reduce((n, p) => n + big(p.species), 0)
    + (sky ? sky.cells.length * NET.upkeepM.cell + area.sky!.flyers.length * NET.upkeepM.flyer + area.sky!.lookouts.length * NET.upkeepM.lookout : 0)
  r = { area, site, pens, resorts, ranges, ride, brood, sky, rating, comfort, wanted: plain * comfort, costsM, plain, feesM }
  kept.set(area, r)
  return r
}

export const seatsOf = (planes: number): number => (planes <= 0 ? PLANES.seats : PLANES.bigger[Math.min(planes, PLANES.bigger.length) - 1]!.seats)

const isles = new WeakMap<Isle, IsleReading>()
export function readIsle(isle: Isle): IsleReading {
  let out = isles.get(isle)
  if (out) return out
  const rows = isle.areas.map(readArea)
  const beds = rows.reduce((n, a) => n + a.resorts.reduce((m, r) => m + r.beds, 0), 0)
  const rooms = rows.reduce((n, a) => n + a.resorts.reduce((m, r) => m + r.rooms, 0), 0)
  // Whoever comes for an area sleeps in the rooms nearest to it, and those left over a middling way off: so a resort
  // never sends a guest away wherever it stands, and one near what people come for brings more.
  const roadTo = (id: HeartId, need: number): number => {
    if (rooms === 0 || need <= 0) return roadShare(roadHops('landing', id))
    const near = rows.map((a) => ({ rooms: a.resorts.reduce((m, r) => m + r.rooms, 0), share: roadShare(roadHops(a.area.id, id)) }))
    near.sort((a, b) => b.share - a.share)
    let left = need, sum = 0
    for (const n of near) {
      const take = Math.min(left, n.rooms)
      sum += take * n.share
      left -= take
    }
    return (sum + left * roadShare(ROAD.unhoused)) / need
  }
  const roads = rows.map((a) => roadTo(a.area.id, a.wanted))
  const wants = rows.map((a, i) => a.wanted * roads[i]!)
  const wanted = wants.reduce((n, g) => n + g, 0)
  const seats = seatsOf(isle.planes)
  const guests = Math.min(wanted, rooms, seats)
  const share = wanted > 0 ? guests / wanted : 0
  const areas = rows.map((a, i): AreaReading => {
    const come = wants[i]! * share
    const { plain, feesM, ...rest } = a
    // What its rooms let is the area's the rooms stand in.
    const let$ = rooms > 0 ? a.resorts.reduce((m, r) => m + r.rooms * r.roomM, 0) * (guests / rooms) : 0
    return { ...rest, road: roads[i]!, wanted: wants[i]!, guests: come, takesM: (plain > 0 ? come * (feesM / plain) : 0) + let$ }
  })
  const takesM = areas.reduce((n, a) => n + a.takesM, 0), leaseM = HOLD.leaseM + HOLD.leaseShare * Math.max(0, takesM - HOLD.clearM)
  const costsM = leaseM + isle.loanM * LOAN.monthShare + areas.reduce((n, a) => n + a.costsM, 0)
  const outs = areas.reduce((n, a) => n + a.area.site.pens.reduce((m, p) => m + FB_SPECIES[p.species].menace * BREAKOUT.months, 0), 0)
  out = {
    areas, seats, beds, rooms, wanted, guests, heldBy: guests >= wanted - 1e-9 ? 'wanted' : rooms <= seats ? 'beds' : 'seats',
    takesM, costsM, leaseM, outs,
  }
  isles.set(isle, out)
  return out
}

/** The money the island takes a month with `guests` in its beds. */
export const takesAt = (r: IsleReading, guests: number): number => (r.guests > 0 ? (r.takesM * guests) / r.guests : guests * RESORT.roomM)


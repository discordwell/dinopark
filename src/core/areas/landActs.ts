/**
 * Land by the square (R449; notes/design/13, "The land"): what some squares cost and are large enough for, a zone bought on them, squares added to one, empty ones sold for half, a zone
 * named. The page's grid and the scripted players ask `landSays`; acts.ts does what comes of a click. Pure.
 */
import { heartOf, kindOf, usualName, zoneOf, zoneId, type HeartId } from '../data/areas.ts'
import { LAND_M, SQUARES, USE, USES, ZONE_NAME, kindFor, squareIs, useOf, type SquareLand, type Use } from '../data/squares.ts'
import { coastersClear } from '../frontback/coasterAct.ts'
import { askedOn } from './folk.ts'
import { KIND, N, cellOf, xOf, yOf } from '../frontback/park.ts'
import { linesClear } from '../frontback/lineAct.ts'
import { laidOn, cellOfSpot } from '../frontback/pieces.ts'
import { groundsOf } from '../squares/ground.ts'
import { housesMore } from '../squares/heart.ts'
import { besides, blockFor, blockOf, canAdd, closesRoad, inBlock, joined, lacksFor, mostly, squareOfCell, squaresM, squaresRefused, type SquaresNo } from '../squares/zones.ts'
import { hungOver } from './farGround.ts'
import { farOff } from './farLine.ts'
import { goodName } from './hatchery.ts'
import { rocksInReach } from './net.ts'
import { NOT_HIS, PIECE_ID, lent, newZone, pieceCells } from './site.ts'
import { zoneOn, zonesOn, type Area, type Isle } from './state.ts'

export type LandAct =
  | { readonly do: 'zone'; readonly use: Use; readonly squares: readonly number[]; readonly name?: string }
  | { readonly do: 'moreLand'; readonly area: HeartId; readonly squares: readonly number[] }
  | { readonly do: 'lessLand'; readonly area: HeartId; readonly squares: readonly number[] }
  | { readonly do: 'nameZone'; readonly area: HeartId; readonly name: string }

/** Why it cannot be: the squares themselves (`SquaresNo`); too few for the kind; no rock among them; nowhere on them for its house; something stands there; too little would be left. */
export type LandNo = SquaresNo | 'few' | 'rock' | 'house' | 'built' | 'left' | 'far'

/** Every square that is somebody's: his, by zone. */
export const ownedBy = (isle: Pick<Isle, 'areas'>): ReadonlyMap<number, HeartId> => new Map(zonesOn(isle).flatMap((z) => z.squares.map((q) => [q, z.id] as const)))
const owned = (isle: Pick<Isle, 'areas'>): ReadonlySet<number> => new Set(ownedBy(isle).keys())
/** Squares he has bought: the landing's were given. */
const bought = (isle: Pick<Isle, 'areas'>): number => zonesOn(isle).reduce((n, z) => n + (z.id === 'landing' ? z.squares.filter((q) => squareIs(q) !== 'landing').length : z.squares.length), 0)

export interface LandSays {
  readonly no: SquaresNo | null
  readonly landM: number
  readonly grounds: readonly SquareLand[]
  /** Each kind with its price, land and house, and what these squares lack for it. */
  readonly uses: readonly { readonly use: Use; readonly priceM: number; readonly lacks: ReturnType<typeof lacksFor> }[]
}
/** What the squares he has drawn over are, cost and would do for. */
export function landSays(isle: Pick<Isle, 'seed' | 'areas'>, squares: readonly number[]): LandSays {
  const { no, landM, grounds } = landIs(isle, squares)
  return { no, landM, grounds, uses: USES.map((use) => ({ use, priceM: Math.round((landM + USE[use].houseM) * 10) / 10, lacks: lacksOn(isle, use, squares, grounds, no) })) }
}
/** The same but for what they would do for, which takes its time to say. */
export const landIs = (isle: Pick<Isle, 'seed' | 'areas'>, squares: readonly number[]): Pick<LandSays, 'no' | 'landM' | 'grounds'> => ({ no: squares.length === 0 ? null : squaresRefused(squares, owned(isle)), landM: squaresM(squares, bought(isle)), grounds: groundsOf(isle.seed, squares) })
/** What squares he can have lack for a use: too few, no rock among them; or none that a mast could be set on once the net hangs where it does best (690). */
export function lacksOn(isle: Pick<Isle, 'seed' | 'areas'>, use: Use, squares: readonly number[], grounds: readonly SquareLand[], no: SquaresNo | null): ReturnType<typeof lacksFor> {
  const short = lacksFor(use, grounds)
  return short !== null || use !== 'aviary' || no !== null || rocky(isle, squares) ? short : { rock: true }
}
/** Whether the net on these squares has a rock in reach. The ground is the island's for good, so what was found for the same squares stands. */
const netted = new Map<string, boolean>()
function rocky(isle: Pick<Isle, 'seed' | 'areas'>, all: readonly number[]): boolean {
  const squares = [...all].sort((p, q) => p - q), key = `${isle.seed}:${squares.join()}`, known = netted.get(key)
  if (known !== undefined) return known
  const his = owned(isle), block = blockFor(squares, his), area = newZone(isle.seed, zoneId('aviary', 1, block.x, block.y), 0, squares, his), is = area === null || rocksInReach(area).length > 0
  if (netted.size > 4000) netted.clear()
  netted.set(key, is)
  return is
}
/** The next number for a zone of a use: one more than the highest there is. */
export const nextNumber = (isle: Pick<Isle, 'areas'>, use: Use): number => 1 + Math.max(0, ...isle.areas.filter((a) => useOf(zoneOf(a.id).kind) === use).map((a) => zoneOf(a.id).n))
/** What it is called if he says nothing. */
export const nameFor = (isle: Pick<Isle, 'areas'>, use: Use): string => usualName(kindFor(use, 'meadow'), nextNumber(isle, use))

export type ZoneOut = { readonly area: Area; readonly priceM: number } | { readonly why: LandNo; readonly least?: number }
/** The zone such a click would give him, before it is paid for. */
export function zoneFrom(isle: Pick<Isle, 'seed' | 'areas' | 'day'>, a: Extract<LandAct, { do: 'zone' }>): ZoneOut {
  const says = landSays(isle, a.squares)
  if (a.squares.length === 0) return { why: 'few', least: USE[a.use].least }
  if (says.no !== null) return { why: says.no }
  const { lacks, priceM } = says.uses.find((u) => u.use === a.use)!
  if (lacks !== null) return 'least' in lacks ? { why: 'few', least: lacks.least } : { why: 'rock' }
  const all = owned(isle), squares = [...a.squares].sort((p, q) => p - q), block = blockFor(squares, all), id = zoneId(kindFor(a.use, mostly(says.grounds)), nextNumber(isle, a.use), block.x, block.y)
  const area = newZone(isle.seed, id, isle.day, squares, all, hungOver(isle, block)), name = a.name === undefined ? null : goodName(a.name, ZONE_NAME)
  if (area === null) return { why: 'house' }
  return { area: name === null || name === nameFor(isle, a.use) ? area : { ...area, name }, priceM }
}

/** The squares a zone could have besides, in its block. */
export const moreFor = (isle: Pick<Isle, 'areas'>, area: Pick<Area, 'id' | 'squares' | 'heart' | 'land'>): readonly number[] => (area.squares === undefined ? [] : canAdd(area.id, area.squares, owned(isle)))
const cellsOn = (area: Pick<Area, 'id'>, squares: readonly number[]): readonly number[] => { const of = inBlock(area.id, squares); return Array.from({ length: N }, (_, c) => c).filter((c) => of.includes(squareOfCell(xOf(c), yOf(c)))) }

/** The zone with more land, and what that costs. */
export function withMore(isle: Pick<Isle, 'areas'>, area: Area, squares: readonly number[]): ZoneOut {
  if (area.squares === undefined || squares.length === 0) return { why: 'far' }
  const can = moreFor(isle, area)
  if (squares.some((q) => !can.includes(q))) return { why: squares.some((q) => squareIs(q) !== 'land' || owned(isle).has(q)) ? 'taken' : 'far' }
  const all = [...area.squares, ...squares].sort((p, q) => p - q)
  if (!joined(all)) return { why: 'apart' }
  if (closesRoad(squares, owned(isle))) return { why: 'road' }
  const kind = area.site.kind.slice(), owner = area.site.owner.slice()
  for (const c of cellsOn(area, squares)) { kind[c] = KIND.free; owner[c] = -1 }
  // A breeding zone grown to four squares, and to six, is given the nest house that one bought so large has.
  const here = inBlock(area.id, all), fresh = new Set(cellsOn(area, squares)), over = !!area.site.lines?.length || !!area.site.coasters?.length, laid = new Set([...laidOn(area.site.decor).keys()].map(cellOfSpot)), hung = hungOver(isle, blockOf(area.id))
  const bare = (c: number): boolean => !hung.has(c) && (fresh.has(c) || !over && kind[c] === KIND.free && !laid.has(c) && !area.ride?.includes(c))
  const grown = area.heart === undefined ? null : housesMore(kindOf(area.id), area.heart, here, area.site.terrain, bare)
  grown?.heart.pieces.forEach((p, i) => { if (i >= area.heart!.pieces.length) for (const c of pieceCells(p)) { kind[c] = KIND.building; owner[c] = PIECE_ID + i } })
  return { area: { ...area, squares: all, ...(grown === null ? {} : { heart: grown.heart }), site: { ...area.site, kind, owner, squares: here, ...(grown === null ? {} : { terrain: [...grown.terrain] }) } }, priceM: squaresM(squares, bought(isle)) }
}

/** Whether nothing stands on these of a zone's squares: no house, no walk, nothing of the garden, and no cable or track over them. */
export function isBare(area: Area, squares: readonly number[]): boolean {
  const cells = cellsOn(area, squares), { site } = area, on = new Set(cells), came = new Set(heartOf(area).paths.flatMap((run) => run.map(([x, y]) => cellOf(x, y))))
  // The walk that joins it to the zone beside it (joins.ts) is nothing he put there: it goes with the square.
  const joins = (c: number): boolean => site.kind[c] === KIND.path && site.pathParent[c] === -1 && !came.has(c)
  if (cells.some((c) => site.kind[c] !== KIND.free && !joins(c)) || site.grounds.some((g) => g.cells.some((c) => on.has(c))) || [...laidOn(site.decor).keys()].some((s) => on.has(cellOfSpot(s)))) return false
  if (area.ride?.some((c) => on.has(c)) || area.sky?.masts.some((c) => on.has(c))) return false
  if (!site.lines?.length && !site.coasters?.length) return true
  const after = shut(area, squares)
  return linesClear(lent(after), lent(area)) === null && coastersClear(lent(after), lent(area)) === null
}
function shut(area: Area, squares: readonly number[]): Area {
  const kind = area.site.kind.slice(), owner = area.site.owner.slice(), pathParent = area.site.pathParent.slice(), left = zoneOn(area).squares.filter((q) => !squares.includes(q))
  for (const c of cellsOn(area, squares)) { kind[c] = KIND.building; owner[c] = NOT_HIS; pathParent[c] = -2 }
  return { ...area, squares: left, site: { ...area.site, kind, owner, pathParent, squares: inBlock(area.id, left) } }
}
/** Whether a zone has nothing on it but what came with it. */
export function isUntouched(area: Area): boolean {
  const { site } = area, own = new Set(site.buildings.filter((b) => b.id < 3).map((b) => b.id))
  return site.pens.length === 0 && site.buildings.every((b) => own.has(b.id)) && site.grounds.length === 0 && !site.decor?.length && !site.lines?.length && !site.coasters?.length && !area.ride && !area.nursery
    && area.ranges.length === 0 && area.resorts.every((r) => r.given) && (area.sky === null || area.sky.lookouts.length === 0) && (area.brood === undefined || area.brood.young.length + area.brood.clutches.length === 0)
    && !site.kind.some((k, c) => k !== KIND.free && site.owner[c]! < PIECE_ID && !own.has(site.owner[c]!) && site.pathParent[c] !== -1 && site.laneParent[c] !== -1)
}

const half = (n: number): number => Math.round(n * LAND_M.back * 10) / 10
/** The zone with less land, or none of it (`area` null: it is sold whole, and the lines from zone to zone that stand in it are taken down), and what comes back for it. */
export function withLess(isle: Isle, area: Area, squares: readonly number[]): { readonly area: Area | null; readonly backM: number } | { readonly why: LandNo; readonly least?: number } {
  const use = useOf(zoneOf(area.id).kind)
  if (use === null || area.squares === undefined || squares.length === 0 || squares.some((q) => !area.squares!.includes(q))) return { why: 'far' }
  const left = area.squares.filter((q) => !squares.includes(q)), landM = half(squaresM(squares, Math.max(0, bought(isle) - squares.length)))
  if (left.length === 0) {
    const waits = isle.lost?.some((l) => l.from.area === area.id) === true || isle.crates.some((c) => c.at === area.id)
    const lines = farOff(isle, area.id)
    return isUntouched(lines.isle.areas.find((a) => a.id === area.id)!) && !waits ? { area: null, backM: Math.round((landM + half(USE[use].houseM) + lines.backM) * 10) / 10 } : { why: 'built' }
  }
  if (!isBare(area, squares)) return { why: 'built' }
  if (!joined(left)) return { why: 'apart' }
  if (left.length < USE[use].least) return { why: 'left', least: USE[use].least }
  return { area: shut(area, squares), backM: landM }
}
/** The island without a zone he has sold. */
export function withoutZone(isle: Isle, id: HeartId): Isle {
  const less = <V>(of: Readonly<Partial<Record<HeartId, V>>>): Partial<Record<HeartId, V>> => Object.fromEntries(Object.entries(of).filter(([k]) => k !== id)) as Partial<Record<HeartId, V>>
  const byRoad = isle.byRoad?.filter((t) => t.by !== id), { byRoad: _b, ...rest } = isle
  return {
    ...rest, ...((k) => (k.length ? { asked: k } : {}))(askedOn(isle)), areas: isle.areas.filter((a) => a.id !== id), wishes: less(isle.wishes), asks: less(isle.asks), shut: isle.shut.filter((s) => s.area !== id), lastOut: isle.lastOut?.area === id ? null : isle.lastOut,
    ...(isle.order ? { order: less(isle.order) } : {}), ...(isle.unrest ? { unrest: isle.unrest.filter((u) => u.area !== id) } : {}), ...(byRoad?.length ? { byRoad } : {}),
  }
}

/** What the cheapest square more for a zone costs; null where it can have none. */
export function moreLandM(isle: Pick<Isle, 'areas'>, area: Area): number | null {
  const all = moreFor(isle, area).flatMap((q) => { const out = withMore(isle, area, [q]); return 'priceM' in out ? [out.priceM] : [] })
  return all.length === 0 ? null : Math.min(...all)
}
/** Squares nobody has, that are for sale. */
export const forSaleNow = (isle: Pick<Isle, 'areas'>): readonly number[] => { const all = owned(isle); return SQUARES.filter((q) => squareIs(q) === 'land' && !all.has(q)) }
const least = new WeakMap<Isle['areas'], number | null>()
/** What the cheapest thing costs that he can have on land now, whatever it is for: a hotel wants one square and a zoo two. "Plots from $47.1M" had stood over a hotel for $36.8M (2026-12-29). */
export function leastLandM(isle: Pick<Isle, 'seed' | 'areas'>): number | null {
  let out = least.get(isle.areas)
  if (out === undefined) {
    const single = USES.filter((u) => USE[u].least === 1), all = forSaleNow(isle).flatMap((q) => (squaresRefused([q], owned(isle)) === null ? single.map((u) => squaresM([q], bought(isle)) + USE[u].houseM) : [])), zoo = nextLandM(isle)
    if (zoo !== null) all.push(zoo)
    least.set(isle.areas, (out = all.length === 0 ? null : Math.min(...all)))
  }
  return out
}
const cheapest = new WeakMap<Isle['areas'], number | null>()
/** What the cheapest zone there is costs now: two squares that touch, and a keepers' house; null with no such two left. */
export function nextLandM(isle: Pick<Isle, 'areas'>): number | null {
  let out = cheapest.get(isle.areas)
  if (out === undefined) {
    const free = forSaleNow(isle), has = bought(isle), pairs = free.flatMap((q) => besides(q).filter((n) => n > q && free.includes(n)).map((n) => squaresM([q, n], has)))
    cheapest.set(isle.areas, (out = pairs.length === 0 ? null : Math.min(...pairs) + USE.zoo.houseM))
  }
  return out
}

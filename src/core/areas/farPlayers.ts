/**
 * How a scripted player lays a gondola from one zone to another (notes/design/13, "From zone to zone"): he looks at the two zones between which most guests stay away for the road, draws from a station in
 * the one over whatever zones of his lie on the way to a station in the other, and buys it where the hand says it pays. He sees what the hand shows (`tryAct`). Pure.
 */
import { ROAD, type HeartId } from '../data/areas.ts'
import { SQUARE_CELLS } from '../data/squares.ts'
import { postAt } from '../frontback/line.ts'
import { postFault, stationSpots } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { KIND, N, type LinePost } from '../frontback/park.ts'
import { apart, type At } from '../frontback/rideSight.ts'
import { gapOf } from '../squares/zones.ts'
import { tryAct, type AreaAct, type Tried } from './acts.ts'
import { ISLAND, farPost, frameOf, parkOf, postBy } from './farGround.ts'
import { layFar } from './farLine.ts'
import { sharesOn } from './farRows.ts'
import { outward } from './farWay.ts'
import { readIsle } from './reading.ts'
import { areaOf, waysOn, zoneOn, zonesOn, type FarPost, type Isle } from './state.ts'

/** What it is to go on into a zone that touches this one, or lies a square of the island or two away: over a zone of his in between sooner than round it. */
const ONWARD = [1, 2.2, 3.6]
/** The zones one after another from one to the other, each near enough to the next for a cable; null where none lead there. */
export function zonesTo(isle: Isle, from: HeartId, to: HeartId): readonly HeartId[] | null {
  const zones = zonesOn(isle), cost = new Map([[from, 0]]), back = new Map<HeartId, HeartId>(), done = new Set<HeartId>()
  for (;;) {
    const z = [...cost].filter(([id]) => !done.has(id)).sort((a, b) => a[1] - b[1])[0]?.[0]
    if (z === undefined) return null
    if (z === to) { const way: HeartId[] = []; for (let at: HeartId | undefined = z; at !== undefined; at = back.get(at)) way.unshift(at); return way }
    done.add(z)
    const own = zones.find((q) => q.id === z)!
    for (const n of zones) {
      const m = cost.get(z)! + (ONWARD[gapOf(own.squares, n.squares)] ?? Infinity)
      if (!done.has(n.id) && m < (cost.get(n.id) ?? Infinity)) { cost.set(n.id, m); back.set(n.id, z) }
    }
  }
}

const on = (isle: Isle, p: FarPost): At => postAt(postBy(isle, p.post, p.zone, ISLAND))
/** The middle of a zone, in squares of the island. */
const middle = (isle: Isle, id: HeartId): At => { const s = zoneOn(areaOf(isle, id)!).squares; return { x: (s.reduce((n, q) => n + (q % 12) + 0.5, 0) / s.length) * SQUARE_CELLS, y: (s.reduce((n, q) => n + Math.floor(q / 12) + 0.5, 0) / s.length) * SQUARE_CELLS } }
/** The stations of a zone that are nearest to a place, with little path to lay. */
const stations = (isle: Isle, zone: HeartId, near: At, n: number): readonly FarPost[] =>
  stationSpots(parkOf(areaOf(isle, zone)!)).filter((s) => s.wayM < 1.5).map(({ post, wayM }) => ({ p: { zone, post }, m: apart(on(isle, { zone, post }), near) * 0.15 + wayM })).sort((a, b) => a.m - b.m).filter((_, i) => i % 6 === 0).slice(0, n).map((s) => s.p)

/** Lines from a station in one zone to one in another, by the towers the hand would set, `most` at most. `tries`: how many stations of each are looked at. */
export function farWays(isle: Isle, from: HeartId, to: HeartId, most = 3, tries = 3): readonly (readonly FarPost[])[] {
  const way = zonesTo(isle, from, to), out: (readonly FarPost[])[] = []
  if (!way || way.length < 2) return out
  for (const a of stations(isle, from, middle(isle, way[1]!), tries)) for (const b of stations(isle, to, middle(isle, way.at(-2)!), tries)) {
    if (out.length === most) return out
    let posts: readonly FarPost[] | null = [a]
    for (const zone of way.slice(1)) posts = posts && onTo(isle, posts, zone, zone === to ? b : null, on(isle, b))
    if (posts && layFar({ ...isle, cashM: 1e4 }, { do: 'far', what: 'lay', id: null, posts, ring: false }).ok) out.push(posts)
  }
  return out
}
/** The first of them, or null where none leads there. */
export const farBetween = (isle: Isle, from: HeartId, to: HeartId): readonly FarPost[] | null => farWays(isle, from, to, 1)[0] ?? null
/** The line gone on with into the next zone: to a station there, or to a tower on the way to `end`. */
function onTo(isle: Isle, posts: readonly FarPost[], zone: HeartId, station: FarPost | null, end: At): readonly FarPost[] | null {
  const ground = outward(isle, zone), frame = frameOf(zone), already = posts.map((p) => postBy(isle, p.post, p.zone, frame)), last = already.at(-1)!, from = on(isle, posts.at(-1)!)
  const masts = (): LinePost[] => Array.from({ length: N }, (_, c) => c).filter((c) => ground.kind[c] === KIND.free).map((cell): LinePost => ({ what: 'mast', cell, high: true })).filter((p) => !postFault(ground, p, -1, already))
    .map((p) => { const at = postAt(p), q = { x: at.x + frame.x, y: at.y + frame.y }; return { p, m: apart(from, q) + apart(q, end) } }).sort((a, b) => a.m - b.m).slice(0, 12).map((x) => x.p)
  for (const target of station ? [station.post] : masts()) {
    const towers = towersToward(ground, last, target, true, -1, already)
    if (towers) return [...posts, ...[...towers, target].flatMap((p) => farPost(p, zone) ?? [])]
  }
  return null
}

export interface FarOffer { readonly act: Extract<AreaAct, { do: 'far' }>; readonly tried: Extract<Tried, { ok: true }>; readonly from: HeartId; readonly to: HeartId; /** Months in which it has brought back what it cost. */ readonly months: number }
/** The lines he would think of, the soonest paid for first. `pairs`: how many pairs of zones he tries, those first between which most stay away. */
export function farOffers(isle: Isle, pairs = 4): readonly FarOffer[] {
  const { steps } = waysOn(isle), goOn = sharesOn(isle, (a, b) => ROAD.share[Math.min(steps(a, b), ROAD.share.length - 1)]!), read = readIsle(isle)
  const all = read.areas.flatMap((a, i) => read.areas.slice(i + 1).map((b) => {
    const rooms = (x: typeof a): number => x.resorts.reduce((n, r) => n + r.rooms, 0)
    return { from: a.area.id, to: b.area.id, away: (ROAD.line - goOn(a.area.id, b.area.id)) * (Math.min(rooms(a), b.wanted) + Math.min(rooms(b), a.wanted)) }
  })).filter((p) => p.away > 0.5).sort((a, b) => b.away - a.away).slice(0, pairs)
  return all.flatMap(({ from, to }) => farOffer(isle, from, to) ?? []).sort((a, b) => a.months - b.months)
}
/** Of the lines he finds between two zones the one that is paid for soonest, or null with none. */
export function farOffer(isle: Isle, from: HeartId, to: HeartId): FarOffer | null {
  return farWays(isle, from, to).flatMap((posts): FarOffer[] => {
    const act = { do: 'far', what: 'lay', id: null, posts, ring: false, set: { open: true } } as const, tried = tryAct({ ...isle, cashM: Math.max(isle.cashM, 1e4) }, act)
    return tried.ok ? [{ act, tried, from, to, months: tried.netM > 0 ? tried.priceM / tried.netM : Infinity }] : []
  }).sort((a, b) => a.months - b.months || a.tried.priceM - b.tried.priceM)[0] ?? null
}
/** Months within which it has to be paid for: he does not wait longer for his money. */
const SOON = 24
/** The one he buys now, or null: there is none that pays, or not the money for it. */
export function farClick(isle: Isle): AreaAct | null {
  if (isle.areas.length < 3 || isle.cashM < 12) return null
  const best = farOffers(isle)[0]
  return best && best.months <= SOON && best.tried.priceM <= isle.cashM ? best.act : null
}

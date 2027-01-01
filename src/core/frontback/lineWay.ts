/**
 * The way a gondola would find by itself from one station to another, as paths lay themselves: the hand proposes it and
 * the player drags its towers where he wants them. Few towers, short cable, keeping off the keepers' works and going by
 * way of what is worth seeing where that costs little; it is a fair line, not the best there is.
 */
import { LINE } from '../data/gondola.ts'
import type { Refusal } from './actions.ts'
import { cableFault, leaves, lineFault, postFault, reaches, stationSpots, turnFault, waysTo, type StationSpot } from './lineAct.ts'
import { elsewhere, goesOut, postAt, ropeOf } from './line.ts'
import { plantedOn } from './pieces.ts'
import { thingsOf } from './rideSight.ts'
import { KIND, W, H, cellOf, isLane, type FbPark, type LinePost } from './park.ts'

/** What a tower, a square of cable, a square of works crossed weigh in the choosing, and what a new animal under a span takes off. */
const WEIGHS = { tower: 1.4, square: 0.14, works: 0.1, sight: 0.3, least: 0.2, /** A tower on his trees or beds: one more tower rather than that. */ planted: 1.6 }

/** `turns`: no turn on the way is too sharp for a cabin, and none at `from` for whoever comes there from the post given. */
export function towersBetween(park: FbPark, from: LinePost, to: LinePost, high: boolean, own = -1, already: readonly LinePost[] = [], turns: { readonly after: LinePost | undefined } | null = null): LinePost[] | null {
  const a = postAt(from), b = postAt(to)
  const direct = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
  const taken = [...already, from, to]
  const spots: { post: LinePost; x: number; y: number }[] = [{ post: from, ...a }]
  for (let c = 0; c < W * H; c++) {
    if (park.kind[c] !== KIND.free && !(own >= 0 && park.owner[c] === own)) continue
    const post: LinePost = { what: 'mast', cell: c, high }, p = postAt(post)
    const round = Math.sqrt((a.x - p.x) * (a.x - p.x) + (a.y - p.y) * (a.y - p.y)) + Math.sqrt((b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y))
    if (round > direct + 5 || postFault(park, post, own, taken)) continue
    spots.push({ post, ...p })
  }
  spots.push({ post: to, ...b })
  const his = plantedOn(park), takes = spots.map(({ post }) => (post.what === 'mast' && post !== from && post !== to && his.has(post.cell) ? WEIGHS.planted : 0))
  const animals = thingsOf(park).filter((t) => t.pen !== null).flatMap((t) => t.boxes)
  /** What the way from one spot to another weighs, or Infinity where no cable goes. */
  const weigh = (p: (typeof spots)[number], q: (typeof spots)[number]): number => {
    if (!reaches(p.post, q.post, park) || cableFault(park, p.post, q.post, own)) return Infinity
    const long = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)), n = Math.max(1, Math.ceil(long * 2))
    let works = 0
    const seen = new Set<number>()
    for (let i = 0; i <= n; i++) {
      const x = p.x + ((q.x - p.x) * i) / n, y = p.y + ((q.y - p.y) * i) / n, c = cellOf(Math.floor(x), Math.floor(y))
      if (c >= 0 && (isLane(park.kind[c]!) || (park.kind[c] === KIND.building && park.buildings.some((h) => h.id === park.owner[c] && h.kind !== 'visitorCenter')))) works += long / n
      animals.forEach(([x0, y0, x1, y1], k) => { if (x > x0 && x < x1 && y > y0 && y < y1) seen.add(k) })
    }
    return Math.max(WEIGHS.least, WEIGHS.tower + WEIGHS.square * long + WEIGHS.works * works - WEIGHS.sight * seen.size)
  }
  /** The least that can weigh. */
  const leastFor = (p: (typeof spots)[number], q: (typeof spots)[number]): number => Math.max(WEIGHS.least, WEIGHS.tower + WEIGHS.square * Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)) - WEIGHS.sight * animals.length)
  const cost = new Float64Array(spots.length).fill(Infinity), prev = new Int32Array(spots.length).fill(-1), done = new Uint8Array(spots.length)
  cost[0] = 0
  const last = spots.length - 1
  for (;;) {
    let at = -1
    for (let i = 0; i < spots.length; i++) if (!done[i] && cost[i]! < Infinity && (at < 0 || cost[i]! < cost[at]!)) at = i
    if (at < 0) return null
    if (at === last) break
    done[at] = 1
    const came = turns && (at === 0 ? turns.after : spots[prev[at]!]!.post), two = came ? [came, spots[at]!.post] : []
    for (let i = 1; i < spots.length; i++) {
      if (done[i]) continue
      // Not over whatever stands there where it would be no nearer with everything to see on its way: that is what takes the time.
      if (cost[at]! + leastFor(spots[at]!, spots[i]!) + takes[i]! >= cost[i]! - 1e-9 || turnFault(park, two, spots[i]!.post, own)) continue
      const w = weigh(spots[at]!, spots[i]!) + takes[i]!
      if (cost[at]! + w < cost[i]! - 1e-9) { cost[i] = cost[at]! + w; prev[i] = at }
    }
  }
  const out: LinePost[] = []
  for (let i = prev[last]!; i > 0; i = prev[i]!) out.push(spots[i]!.post)
  return out.reverse()
}
/** The same, low if it can and high where a house stands in the way, or the other way about; to a post on other ground as the island finds it (areas/farWay.ts). */
export const towersToward = (park: FbPark, from: LinePost, to: LinePost, high: boolean, own = -1, already: readonly LinePost[] = []): LinePost[] | null =>
  reaches(from, to, park) && !cableFault(park, from, to, own) ? [] : leaves(from, to) ? park.about?.beyond?.towers(from, to, high, own, already) ?? null : towersBetween(park, from, to, high, own, already) ?? towersBetween(park, from, to, !high, own, already)
export const SPAN = LINE.reach

/** A tower that a line can be gone on to, and the towers it takes from the post it goes on from, that one last; the first is that post itself, and takes none. */
export interface Reached { readonly post: LinePost; readonly by: readonly LinePost[] }
/**
 * Every square a line can be gone on to from its last post, tower by tower, each cable of it one the act lays: long enough, over whatever stands there, no turn too sharp. Not every way there is, but
 * each a true one: what is lit for the hand is asked of this (a stranger, 2026-12-29: ten gold squares one after the other refused as too far).
 */
export function reached(park: FbPark, from: LinePost, high: boolean, own: number, already: readonly LinePost[]): readonly Reached[] {
  const out: Reached[] = [{ post: from, by: [] }], far = (p: LinePost): number => Math.ceil(leaves(p, p) ? LINE.beyond : park.about?.herds.length ? LINE.overHerd : LINE.reach)
  const left = new Set(Array.from({ length: W * H }, (_, c) => c).filter((c) => (park.kind[c] === KIND.free || (own >= 0 && park.owner[c] === own)) && !postFault(park, { what: 'mast', cell: c, high }, own, already)))
  for (const at of out) {
    const { x, y } = postAt(at.post), r = far(at.post), before = [...already, ...at.by]
    for (let row = Math.max(0, Math.floor(y - r)); row <= Math.min(H - 1, y + r); row++) for (let col = Math.max(0, Math.floor(x - r)); col <= Math.min(W - 1, x + r); col++) {
      const cell = row * W + col
      if (!left.has(cell)) continue
      for (const up of high ? [true] : [false, true]) {
        const post: LinePost = { what: 'mast', cell, high: up }
        if (!reaches(at.post, post, park) || turnFault(park, before, post, own) || cableFault(park, at.post, post, own)) continue
        left.delete(cell)
        out.push({ post, by: [...at.by, post] })
        break
      }
    }
    if (left.size === 0) break
  }
  return out
}

/** A place where a station ends the line that is drawn, and the towers it takes to get there. */
export interface StationTaken extends StationSpot { readonly way: readonly LinePost[] }
/** The same of a whole line so far, kept for whoever asks again while its hand is over the ground. */
function drawnOn(park: FbPark, posts: readonly LinePost[], high: boolean, own: number): Drawn {
  let of = takenKept.get(park)
  if (!of) takenKept.set(park, (of = new Map()))
  const key = `${own}:${high}:${JSON.stringify(posts)}`
  let drawn = of.get(key)
  if (!drawn) of.set(key, (drawn = { all: reached(park, posts.at(-1)!, high, own, posts), ways: new Map() }))
  return drawn
}
/**
 * The towers on the way from the last post of a line in the hand to another, that one not among them, each turn of it one a cabin takes: the turn at the post it starts from was not asked, and past a pylon by a river
 * no line could be finished (a newcomer, 2027-01-01). Null where there is no such way.
 */
export function towersOn(park: FbPark, posts: readonly LinePost[], to: LinePost, high: boolean, own: number): readonly LinePost[] | null {
  const from = posts.at(-1)!, runs = (way: readonly LinePost[] | null): readonly LinePost[] | null => (way && [...way, to].every((p, i) => !turnFault(park, [...posts, ...way.slice(0, i)], p, own)) ? way : null)
  const between = (up: boolean): readonly LinePost[] | null => (leaves(from, to) ? null : towersBetween(park, from, to, up, own, posts, { after: posts.at(-2) }))
  return runs(towersToward(park, from, to, high, own, posts)) ?? between(high) ?? between(!high) ?? (to.what === 'mast' ? drawnOn(park, posts, high, own).all.find(({ post }) => post.what === 'mast' && post.cell === to.cell && post.high === to.high)?.by.slice(0, -1) ?? null : null)
}
interface Drawn { readonly all: readonly Reached[]; /** Of each place that was asked for: how it is taken, or null. */ readonly ways: Map<StationSpot, StationTaken | null> }
const takenKept = new WeakMap<FbPark, Map<string, Drawn>>()
/** How many ways to one place are looked at before it counts as none; and how many squares off the pointer a place may be to be asked for on a mere hover. */
const WAYS_TRIED = 6, ABOUT = 4
/**
 * Every place whose click ends a line drawn so far, as the act has it; with nothing drawn yet, every place a first station stands. `at`: only those about a pointer (all of a large zone take a tenth of a
 * second, once for each post).
 */
export function stationsTaken(park: FbPark, posts: readonly LinePost[], high: boolean, own: number, at?: { readonly x: number; readonly y: number }): readonly StationTaken[] {
  const last = posts.at(-1), all = stationSpots(park, own, posts), spots = at ? all.filter((s) => { const q = postAt(s.post); return Math.abs(q.x - at.x) <= ABOUT && Math.abs(q.y - at.y) <= ABOUT }) : all
  if (!last) return spots.map((s) => ({ ...s, way: [] }))
  const { all: towers, ways } = drawnOn(park, posts, high, own), asked = (s: StationSpot): StationTaken | null => {
    let tried = 0
    for (const { post, by } of towers) {
      if (!reaches(post, s.post, park) || turnFault(park, [...posts, ...by], s.post, own) || cableFault(park, post, s.post, own)) continue
      if (!endsFault(park, [...posts, ...by, s.post], own)) return { ...s, way: by }
      if (++tried === WAYS_TRIED) break
    }
    return null
  }
  return spots.flatMap((s) => { let is = ways.get(s); if (is === undefined) ways.set(s, (is = asked(s))); return is ?? [] })
}
/** Why a whole line would not be laid, or null. Of one that goes to another zone the island's own ground says the rest (areas/farLine.ts). */
export function endsFault(park: FbPark, posts: readonly LinePost[], own: number, ring = false): Refusal | null {
  if (!goesOut(posts)) return lineFault(park, posts, ring, own)
  if (ropeOf(park, { posts, ring }).long < LINE.least) return { code: 'half-line' }
  for (let i = 1; i < posts.length; i++) { const fault = turnFault(park, posts.slice(0, i), posts[i]!, own) ?? (elsewhere(posts[i]!) ? null : postFault(park, posts[i]!, own, posts.slice(0, i))); if (fault) return fault }
  return waysTo(park, posts, ring, own)
}

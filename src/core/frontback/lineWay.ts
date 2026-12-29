/**
 * The way a gondola would find by itself from one station to another, as paths lay themselves: the hand proposes it and
 * the player drags its towers where he wants them. Few towers, short cable, keeping off the keepers' works and going by
 * way of what is worth seeing where that costs little; it is a fair line, not the best there is.
 */
import { LINE } from '../data/gondola.ts'
import { cableFault, leaves, postFault, reaches } from './lineAct.ts'
import { postAt } from './line.ts'
import { plantedOn } from './pieces.ts'
import { thingsOf } from './rideSight.ts'
import { KIND, W, H, cellOf, isLane, type FbPark, type LinePost } from './park.ts'

/** What a tower, a square of cable, a square of works crossed weigh in the choosing, and what a new animal under a span takes off. */
const WEIGHS = { tower: 1.4, square: 0.14, works: 0.1, sight: 0.3, least: 0.2, /** A tower on his trees or beds: one more tower rather than that. */ planted: 1.6 }

export function towersBetween(park: FbPark, from: LinePost, to: LinePost, high: boolean, own = -1, already: readonly LinePost[] = []): LinePost[] | null {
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
  const cost = new Float64Array(spots.length).fill(Infinity), prev = new Int32Array(spots.length).fill(-1), done = new Uint8Array(spots.length)
  cost[0] = 0
  const last = spots.length - 1
  for (;;) {
    let at = -1
    for (let i = 0; i < spots.length; i++) if (!done[i] && cost[i]! < Infinity && (at < 0 || cost[i]! < cost[at]!)) at = i
    if (at < 0) return null
    if (at === last) break
    done[at] = 1
    for (let i = 1; i < spots.length; i++) {
      if (done[i]) continue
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

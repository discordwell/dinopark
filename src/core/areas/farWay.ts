/**
 * What the hand asks of the island while it draws a gondola out of one zone (frontback/park.ts `Beyond`): how far a cable may go there, what it would strike, which towers lead over, what a path there
 * costs and what the line would show. The rules are farGround.ts's and farLine.ts's. Pure.
 */
import type { HeartId } from '../data/areas.ts'
import { LINE } from '../data/gondola.ts'
import { asDrawn, elsewhere, postAt } from '../frontback/line.ts'
import { cableFault, doorPathM, postFault, reaches } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { H, KIND, W, type Beyond, type FbPark, type LinePost } from '../frontback/park.ts'
import { apart, type At } from '../frontback/rideSight.ts'
import { ISLAND, farPost, frameOf, isFar, parkOf, postBy, spansOut, strikes } from './farGround.ts'
import { layFar } from './farLine.ts'
import { readFar, readingBy } from './farRead.ts'
import { areaOf, type FarPost, type Isle } from './state.ts'

/** A zone's ground with the island beyond it: what a line that goes out of it is judged by. */
export const outward = (isle: Isle, home: HeartId, park: FbPark = parkOf(areaOf(isle, home)!)): FbPark => (park.about ? { ...park, about: { ...park.about, beyond: beyondOf(isle, home) } } : park)

export function beyondOf(isle: Isle, home: HeartId): Beyond {
  return {
    spans: (a, b) => spansOut(isle, a, b, home),
    strikes: (a, b, own) => strikes(isle, a, b, home, own),
    towers: (from, to, high, own, already) => towersOut(isle, home, from, to, high, own, already),
    wayM: (p) => { const at = farPost(p, home), area = at && areaOf(isle, at.zone); return at && area ? doorPathM(parkOf(area), at.post) : 0 },
    reads(posts, ring, of) {
      const there = posts.flatMap((p) => farPost(p, home) ?? []), out = layFar({ ...isle, cashM: 1e6 }, { do: 'far', what: 'lay', id: of && isFar(of.id) ? of.id : null, ...(of && !isFar(of.id) ? { from: { area: home, line: of.id } } : {}), posts: there, ring })
      const { cabin, cabins } = of ?? asDrawn(isle.areas[0]!.site, posts, ring), line = out.ok ? out.isle.far!.find((l) => l.id === out.id)! : { posts: there, ring, cabin, cabins }
      const r = readFar(out.ok ? out.isle : isle, line)
      return readingBy(of ? r : { ...r, id: -1 }, frameOf(home))
    },
  }
}

/** What a tower more and a square of cable weigh as a way over is chosen (lineWay.ts); how many ways are tried, the likeliest first; and how far beside the straight way a tower may stand. */
const WEIGHS = { tower: 1.4, square: 0.14 }, TRIES = 400, ASIDE = 5
interface Spot { readonly p: LinePost; readonly at: At; readonly more: number }
/**
 * The towers between a post in one zone and one in another: one on either side of what lies between them, as near the straight way and as few as can be, and from there as each zone's own ground finds its
 * way. Null where one span does not reach over: then he sets one in a zone between.
 */
function towersOut(isle: Isle, home: HeartId, from: LinePost, to: LinePost, high: boolean, own: number, already: readonly LinePost[]): LinePost[] | null {
  const a = farPost(from, home), b = farPost(to, home)
  if (!a || !b) return null
  const have = already.flatMap((p) => farPost(p, home) ?? []), inside = (zone: HeartId): LinePost[] => have.filter((p) => p.zone === zone).map((p) => p.post)
  const back = (zone: HeartId, posts: readonly LinePost[]): LinePost[] => posts.map((p) => postBy(isle, p, zone, frameOf(home)))
  if (a.zone === b.zone) { const way = towersToward(parkOf(areaOf(isle, a.zone)!), a.post, b.post, high, own, inside(a.zone)); return way && back(a.zone, way) }
  const at = (p: FarPost): At => postAt(postBy(isle, p.post, p.zone, ISLAND)), start = at(a), end = at(b), direct = apart(start, end)
  /** Where one could stand in a zone on the way, the post itself first; how much each weighs by what it takes to come to it. */
  const spots = (own_: FarPost, middle: At): Spot[] => {
    const park = parkOf(areaOf(isle, own_.zone)!), out: Spot[] = [{ p: own_.post, at: middle, more: 0 }], { x, y } = frameOf(own_.zone)
    for (let c = 0; c < W * H; c++) {
      if (park.kind[c] !== KIND.free && !(own >= 0 && park.owner[c] === own)) continue
      const p = { x: x + (c % W) + 0.5, y: y + Math.floor(c / W) + 0.5 }
      if (apart(start, p) + apart(p, end) > direct + ASIDE) continue
      out.push({ p: { what: 'mast', cell: c, high: true }, at: p, more: WEIGHS.tower * Math.max(1, Math.ceil(apart(middle, p) / LINE.reach)) + WEIGHS.square * apart(middle, p) })
    }
    return out
  }
  const ways: { readonly a: Spot; readonly b: Spot; readonly m: number }[] = [], there = spots(b, end)
  for (const s of spots(a, start)) for (const t of there) { const long = apart(s.at, t.at); if (long <= LINE.beyond) ways.push({ a: s, b: t, m: s.more + t.more + WEIGHS.square * long }) }
  ways.sort((p, q) => p.m - q.m)
  const [parkA, parkB] = [a, b].map((p) => outward(isle, p.zone)) as [FbPark, FbPark]
  for (const w of ways.slice(0, TRIES)) {
    const near = apart(w.a.at, w.b.at) <= LINE.reach
    // Over a long way both stand high; else as he has it in the hand, and high where a low one does not do.
    for (const up of near ? [high, !high] : [true]) {
      const stand = (s: Spot, is: FarPost): LinePost => (s.p === is.post ? s.p : { ...s.p, high: up } as LinePost), p = stand(w.a, a), q = stand(w.b, b), far = postBy(isle, q, b.zone, frameOf(a.zone))
      if ((p !== a.post && postFault(parkA, p, own, [...inside(a.zone), a.post])) || (q !== b.post && postFault(parkB, q, own, [...inside(b.zone), b.post]))) continue
      if (!reaches(p, far, parkA) || cableFault(parkA, p, far, own)) continue
      const one = p === a.post ? [] : towersToward(parkOf(areaOf(isle, a.zone)!), a.post, p, high, own, inside(a.zone)), two = one && (q === b.post ? [] : towersToward(parkOf(areaOf(isle, b.zone)!), q, b.post, high, own, inside(b.zone)))
      if (one && two) return [...back(a.zone, [...one, ...(p === a.post ? [] : [p])]), ...back(b.zone, [...(q === b.post ? [] : [q]), ...two])]
    }
  }
  return null
}
/** Whether a post in the hand stands on other ground than the hand is over. */
export const isOut = (p: LinePost): boolean => elsewhere(p) !== undefined

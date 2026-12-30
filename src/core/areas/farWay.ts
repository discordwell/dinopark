/**
 * What the hand asks of the island while it draws a gondola out of one zone (frontback/park.ts `Beyond`): how far a cable may go there, what it would strike, which towers lead over, what a path there
 * costs and what the line would show. The rules are farGround.ts's and farLine.ts's. Pure.
 */
import type { HeartId } from '../data/areas.ts'
import { LINE } from '../data/gondola.ts'
import { asDrawn, elsewhere, postAt } from '../frontback/line.ts'
import type { Action } from '../frontback/actions.ts'
import { cableFault, doorPathM, postFault, reaches, turnFault, type LineAction } from '../frontback/lineAct.ts'
import { towersToward } from '../frontback/lineWay.ts'
import { H, KIND, W, type Beyond, type FbPark, type LinePost } from '../frontback/park.ts'
import { apart, type At } from '../frontback/rideSight.ts'
import type { Hold } from '../view/lineView.ts'
import type { AreaAct } from './acts.ts'
import { ISLAND, farPost, frameOf, isFar, lineBy, parkOf, postBy, spansOut, strikes } from './farGround.ts'
import { farById, layFar, type FarAct } from './farLine.ts'
import { readFar, readingBy } from './farRead.ts'
import { areaOf, type FarPost, type Isle } from './state.ts'

/** A zone's ground with the island beyond it: what a line that goes out of it is judged by. */
export const outward = (isle: Isle, home: HeartId, park: FbPark = parkOf(areaOf(isle, home)!), now: () => Isle = () => isle): FbPark => (park.about ? { ...park, about: { ...park.about, beyond: beyondOf(now, home) } } : park)

/** `now`: the island as it is when it is asked. */
function beyondOf(now: () => Isle, home: HeartId): Beyond {
  return {
    spans: (a, b) => spansOut(now(), a, b, home),
    strikes: (a, b, own) => strikes(now(), a, b, home, own),
    towers: (from, to, high, own, already) => towersOut(now(), home, from, to, high, own, already),
    near: (from, at, own, already) => towerNear(now(), home, from, at, own, already),
    wayM: (p) => { const at = farPost(p, home), area = at && areaOf(now(), at.zone); return at && area ? doorPathM(parkOf(area), at.post) : 0 },
    reads(posts, ring, of) {
      const isle = now(), act = farLay(home, { type: 'line', do: 'lay', id: of?.id ?? null, posts, ring, ...(of?.home ? { home: of.home } : {}) })
      // A cable with one end is none: a station set and the pointer over the land next door had stopped the page for good (2026-12-30).
      if (act.posts.length < 2) return null
      const out = layFar({ ...isle, cashM: 1e6 }, act)
      // As it would stand; as it stands, where nothing is changed; and before it is whole, as far as it goes.
      const stands = !out.ok && out.refusal.code === 'same' ? farById(isle, act.id!) : undefined, { cabin, cabins } = of ?? asDrawn(isle.areas[0]!.site, posts, ring)
      const r = readFar(out.ok ? out.isle : isle, out.ok ? farById(out.isle, out.id)! : stands ?? { posts: act.posts, ring, cabin, cabins, ...(of?.fareM === undefined ? {} : { fareM: of.fareM }) })
      return readingBy(of ? r : { ...r, id: -1 }, frameOf(home))
    },
  }
}

/** How many squares are tried for that tower, the nearest to the pointer first. */
const NEAREST = 60
function towerNear(isle: Isle, home: HeartId, from: LinePost, to: At, own: number, already: readonly LinePost[]): LinePost | null {
  const start = postAt(postBy(isle, from, home, ISLAND)), here = frameOf(home), park = outward(isle, home), end = { x: to.x + here.x, y: to.y + here.y }, spots: { readonly zone: HeartId; readonly cell: number; readonly m: number }[] = []
  for (const area of isle.areas) {
    const { x, y } = frameOf(area.id), { kind } = parkOf(area)
    for (let cell = 0; cell < W * H; cell++) {
      const p = { x: x + (cell % W) + 0.5, y: y + Math.floor(cell / W) + 0.5 }
      if (kind[cell] === KIND.free && apart(start, p) <= LINE.beyond) spots.push({ zone: area.id, cell, m: apart(p, end) })
    }
  }
  const have = already.flatMap((p) => farPost(p, home) ?? [])
  for (const { zone, cell } of spots.sort((a, b) => a.m - b.m).slice(0, NEAREST)) {
    const post: LinePost = { what: 'mast', cell, high: true }, p = postBy(isle, post, zone, here)
    if (!postFault(parkOf(areaOf(isle, zone)!), post, own, have.filter((q) => q.zone === zone).map((q) => q.post)) && reaches(from, p, park) && !cableFault(park, from, p, own) && !turnFault(park, already, p, own)) return p
  }
  return null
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

// ------------------------------------------------------------------ what a hand over one zone does, as the island has it

type Lay = Extract<LineAction, { do: 'lay' }>
/** A line laid from the ground of one zone, by the zones its posts stand in. */
export const farLay = (home: HeartId, a: Lay): Extract<FarAct, { what: 'lay' }> => ({
  do: 'far', what: 'lay', id: a.id !== null && isFar(a.id) ? a.id : null, posts: a.posts.flatMap((p) => farPost(p, home) ?? []), ring: a.ring, ...(a.set ? { set: a.set } : {}),
  ...(a.home ? { from: { area: a.home.zone as HeartId, line: a.home.line } } : a.id !== null && a.id >= 0 && !isFar(a.id) ? { from: { area: home, line: a.id } } : {}),
})
/** Whether what was last done to a line from zone to zone is what the hand of this zone would take back. */
export const backHere = (isle: Isle, zone: HeartId): boolean => isle.farBack !== undefined && (isle.farBack.grounds.some((g) => g.zone === zone) || areaOf(isle, zone)?.site.farLines?.some((l) => l.id === isle.farBack!.id) === true)
/** An act on a ride by the hand of one zone: on that zone's site, or, of a line from zone to zone, the island's. */
export function rideAct(isle: Isle, area: HeartId, action: Action): AreaAct {
  const site: AreaAct = { do: 'site', area, action }
  if (action.type === 'sell') return isFar(action.id) ? { do: 'far', what: 'sell', id: action.id } : site
  if (action.type !== 'line') return site
  switch (action.do) {
    case 'lay': return (action.id !== null && isFar(action.id)) || action.posts.some((p) => elsewhere(p)) ? farLay(area, action) : site
    case 'set': return isFar(action.id) ? { do: 'far', what: 'set', id: action.id, set: action.set } : site
    case 'back': return backHere(isle, area) ? { do: 'far', what: 'back' } : site
  }
}
/** The ground a hand that lays rides over a zone reads: with the island beyond it, and the last thing done to a line from zone to zone as the last thing done to one here. */
export function rideGround(now: () => Isle, zone: HeartId, park: FbPark): FbPark {
  const isle = now(), out = outward(isle, zone, park, now), back = isle.farBack
  if (!back || !backHere(isle, zone)) return out
  const was = back.far.find((l) => l.id === back.id)
  return { ...out, lineBack: { id: back.id, was: was ? lineBy(isle, was, frameOf(zone)) : null, priceM: back.priceM } }
}
/** What is drawn over one zone, by the ground of the next: null for one with glass in it, which stays where it is. */
export function holdOver<H extends Hold>(isle: Isle, hold: H, from: HeartId, to: HeartId): H | null {
  if (hold.posts.some((p) => p.what === 'mouth') || hold.of?.posts.some((p) => p.what === 'mouth')) return null
  const over = (p: LinePost): LinePost => postBy(isle, p, from, frameOf(to)), { pressed, of, ...rest } = hold as Hold, at = frameOf(from), there = frameOf(to)
  const own = of?.home?.zone === to ? areaOf(isle, to)!.site.lines?.find((l) => l.id === of.home!.line) : undefined
  const goneOn = !of ? undefined : own ?? { ...of, posts: of.posts.map(over), ...(isFar(of.id) || of.home ? {} : { id: -1, home: { zone: from, line: of.id } }) }
  const posts = hold.posts.map(over), last = pressed && hold.posts.indexOf(pressed.post)
  const out: Hold = { ...rest, next: rest.next === 'glass' ? 'low' : rest.next, posts, ...(goneOn ? { of: goneOn } : {}), ...(pressed ? { pressed: { x: pressed.x + at.x - there.x, y: pressed.y + at.y - there.y, post: posts[last ?? -1] ?? over(pressed.post) } } : {}) }
  return out as H
}

/**
 * The coaster as its hand and its card read it (R324), pure: which piece a click would lay with the pointer where it is, what
 * the animals beside it will do and what that is worth, and the test ride's one sentence. The rules are frontback/coaster*.ts's;
 * the words are coasterWords.ts's; the screen is src/game/running/coasterHand.ts.
 */
import { cutBy, cutRows, cutUnder } from './cutSays.ts'
import { COASTER } from '../data/coaster.ts'
import { act, type Action, type Refusal } from '../frontback/actions.ts'
import type { Answer } from '../frontback/answers.ts'
import { endsOfStation, longOf, pointAt, runFor, sameEnd, stretchesOf, type TrackRun } from '../frontback/coaster.ts'
import { coasterPrice, fromZoo, groundOf as trackGround, needsAt, overOf, setDown, stationCells, stood, stepsOf, trackFault, type CoasterAction, type SetDown, type Stood } from '../frontback/coasterAct.ts'
import { readCoaster, stirs, type CoasterReading, type ThrillAt } from '../frontback/coasterRead.ts'
import { FIRST_UP, blockedBy, builds, comesHome, fitted, goalOf, goesOn, headOf, homeKey, knownHome, nextPieces, seekHome, wayTo, wholeOf, type Half, type Next } from '../frontback/coasterWay.ts'
import { reading } from '../frontback/hand.ts'
import { middleOf } from '../frontback/pieces.ts'
import { stationNear, stationSpots, type StationSpot } from '../frontback/lineAct.ts'
import { KIND, buildingById, cellOf, inParcel, isPath, penById, plotOnOffer, xOf, yOf, type CoasterStation, type Drawing, type FbCoaster, type FbPark, type TrackNode, type Turn } from '../frontback/park.ts'
import { postCells } from '../frontback/lineAct.ts'
import type { Mark } from '../frontback/rideSight.ts'
import { drawsOf, gateOf, reachShare, stepsTo } from '../running/sights.ts'
import { COASTER_BRAKE, COASTER_HAND, COASTER_SAYS, THRILL_SAYS, WILL_NOT } from './coasterWords.ts'
import { glassSays, markSays, sightName, takesRoom, thingAt, type HandRow, type LineDoes } from './lineView.ts'
import { NO_PURSE, noSays } from './noWords.ts'
import { FITS_ASIDE, NO_WHY, after, bare, handNo, partNo } from './refusals.ts'
import { coasterUpkeepM, rideById } from '../frontback/rides.ts'
import { LINE_HAND, MARK_SAYS, REACTS, WORKS_CALLED, guestsAMonth } from './lineWords.ts'
import { LONG_WALK, namesOf } from './runWords.ts'
import { glassTo, placeBy, placeFault, waysOut } from '../frontback/tunnelWay.ts'
import { glassIn, glassM, inGlassWay, placeAt, sound, trackTunnels, type Place } from '../frontback/tunnel.ts'
import { furnitureOf } from '../frontback/scenery.ts'
import { TUNNEL_HAND, capital } from './tunnelWords.ts'

/** What the player holds of a coaster he is laying. */
export interface CoasterHold {
  /** Null until its station is set. */
  readonly station: CoasterStation | null
  /** Which way the train of the next station leaves. */
  readonly flip: boolean
  readonly before: readonly TrackNode[]
  /** What the track is to come to, when that is not the station: the far half of a standing one, or of a drawing. */
  readonly after: readonly TrackNode[]
  /** The height he wishes the track at, in steps. */
  readonly wish: number
  /** The standing one a piece of which is out. */
  readonly of?: FbCoaster
  /** The drawing it was set down from, or is about to be; and the side its station is to face, once the player has turned it. */
  readonly paper?: Drawing
  readonly face?: Turn
  /** The next click takes it through where he points, in glass (R351). */
  readonly glass?: boolean
  /** What is laid too fast gets a brake as it is laid (D380). */
  readonly brakes?: boolean
}
export const NO_COASTER: CoasterHold = { station: null, flip: false, before: [], after: [], wish: FIRST_UP }

/** The park as the hand lays on it: with the new station on it and the path to its door. */
export function groundOf(park: FbPark, hold: Pick<CoasterHold, 'station' | 'of'>): Stood | null {
  if (hold.of) return { park, id: hold.of.id, path: [], pathM: 0 }
  if (!hold.station) return null
  const on = stood(park, hold.station)
  return 'code' in on ? null : on
}
export const halfOf = (hold: CoasterHold, on: Stood): Half => ({ station: hold.station!, before: hold.before, after: hold.after, of: on.id })

export interface CoasterAim {
  /** The station a click would set; null when there is one. */
  readonly station: CoasterStation | null
  readonly add: readonly TrackNode[]
  /** The track would be whole. */
  readonly closes: boolean
  readonly fault: Refusal | null
  /** The station stands beside the pointer, the nearest place where it fits: the hand says so. */
  readonly aside?: true
  /** A drawing where it would lie: as far as it fits from the station on, the rest of it, and what does not fit. */
  readonly laid?: SetDown
  /** *Bring it home* was pressed: the whole way there, wherever the pointer is. */
  readonly asked?: true
  /** The piece pointed at is a dead end, and `fault` is why: nothing could follow it. Laid higher or lower something could, if so. */
  readonly dead?: 'higher' | 'lower' | 'ends'
  /** With glass that does not get in from there: squares that the track can be led to first are ringed. */
  readonly leads?: true
  /** Nothing can follow the last piece laid, and `fault` is why: so many pieces back something can (`litForCoaster` lights it), 0 for none. */
  readonly stuck?: number
  /** Laid on what is left once the last `pieces` are given up, since nothing can follow them. */
  readonly back?: { readonly before: readonly TrackNode[]; readonly pieces: number }
  /** With a fault: the pointer is over something it could go right through instead (R351), and what that is. */
  readonly offers?: Place['kind']
  /** The pointer is over land that is not ours, where nothing is lit; and whether that is for sale. */
  readonly shut?: 'sale' | 'later'
}

/** Squares off the pointer the end of a piece may lie and still be the one pointed at; and how far off the hand looks for a way of several. */
const SNAP = 1.15, FAR = 14
/** The pieces that can be laid on now: those something can follow, and the dead ends (co-new-1 laid two and stood there for forty steps). */
interface NextUp { readonly live: readonly Next[]; readonly dead: readonly Next[] }
const nextKept = new WeakMap<readonly TrackNode[], { readonly key: string; readonly park: FbPark; readonly next: NextUp }>()
/** The same, remembered while the pointer moves over them. */
export function nextFor(hold: CoasterHold, on: Stood): NextUp {
  const key = `${hold.wish}:${hold.after.length}:${homeKey(hold.station!)}`, kept = nextKept.get(hold.before)
  if (kept && kept.key === key && kept.park === on.park) return kept.next
  const half = halfOf(hold, on), all = nextPieces(on.park, half, hold.wish), live = all.filter((n) => n.closes || goesOn(on.park, { ...half, before: [...half.before, n.to] }))
  const next = { live, dead: all.filter((n) => !live.includes(n)) }
  nextKept.set(hold.before, { key, park: on.park, next })
  return next
}
/** The most pieces given up for a way on. */
const BACK = 12
interface WayBack { readonly before: readonly TrackNode[]; readonly pieces: number; readonly next: readonly Next[] }
const backKept = new WeakMap<readonly TrackNode[], { readonly key: string; readonly park: FbPark; readonly back: WayBack | null }>()
/** Where nothing can follow the last piece: as few pieces back as something else can than what lay there. */
function wayBack(hold: CoasterHold, on: Stood): WayBack | null {
  const key = `${hold.wish}:${hold.after.length}:${homeKey(hold.station!)}`, kept = backKept.get(hold.before)
  if (kept && kept.key === key && kept.park === on.park) return kept.back
  let back: WayBack | null = null
  for (let pieces = 1; !back && pieces <= Math.min(BACK, hold.before.length); pieces++) {
    if (sound(hold.before, hold.before.length - pieces).length !== hold.before.length - pieces) continue
    const before = hold.before.slice(0, -pieces), was = hold.before.at(-pieces)!, next = nextFor({ ...hold, before }, on).live.filter((n) => n.to.cell !== was.cell || n.to.way !== was.way)
    if (next.length) back = { before, pieces, next }
  }
  backKept.set(hold.before, { key, park: on.park, back })
  return back
}
/** A dead end laid at another height that something could follow. */
function otherHeight(on: Stood, half: Half, { shape, to }: Next): 'higher' | 'lower' | 'ends' {
  const { rise, fall } = stepsOf(longOf(headOf(half).way, shape)), from = headOf(half).up, ups = Array.from({ length: rise + fall + 1 }, (_, i) => from - fall + i).filter((u) => u !== to.up).sort((a, b) => Math.abs(a - to.up) - Math.abs(b - to.up))
  const up = ups.find((u) => { const f = fitted(on.park, half, shape, u, true); return f && !f.fault && goesOn(on.park, { ...half, before: [...half.before, f.to] }) })
  return up === undefined ? 'ends' : up > to.up ? 'higher' : 'lower'
}

/** What a click at `at` (squares on the plan) would lay; and whether it could go right through whoever lives there. */
export function aimCoaster(park: FbPark, hold: CoasterHold, at: { readonly x: number; readonly y: number }): CoasterAim | null {
  const on = hold.station && hold.glass ? groundOf(park, hold) : null
  if (on) {
    const add = glassTo(on.park, halfOf(hold, on), at)
    return 'code' in add ? { station: null, add: [], closes: false, fault: add } : { station: null, add, closes: false, fault: null }
  }
  // What lies of it already may not be able to stay: a cable was hung over its glass since, or it was drawn before anybody asked (day-4, D120). Every way on from there led nowhere, and nothing had said why.
  const lies = hold.station && hold.before.length ? groundOf(park, hold) : null, wrong = lies && glassFault(lies.park, hold.station!, hold.before, lies.id)
  if (wrong) return { station: null, add: [], closes: false, fault: wrong }
  // The strip beside his own looked like his, and had not one ring on it: "no word why" (day-7, D333).
  const under = cellOf(Math.floor(at.x), Math.floor(at.y))
  if (under >= 0 && !inParcel(park, under)) {
    const near = aimOver(park, hold, at), sale = plotOnOffer(park), on = sale !== null && xOf(under) >= sale.x && xOf(under) < sale.x + sale.columns
    return near && { ...near, shut: on ? 'sale' : 'later' }
  }
  const aim = aimOver(park, hold, at), place = aim?.fault && hold.station ? placeAt(park, cellOf(Math.floor(at.x), Math.floor(at.y))) : undefined
  return aim && place && (place.lives || place.kind === 'water') && !aim.closes && !placeFault(park, place, 0, hold.of?.id ?? -1) && !hold.before.some((n) => n.glass && place.cells.has(n.cell)) ? { ...aim, offers: place.kind } : aim
}
/** What is wrong with the glass of what is laid so far, or null. */
function glassFault(park: FbPark, station: CoasterStation, before: readonly TrackNode[], own: number): Refusal | null {
  if (!before.some((n) => n.glass)) return null
  const run = runFor({ station, track: before }), all = run && trackTunnels(park, before, run.points, own)
  return all && 'code' in all && all.code === 'glass' && all.why === 'cable' ? all : null
}
function aimOver(park: FbPark, hold: CoasterHold, at: { readonly x: number; readonly y: number }): CoasterAim | null {
  const under = cellOf(Math.floor(at.x), Math.floor(at.y))
  if (under < 0) return null
  if (!hold.station) {
    // The nearest; and where no track comes home from that, the nearest of those from which one is known to.
    const face = hold.face ?? null, near = stationNear(park, at, -1, [], face), goes = near?.spot && !comesHome(park, stationAt(near.spot, hold)) ? stationNear(park, at, -1, [], face, stationSpots(park).filter((x) => knownHome(park, stationAt(x, hold)) === true)) : null, s = goes?.spot ? goes : near
    if (!s || s.post.what !== 'station') return { station: null, add: [], closes: false, fault: { code: 'occupied', cell: under } }
    const { corner, turn, door } = s.post, station: CoasterStation = { corner, turn, door, flip: hold.paper?.flip ?? hold.flip }, on = s.fault ? s.fault : stood(park, station), fault = s.fault ?? ('code' in on ? on : comesHome(park, station) ? null : { code: 'half-track' as const })
    if (!hold.paper || fault) return { station, add: [], closes: false, fault, ...(s.aside ? { aside: true as const } : {}) }
    const laid = setDown(park, hold.paper, station)
    return { station, add: laid.before, closes: laid.after.length === 0, fault: null, laid }
  }
  const on = groundOf(park, hold)
  if (!on) return null
  const half = halfOf(hold, on), goal = goalOf(half), { live, dead } = nextFor(hold, on), away = (n: TrackNode): number => { const dx = xOf(n.cell) + 0.5 - at.x, dy = yOf(n.cell) + 0.5 - at.y; return Math.sqrt(dx * dx + dy * dy) }
  // On what it is to come to: home, by as many pieces as that takes.
  const atGoal = hold.after.length ? away(goal) < 0.75 : stationCells(hold.station).includes(under)
  if (atGoal && (hold.before.length > 1 || hold.after.length)) {
    const one = live.find((n) => n.closes), home: Pick<CoasterAim, 'add' | 'back'> | null = one ? { add: [one.to] } : homeNow(park, hold, on)
    return { station: null, add: [], closes: home !== null, fault: home ? null : { code: 'half-track' }, ...home }
  }
  const nearest = (of: readonly Next[]): { readonly n: Next | null; readonly d: number } => of.reduce<{ n: Next | null; d: number }>((a, n) => { const d = away(n.to); return d < a.d - 1e-9 ? { n, d } : a }, { n: null, d: Infinity })
  const best = nearest(live), end = nearest(dead)
  const deadEnd = (add: readonly TrackNode[], last?: Next): CoasterAim => ({ station: null, add, closes: false, fault: blockedBy(on.park, { ...half, before: [...half.before, ...add] }), dead: last ? otherHeight(on, half, last) : 'ends' })
  if (end.n && end.d <= SNAP && end.d < best.d) return deadEnd([end.n.to], end.n)
  if (best.n && best.d <= SNAP) return { station: null, add: [best.n.to], closes: best.n.closes, fault: null }
  if (!live.length) {
    // Nothing leads on: what does, a few pieces back, is lit, and a click there takes those pieces up for it.
    const back = wayBack(hold, on), to = back && nearest(back.next)
    if (back && to?.n && to.d <= SNAP) return { station: null, add: [to.n.to], closes: to.n.closes, fault: null, back: { before: back.before, pieces: back.pieces } }
    return { station: null, add: [], closes: false, fault: blockedBy(on.park, half), stuck: back?.pieces ?? 0 }
  }
  // Farther than one piece goes: the pieces to there, as a path lays itself.
  const head = headOf(half)
  if (away(head) > 1.6 && away(head) <= FAR) {
    const way = wayTo(on.park, half, under, hold.wish)
    if (way?.length) {
      const closes = sameEnd(way.at(-1)!, goal) && builds(on.park, half, way)
      // Pointed at the square beside the station it comes home as well, and not at the height that is in the hand: that had made a loop with a chain lift of its own.
      if (closes) return { station: null, add: way, closes, fault: null, ...homeNow(park, hold, on) }
      return goesOn(on.park, { ...half, before: [...half.before, ...way] }) ? { station: null, add: way, closes, fault: null } : deadEnd(way)
    }
  }
  return { station: null, add: [best.n!.to], closes: best.n!.closes, fault: null }
}

/** The ends the next piece can have, each with the way the track points there. */
export function headsFor(park: FbPark, hold: CoasterHold): readonly TrackNode[] {
  const on = hold.station && !hold.glass ? groundOf(park, hold) : null
  if (!on) return []
  const { live } = nextFor(hold, on)
  return (live.length ? live : wayBack(hold, on)?.next ?? []).map((n) => n.to)
}
/** A place for the station as the hand would set it. */
const stationAt = ({ post: { corner, turn, door } }: StationSpot, hold: CoasterHold): CoasterStation => ({ corner, turn, door, flip: hold.paper?.flip ?? hold.flip })
interface Starts { /** The places in the order they are asked, spread over the ground, and the next of them. */ readonly order: readonly StationSpot[]; next: number; readonly lit: Set<number> }
const startsKept = new WeakMap<FbPark, Map<string, Starts>>()
function startsOf(park: FbPark, hold: CoasterHold): Starts {
  let of = startsKept.get(park)
  if (!of) startsKept.set(park, (of = new Map()))
  const key = `${hold.paper?.flip ?? hold.flip},${hold.face ?? ''}`
  let out = of.get(key)
  if (!out) { const all = stationSpots(park).filter((s) => !hold.face || s.post.turn === hold.face); of.set(key, (out = { order: Array.from({ length: SPREAD }, (_, k) => all.filter((_s, i) => i % SPREAD === k)).flat(), next: 0, lit: new Set() })) }
  return out
}
const SPREAD = 7
/**
 * Asks the next place for a station whether a track comes home from it, some five thousandths of a second; false once none is left whose squares are not lit yet. Till 2026-12-31 every place it stands on was lit, and two in five of
 * them were refused at the click: "no way home" (7,428 of 19,482 squares on 24 islands).
 */
export function asksHome(park: FbPark, hold: CoasterHold): boolean {
  const of = startsOf(park, hold)
  while (of.next < of.order.length) {
    const s = of.order[of.next++]!, cells = postCells(s.post)
    if (cells.every((c) => of.lit.has(c))) continue
    if (comesHome(park, stationAt(s, hold))) for (const c of cells) of.lit.add(c)
    return true
  }
  return false
}
/** The squares to light: where a station fits and a track comes home from (as far as it is known, `asksHome`), or where the next piece can end; and with glass in hand where a way through the home at the pointer comes out. */
export function litForCoaster(park: FbPark, hold: CoasterHold, at?: { readonly x: number; readonly y: number } | null): readonly number[] {
  if (!hold.station) return [...startsOf(park, hold).lit]
  const on = groundOf(park, hold)
  if (!on) return []
  if (hold.glass) return at ? waysOut(on.park, halfOf(hold, on), at) : []
  return headsFor(park, hold).map((to) => to.cell)
}

/** Why a piece cannot lie there: the ride it would touch by its name, for a gondola's cabins are in the way of a track as well as another track. */
function whyNot(park: FbPark, station: CoasterStation, fault: Refusal, own: number): string {
  if (fault.code === 'glass') return glassSays(park, fault)
  if (fault.code === 'low') {
    if (stationCells(station).includes(fault.cell)) return NO_WHY.near('the station')
    const by = fault.by === undefined ? undefined : rideById(park, fault.by), need = needsAt(park, fault.cell, own)
    if (by) return NO_WHY.near(by.name)
    if ('m' in need && need.m < fault.needM - 0.01) return NO_WHY.near('its own track')
  }
  // That it is too low is said by what comes after it, with the key that lifts it.
  return (fault.code === 'low' ? null : handNo(fault.code)) ?? NO_WHY.taken
}

/** A stretch of a drawing that does not fit where it is held, all of it for one thing: its pieces, the piece the word goes to, and why. */
export interface Misfit { readonly pieces: readonly number[]; readonly at: { readonly x: number; readonly y: number; readonly h: number }; readonly says: string }
/** Pieces that do fit between two stretches with the same thing in their way, that are said once all the same. */
const SAME_WAY = 2
/** Why a drawing does not fit where it is held, stretch by stretch from the station on (D294: "Planet Coaster's blueprints tell you WHAT collides, this only counts pieces"). */
export function misfitsOf(park: FbPark, station: CoasterStation, laid: SetDown): readonly Misfit[] {
  let out = misfitsKept.get(laid)
  if (!out) misfitsKept.set(laid, (out = foundMisfits(park, station, laid)))
  return out
}
/** For as long as it is held in one place. */
const misfitsKept = new WeakMap<SetDown, readonly Misfit[]>()
function foundMisfits(park: FbPark, station: CoasterStation, laid: SetDown): readonly Misfit[] {
  const on = stood(park, station)
  if ('code' in on || !laid.wrong.length) return []
  const { out } = endsOfStation(station), points = new Map(stretchesOf({ station, track: laid.track }).flatMap((s) => s.pieces.map((p) => [p.i, s.points[(p.a + p.b) >> 1]!] as const)))
  const groups: { pieces: number[]; says: string }[] = []
  for (const i of laid.wrong) {
    const says = bare(whyNot(on.park, station, laid.why.get(i)!, on.id)), last = groups.at(-1)
    if (last?.says === says && i - last.pieces.at(-1)! <= SAME_WAY + 1) last.pieces.push(i); else groups.push({ pieces: [i], says })
  }
  return groups.map((g) => {
    // On the middle one of them; of those beyond the edge, where the track leaves the land.
    const seen = g.pieces.filter((i) => points.has(i)), i = seen[seen.length >> 1], edge = laid.track.slice(0, g.pieces[0]!).findLast((t) => t.cell >= 0) ?? out, p = i === undefined ? undefined : points.get(i)
    return { ...g, at: p ? { x: p.x, y: p.y, h: p.h } : { x: xOf(edge.cell) + 0.5, y: yOf(edge.cell) + 0.5, h: edge.up * COASTER.stepM } }
  })
}

// ------------------------------------------------------------------ what it is worth

/** The one being laid as it reads so far; null until a piece of it lies. `track`: what is laid and what is in hand. */
export function readLaid(hold: CoasterHold, on: Stood, track: readonly TrackNode[]): CoasterReading | null {
  return hold.station && track.length ? readCoaster(on.park, { station: hold.station, track, ...(hold.of ? { trains: hold.of.trains, ...(hold.of.glass ? { glass: hold.of.glass } : {}), ...(hold.of.zoo ? { zoo: true } : {}) } : fromZoo(on.park, hold.paper) ? { zoo: true } : {}) }) : null
}
/** What it costs so far, or whole, with the path to its door. */
export function laidPriceM(park: FbPark, hold: CoasterHold, on: Stood, track: readonly TrackNode[]): number {
  if (!hold.station) return 0
  const run = runFor({ station: hold.station, track })
  return run ? coasterPrice(park, hold.station, track, run, hold.of ?? null, hold.paper).priceM + on.pathM : 0
}
/** The way home the hand draws: of all there are the one that costs least. */
export function* seekCheapest(park: FbPark, hold: CoasterHold, on: Stood): Generator<void, readonly TrackNode[] | null> {
  const half = halfOf(hold, on)
  return yield* seekHome(on.park, half, undefined, undefined, true, (way) => laidPriceM(park, hold, on, wholeOf(half, way) ?? way))
}
interface Homes { readonly lines: FbPark['lines']; readonly coasters: FbPark['coasters']; readonly pens: FbPark['pens']; readonly of: Map<string, readonly TrackNode[] | null> }
/** By the ground it is on, for that stays while the money runs. */
const cheapest = new WeakMap<Uint8Array, Homes>()
export function cheapestHome(park: FbPark, hold: CoasterHold, on: Stood): readonly TrackNode[] | null {
  let now = cheapest.get(park.kind)
  if (!now || now.lines !== park.lines || now.coasters !== park.coasters || now.pens !== park.pens) cheapest.set(park.kind, (now = { lines: park.lines, coasters: park.coasters, pens: park.pens, of: new Map() }))
  const key = JSON.stringify([hold.station, hold.before, hold.after, hold.of?.id])
  let way = now.of.get(key)
  if (way === undefined) for (const steps = seekCheapest(park, hold, on); way === undefined; ) { const s = steps.next(); if (s.done) now.of.set(key, (way = s.value)) }
  return way
}
/** So much less, $M, does a way home have to cost that takes up the last piece or two for it. */
const WORTH_BACK = 1
/** With the pointer on the station: home from where the track ends; or, where that is a loop more and one from a piece or two before is not, from there, as at a dead end. It says so (COASTER_HAND.instead). */
export function homeNow(park: FbPark, hold: CoasterHold, on: Stood): (Pick<CoasterAim, 'add' | 'back'> & { /** What the whole of it costs, $M. */ readonly m: number }) | null {
  const from = (h: CoasterHold): { readonly way: readonly TrackNode[]; readonly m: number } | null => { const way = cheapestHome(park, h, on); return way && { way, m: laidPriceM(park, h, on, wholeOf(halfOf(h, on), way) ?? way) } }
  let best = from(hold), back: CoasterAim['back']
  // One that stands already is his as it is.
  if (!hold.of && !hold.after.length) for (let pieces = 1; pieces <= Math.min(2, hold.before.length - 2); pieces++) {
    if (sound(hold.before, hold.before.length - pieces).length !== hold.before.length - pieces) continue
    const before = hold.before.slice(0, -pieces), less = from({ ...hold, before })
    if (less && (!best || less.m < best.m - WORTH_BACK)) { best = less; back = { before, pieces } }
  }
  return best && { add: best.way, m: best.m, ...(back ? { back } : {}) }
}
/** What the whole of it does to the park once it is open. */
export function coasterDoes(park: FbPark, lay: Extract<Action, { type: 'coaster'; do: 'lay' }>): LineDoes {
  const out = act({ ...park, cashM: 1e6 }, lay)
  if (!out.ok) return { guests: 0, loses: [], no: noSays(park, lay, out.refusal, NO_PURSE) }
  const was = new Map(reading(park).pens.map((r) => [r.pen.id, r.stars]))
  return { guests: Math.round(drawsOf(out.park) - drawsOf(park)), loses: reading(out.park).pens.filter((r) => r.stars < (was.get(r.pen.id) ?? 0)).map((r) => r.pen.name), cuts: cutBy(park, out.park, out.laid), ...takesRoom(park, out.park) }
}

const kmh = (v: number): number => Math.round((v * 3.6) / 5) * 5
/** What stands under a piece that keeps it up. */
function overWhat(park: FbPark, run: TrackRun, from: number, own: number): string {
  let top = 0, what = ''
  for (const o of overOf(run.points.slice(from))) {
    const need = needsAt(park, o.cell, own)
    if ('code' in need || need.m <= top) continue
    top = need.m
    const k = park.kind[o.cell]!, pen = penById(park, park.owner[o.cell]!), house = buildingById(park, park.owner[o.cell]!)
    what = pen ? pen.name : house ? WORKS_CALLED[house.kind] : isPath(k) ? 'the path' : k === KIND.lane ? WORKS_CALLED.lane : 'the rocks'
  }
  return what
}

const row = (icon: HandRow['icon'], text: string, bad = false): HandRow => ({ icon, text, bad })
/** Of a tunnel in hand: through whom, how much glass and what that costs; and what of his own has to go for it. */
function glassOf(on: Stood, hold: CoasterHold, aim: CoasterAim, run: TrackRun): HandRow[] {
  const n = hold.before.length, track = [...hold.before, ...aim.add], own = glassIn(track).find(([a]) => a >= n)
  if (!own) return []
  const all = trackTunnels(on.park, track, run.points, on.id), t = 'code' in all ? undefined : all.at(-1), [a, b] = own
  if (!t) return []
  const long = run.pieces.slice(a, b + 1).reduce((s, q) => s + q.long, 0), things = t.place.kind === 'pen' ? furnitureOf(on.park, t.place.id).filter((p) => { const m = middleOf(p); return inGlassWay(on.park, m.x, m.z, 3, [t]) }) : []
  return [row(null, TUNNEL_HAND.through(t.place.name ? capital(t.place.name) : '', t.long, glassM(long))), ...(t.place.kind === 'pen' && !t.place.lives ? [row(null, TUNNEL_HAND.empty)] : []), ...(things.length ? [row(null, TUNNEL_HAND.takes(things.map((p) => p.kind)), true)] : [])]
}
/** The lines under the hand: how high and how fast there, who will answer and what for, what it costs; or why it cannot be. */
/** `wholeM`: what the track will cost brought home from there, where that is known. */
export function coasterSays(park: FbPark, hold: CoasterHold, aim: CoasterAim, on: Stood | null, now: CoasterReading | null, before: CoasterReading | null, does: LineDoes, cashM: number, wholeM: number | null = null): HandRow[] {
  if (aim.shut) { const { shut, ...near } = aim; return [row(null, COASTER_HAND.notOurs[shut], true), ...coasterSays(park, hold, near, on, now, before, does, cashM, wholeM)] }
  const through = aim.offers ? [row(null, TUNNEL_HAND.offer(aim.offers))] : []
  if (aim.fault) {
    const { code } = aim.fault
    if (aim.fault.code === 'glass') return [row(null, glassSays(on?.park ?? park, aim.fault), true), ...(aim.leads ? [row(null, COASTER_HAND.deadBut.ends)] : [])]
    const why = on && (aim.dead || aim.stuck !== undefined) ? after(whyNot(on.park, hold.station!, aim.fault, on.id)) : ''
    if (aim.dead) return [row(null, COASTER_HAND.dead(why), true), row(null, COASTER_HAND.deadBut[aim.dead]), ...through]
    if (aim.stuck !== undefined) return [row(null, COASTER_HAND.stuck(why), true), row(null, COASTER_HAND.wayBack(aim.stuck)), ...through]
    if (!hold.station && code === 'half-track') return [row(null, COASTER_HAND.shutIn, true)]
    // The one thing that is too low for a station: a gondola's cabins over the way to its door.
    return [row(null, !hold.station && code === 'low' ? NO_WHY.under('A gondola') : partNo(on?.park ?? park, aim.fault) ?? handNo(code, true) ?? noSays(on?.park ?? park, null, aim.fault, NO_PURSE), true)]
  }
  if (!hold.station || !on) {
    const st = aim.station && stood(park, aim.station), wayM = st && !('code' in st) ? st.pathM : 0
    if (hold.paper && aim.station && aim.laid && st && !('code' in st)) {
      const { before, after, wrong } = aim.laid, run = runFor({ station: aim.station, track: before })
      const priceM = run ? coasterPrice(park, aim.station, before, run, null, hold.paper).priceM + st.pathM : 0
      if (!after.length) return [does.no ? row(null, does.no, true) : row('money', priceM <= cashM + 1e-9 ? COASTER_HAND.inAll(priceM, does.guests) : COASTER_HAND.short(priceM, cashM)), ...(does.says ?? [])]
      return [row(null, COASTER_HAND.misfit(Math.max(1, wrong.length)), true), row('money', COASTER_HAND.least(priceM, cashM), priceM > cashM)]
    }
    // In the zoo people walk there from the gate and home again.
    const from = st && !('code' in st) && st.park.buildings.some((b) => b.kind === 'visitorCenter') ? reachShare(stepsTo(st.park, gateOf(st.park))[aim.station!.door]!) : 1
    return [row(null, COASTER_HAND.first), ...(aim.aside ? [row(null, FITS_ASIDE)] : []), ...(from < 0.9 ? [row(null, LONG_WALK(1 - from), true)] : []), row('money', COASTER_HAND.least(COASTER.leastM + wayM, cashM), COASTER.leastM + wayM > cashM), ...(wayM >= 0.25 ? [row(null, LINE_HAND.path(wayM))] : []), ...cutRows(st && !('code' in st) ? cutUnder(park, st.park, [], { path: st.path, lane: [] }) : null)]
  }
  const out: HandRow[] = [], run = now?.run, end = run?.points.at(aim.closes ? -5 : -1), n = hold.before.length
  if (!run || !end || !now) return out
  const glass = aim.closes ? [] : glassOf(on, hold, aim, run)
  if (glass.length) out.push(...glass)
  else if (aim.closes) { if (!aim.asked && laidPriceM(park, hold, on, wholeOf(halfOf(hold, on), aim.add) ?? aim.add) <= cashM + 1e-9) out.push(row(null, hold.of ? COASTER_HAND.builds : COASTER_HAND.click)) }
  else out.push(row(null, `${COASTER_HAND.high(Math.round(end.h), kmh(end.v))}${aim.add.length > 1 ? `. ${COASTER_HAND.far(aim.add.length)}` : ''}`))
  if (aim.back) out.push(row(null, COASTER_HAND.instead(aim.back.pieces)))
  // Who answers, the most of it first.
  const was = new Map((before?.answers ?? []).map((a) => [a.pen, a]))
  const news = now.answers.map((a) => ({ a, by: a.worth - (was.get(a.pen)?.worth ?? 0) })).filter((x) => x.by >= 0.05).sort((x, y) => y.by - x.by)
  for (const { a, by } of news.slice(0, 2)) out.push(row('paw', REACTS(a.name, by)))
  const fresh = news.filter(({ a }) => !was.has(a.pen) && stirs(a) >= 0.3)
  if (fresh.length) out.push(row(null, COASTER_HAND.stirs(namesOf(fresh.slice(0, 2).map(({ a }) => a.name))), true))
  if (!news.length) {
    const shy = now.quiet.find((q) => !(before?.quiet ?? []).some((b) => b.pen === q.pen) && !now.answers.some((a) => a.pen === q.pen))
    if (shy) out.push(row(null, WILL_NOT[shy.why](shy.name), true))
  }
  const rough = now.thrills.find((t) => t.why === 'rough' && (t.piece ?? 0) >= n && (t.piece ?? 0) < n + aim.add.length)
  if (rough) out.push(hold.brakes ? row(null, COASTER_BRAKE.goes) : row(null, COASTER_HAND.rough(rough.worth, rough.m ?? 0), true))
  const chainM = run.pieces.slice(n, n + aim.add.length).reduce((m, q) => m + (q.chain ? q.long * COASTER.priceM.chain : 0), 0)
  if (chainM > 0.05) out.push(row(null, COASTER_HAND.chain(chainM)))
  const first = run.pieces[n]
  if (first && aim.add.length === 1 && !aim.closes && first.to.up > Math.max(hold.wish, first.from.up - stepsOf(first.long).fall)) {
    const what = overWhat(on.park, run, first.a, on.id)
    if (what) out.push(row(null, COASTER_HAND.lifted(what)))
  }
  const track = wholeOf(halfOf(hold, on), aim.add) ?? [...hold.before, ...aim.add], priceM = laidPriceM(park, hold, on, track)
  if (hold.of) { if (aim.closes) out.push(row('money', priceM <= cashM + 1e-9 ? `${COASTER_HAND.change(priceM)}${does.guests ? `, ${guestsAMonth(does.guests)}` : ''}` : COASTER_HAND.tooDear(priceM, cashM), priceM > cashM + 1e-9 || does.guests < 0)) } else if (aim.closes) out.push(does.no ? row(null, does.no, true) : row('money', priceM <= cashM + 1e-9 ? COASTER_HAND.inAll(priceM, does.guests) : COASTER_HAND.short(priceM, cashM)))
  else if (hold.of && wholeM === null) out.push(row('money', COASTER_HAND.change(priceM)))
  else out.push(wholeM === null ? row('money', COASTER_HAND.least(Math.max(COASTER.leastM, priceM), cashM), Math.max(COASTER.leastM, priceM) > cashM) : row('money', COASTER_HAND.finished(wholeM, cashM), wholeM > cashM + 1e-9))
  if (aim.closes && !hold.of) out.push(...(does.says ?? []), row(null, LINE_HAND.runs(coasterUpkeepM(1))))
  if (aim.closes && does.takes) out.push(row(null, does.takes, true))
  if (does.loses.length) out.push(row('eye', LINE_HAND.loses(namesOf(does.loses)), true))
  out.push(...cutRows(aim.closes ? does.cuts : cutUnder(park, on.park, trackGround(on.park, run, on.id, hold.station).cells, { path: on.path, lane: [] })))
  return out
}

// ------------------------------------------------------------------ the ride: its strip, its sentence

/** A mark of the strip: something it shows, spoils or gives, where it is on the ride. */
export interface RideNote {
  readonly at: number
  readonly from: number
  readonly to: number
  readonly kind: 'sight' | 'works' | 'dull' | 'answer' | 'thrill' | 'rough'
  readonly worth: number
  /** Of the Thrill, not of the View. */
  readonly thrill: boolean
  readonly says: string
  /** What pops up as the train passes: a name, or a word. */
  readonly pops: string
  readonly answer?: Answer
  readonly mark?: Mark
  readonly piece?: number
}
const over = (park: FbPark, run: TrackRun, s: number): string => {
  const p = pointAt(run, s), c = cellOf(Math.floor(p.x), Math.floor(p.y))
  if (c < 0) return ''
  return penById(park, park.owner[c]!)?.name ?? (park.terrain[c] === 'water' ? 'the water' : isPath(park.kind[c]!) ? 'the path' : '')
}
function thrillNote(park: FbPark, r: CoasterReading, t: ThrillAt): RideNote {
  const base = { at: t.at, from: t.at, to: t.at, worth: t.worth, thrill: true }
  switch (t.why) {
    case 'answer': {
      const a = t.answer!, { name } = a
      return { ...base, from: a.from, to: a.to, kind: 'answer', says: MARK_SAYS.sight(name, a.worth), pops: name, answer: a }
    }
    case 'fall': { const what = over(park, r.run, t.at); return { ...base, kind: 'thrill', says: THRILL_SAYS.fall(t.m ?? 0, t.worth), pops: what ? `${t.m} m drop over ${what}` : `${t.m} m down` } }
    case 'speed': return { ...base, kind: 'thrill', says: THRILL_SAYS.speed(t.m ?? 0, t.worth), pops: `${t.m} km/h` }
    case 'lift': return { ...base, kind: 'thrill', says: THRILL_SAYS.lift(t.worth), pops: 'Lifted off the seats' }
    case 'press': return { ...base, kind: 'thrill', says: THRILL_SAYS.press(t.worth), pops: 'Fast curve' }
    case 'rough': return { ...base, kind: 'rough', says: THRILL_SAYS.rough(t.worth, t.m ?? 0), pops: COASTER_BRAKE.over(t.m ?? 0), ...(t.piece === undefined ? {} : { piece: t.piece }) }
  }
}
/** Everything the strip shows, in the order the train comes to it. */
export function rideNotes(park: FbPark, r: CoasterReading): readonly RideNote[] {
  // What the last sight counts more for being the last stands with it: so the signs on the track come to the View on the card.
  const last = r.marks.find((m) => m.mark === 'finale'), shown = r.marks.flatMap((m): RideNote[] => {
    if (m.mark === 'finale') return []
    const says = markSays(park, m), at = { at: m.at, worth: m.worth + (last && m.mark === 'sight' && last.at === m.at ? last.worth : 0), thrill: false, says, mark: m }
    return m.mark === 'sight' ? [{ ...at, from: m.at, to: m.at, kind: 'sight', pops: sightName(park, m) }] : [{ ...at, from: m.from, to: m.to, kind: m.mark, pops: m.mark === 'works' ? WORKS_CALLED[m.what] : LINE_HAND.dull }]
  })
  // The tenth of a flock counts next to nothing: it is seen, not told.
  return [...shown, ...r.thrills.filter((t) => Math.abs(t.worth) >= 0.05).map((t) => thrillNote(park, r, t))].sort((a, b) => a.at - b.at)
}

/** Squares without a thing that thrills from which the sentence speaks of it. */
const LONG_QUIET = 11
/** The longest stretch of it with nothing that thrills, squares along it; and whether that is long enough to be named as the worst of it. */
export function quietIn(r: CoasterReading): { readonly from: number; readonly to: number } {
  const good = r.thrills.filter((t) => t.worth >= 0.2).map((t) => [t.answer?.from ?? t.at, t.answer?.to ?? t.at] as const)
  let gap = { from: 0, to: 0 }, last = 0
  for (const [a, b] of [...good, [r.long, r.long] as const]) { if (a - last > gap.to - gap.from) gap = { from: last, to: a }; last = Math.max(last, b) }
  return gap
}
const quietOf = (r: CoasterReading): number => { const q = quietIn(r); return q.to - q.from }
export const lullOf = (r: CoasterReading): boolean => quietOf(r) >= LONG_QUIET
/** "Best: Karen. Worst: a curve taken too fast." */
export function coasterSentence(park: FbPark, r: CoasterReading): string {
  const { top } = r
  if (!top) return COASTER_SAYS.nothing
  const said = (t: ThrillAt): string => {
    if (t.answer) return t.answer.name
    return t.why === 'fall' ? COASTER_SAYS.fall(t.m ?? 0, over(park, r.run, t.at)) : t.why === 'speed' ? COASTER_SAYS.speed(t.m ?? 0) : t.why === 'lift' ? COASTER_SAYS.lift : COASTER_SAYS.press
  }
  const rough = r.thrills.find((t) => t.why === 'rough')
  const gap = quietOf(r)
  // The worst of its works, though a dull stretch be worse: the strip has them crossed out (day-1, step 719).
  const works = r.marks.flatMap((m) => (m.mark === 'works' ? [m] : [])).sort((x, y) => x.worth - y.worth)[0]
  const worst = rough ? COASTER_SAYS.rough : gap >= LONG_QUIET ? COASTER_SAYS.long(Math.round(gap)) : works ? COASTER_SAYS.works(WORKS_CALLED[works.what]) : null
  return `${COASTER_SAYS.best(said(top))}${worst ? ` ${COASTER_SAYS.worst(worst)}` : ''}`
}

/** Where the camera takes its picture when nobody has moved it: at the best of the ride, a little into it. */
export function cameraAt(r: CoasterReading, set?: number): number {
  if (set !== undefined && set <= r.long) return set
  const a = r.top?.answer
  return a ? (a.from + a.to) / 2 : r.top?.at ?? 0
}

/** What the buttons for a piece of a standing track send: its node `by` steps higher; null for the last, which is the station's own. */
export const liftedTo = (c: FbCoaster, i: number, by: number): Extract<CoasterAction, { do: 'lay' }> | null =>
  (c.track[i] && i < c.track.length - 1 ? { type: 'coaster', do: 'lay', id: c.id, station: c.station, track: c.track.map((n, k) => (k === i ? { ...n, up: n.up + by } : n)) } : null)
/** Whether it can stand there, and what that costs; or why not (null: it is the last). */
export function lifted(park: FbPark, c: FbCoaster, i: number, by: number): { readonly track: readonly TrackNode[]; readonly priceM: number } | { readonly track: null; readonly fault: Refusal | null } {
  const lay = liftedTo(c, i, by)
  if (!lay) return { track: null, fault: null }
  const { track } = lay, { fault, run } = trackFault(park, c.station, track, c.id)
  return fault || !run ? { track: null, fault: fault ?? { code: 'half-track' } } : { track, priceM: coasterPrice(park, c.station, track, run, c).priceM }
}
export { endsOfStation }

/** Why a whole track that is only drawn cannot be built where it lies, and on what square, or null: something may have been laid there since (as `stuckAt` for a cable). */
export function trackStuck(park: FbPark, station: CoasterStation, track: readonly TrackNode[]): { readonly says: string; readonly cell: number | null } | null {
  const on = stood(park, station), fault = 'code' in on ? on : trackFault(on.park, station, track, on.id).fault
  if (!fault) return null
  const cell = 'cell' in fault && typeof fault.cell === 'number' && fault.cell >= 0 ? fault.cell : null
  const what = cell !== null && fault.code !== 'no-path' && fault.code !== 'glass' ? thingAt(park, cell) : null
  return { says: what ? NO_WHY.inTheWay(what) : noSays(park, null, fault, NO_PURSE), cell }
}

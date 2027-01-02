/** What a park offers its guests (R246): each pen seen, with where it is looked at from, and the ways between by steps. */
import { H, W, cheb, doorOf, isPath, penEnds, sideSquares, xOf, yOf, type FbPark, type FbPen, type Turn } from '../frontback/park.ts'
import { reading } from '../frontback/hand.ts'
import { stepsFrom } from '../frontback/ways.ts'
import { cellsTo } from '../frontback/scenery.ts'
import { SCENERY_DOES } from '../data/scenery.ts'
import { besidePen, stepsSeen, type Lack } from '../frontback/rules.ts'
import type { Run } from './state.ts'
import { RUN_DRAW, RUN_GUESTS } from '../data/running.ts'
import { LINE_CARRIES } from '../data/gondola.ts'
import { readLines } from '../frontback/line.ts'
import { readingOf, ridesOf } from '../frontback/rides.ts'

export interface Sight {
  /** The pen's id, or the mammoths'. */
  readonly pen: number
  /** The path cell its platform is reached from. */
  readonly front: number
  readonly stars: 0 | 1 | 2 | 3
  readonly lack: Lack
  /** Guests a month its stars promise. */
  readonly guests: number
  /** Which of its kind it is, from 1. */
  readonly nth: number
  /** Its platform's tower (R148), and the parties it holds. */
  readonly tower: 3 | 5 | null
  readonly room: number
  /** Of a pen the walk goes round: the rails along its other sides, whoever comes for it standing at one of these or at its platform. */
  readonly rails?: readonly Rail[]
  /** It is a ride, a gondola or a coaster, and not looked at: its id is the ride's, its front a station's door. */
  readonly line?: true
  /** A coaster: everybody has watched it being built, and comes sooner once it opens (RUN_DRAW.firstLoud). */
  readonly loud?: true
  /** On the island: $M a guest pays for what it came for; and that who takes it is away with it (a jeep, a saddle) and not at a rail. */
  readonly feeM?: number
  readonly aboard?: true
  /** No platform stands there: they stand along a rail beside the path and look over it this way, squares x and y. */
  readonly look?: readonly [number, number]
  /** On the island: the share more who come for it once the light goes on an evening of his (a belly that shines). */
  readonly dusk?: number
  /** What guests call it, where it is no animal with a name. */
  readonly name?: string
  /** How often those who come sit down on the way (R300), and whether that way is lit. */
  readonly rests: number
  readonly lit: boolean
}

/** A rail along a side of a pen that is not its front: the square of the walk in the middle of it, the way one looks over it, and the parties it holds. */
export interface Rail { readonly cell: number; readonly look: readonly [number, number]; readonly room: number }
const OVER: Readonly<Record<Turn, readonly [number, number]>> = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] }
/** Those of a pen, by the steps of the walk from where its guests set out. */
export function railsOf(pen: FbPen, walked: Int16Array): { readonly rails?: readonly Rail[] } {
  const rails = besidePen(pen, walked).map(({ side, cells }): Rail => {
    const all = sideSquares(pen, side), middle = all[all.length >> 1]!
    return { cell: cells.reduce((a, b) => (cheb(b, middle) < cheb(a, middle) ? b : a)), look: OVER[side], room: Math.max(1, Math.round((RUN_GUESTS.room.plain * cells.length) / all.length)) }
  })
  return rails.length ? { rails } : {}
}
/**
 * Where a party stands to look at what it came for: at the platform, or at one of the rails, each taking its part of them; the same one whenever it is asked. One its legs do not `reach` is passed over for the next it would have been given: whoever was
 * sent round a pen to a rail too far for him went home, though he could have looked from the front (2027-01-02). Where they reach none, it is the front it sets out for, as far as they last.
 */
export function spotOf(party: number, s: Sight, reach: (cell: number) => boolean): number {
  if (!s.rails) return s.front
  const places = [{ cell: s.front, room: s.room }, ...s.rails]
  // What lies out of reach stays so on the way to another, and the draw goes on past it in one order: so it is the same place at every step.
  while (places.length) {
    let at = (party * 7 + s.pen * 3) % places.reduce((n, p) => n + p.room, 0)
    const i = places.findIndex((p) => (at -= p.room) < 0), { cell } = places[i]!
    if (reach(cell)) return cell
    places.splice(i, 1)
  }
  return s.front
}
/** The parties there is room for at one of its places. */
export const roomAt = (s: Sight, cell: number): number => (cell === s.front ? s.room : s.rails?.find((r) => r.cell === cell)?.room ?? 0)

const kept = new WeakMap<FbPark, readonly Sight[]>()
/** Every pen guests can see, in the order they were placed; remembered per park. */
export function sightsOf(park: FbPark): readonly Sight[] {
  let out = kept.get(park)
  if (!out) {
    const r = reading(park)
    const walked = seenFrom(park), pens = r.pens.filter((p) => p.seen && p.stars > 0).map((p): Sight => ({
      pen: p.pen.id, front: penEnds(p.pen).front, stars: p.stars, lack: p.lack, guests: p.guests, nth: p.nth, tower: p.pen.tower ?? null, room: RUN_GUESTS.room[p.pen.tower ?? 'plain'], rests: p.walk.rests, lit: p.walk.lit, ...railsOf(p.pen, walked),
    }))
    if (park.herd && r.herd && r.herd.seen) pens.push({ pen: park.herd.id, front: park.herd.front, stars: r.herd.stars, lack: r.herd.lack, guests: r.herd.guests, nth: 1, tower: null, room: RUN_GUESTS.room[5], rests: 0, lit: false })
    const rides = ridesOf(park)
    if (rides.length) {
      const home = stepsTo(park, gateOf(park))
      for (const l of rides) {
        const doors = l.stops.flatMap((p) => (home[p.door]! >= 0 ? [p.door] : [])).sort((a, b) => home[a]! - home[b]!), read = readingOf(park, l.id)!
        if (l.open && doors.length && read.guests > 0) pens.push({ pen: l.id, front: doors[0]!, stars: 3, lack: null, guests: read.guests, nth: 1, tower: null, room: 0, rests: 0, lit: false, line: true, ...(l.kind === 'coaster' ? { loud: true as const } : {}) })
      }
    }
    kept.set(park, (out = pens))
  }
  return out
}

/** What a run's guests come for: the park's pens, or what the island's area offers. */
export const sightsIn = (run: Pick<Run, 'park' | 'offers'>): readonly Sight[] => run.offers?.sights ?? sightsOf(run.park)

const seenFrom = (park: FbPark): Int16Array => stepsTo(park, gateOf(park), true)
export const gateOf = (park: FbPark): number => doorOf(park.buildings.find((b) => b.kind === 'visitorCenter')!)

const fields = new WeakMap<Uint8Array, Map<number, Int16Array>>()
/** Path steps from every cell to `cell`, -1 where no path leads; remembered while the ground stays as it is. */
export function stepsTo(park: FbPark, cell: number, onFoot = false): Int16Array {
  const links = onFoot ? [] : linksOf(park)
  if (links.length) return stepsRiding(park, links, cell)
  let of = fields.get(park.kind)
  if (!of) fields.set(park.kind, (of = new Map()))
  let f = of.get(cell)
  if (!f) of.set(cell, (f = (cell === gateOf(park) ? stepsSeen(park) : undefined) ?? stepsFrom(park, [cell], isPath)))
  return f
}

/** A gondola that carries people: its stations as posts of the line, with their doors on the path. */
export interface Link { readonly line: number; readonly stations: readonly { readonly post: number; readonly door: number }[] }
const NO_LINKS: readonly Link[] = []
const links = new WeakMap<FbPark, readonly Link[]>()
/** The lines people take to get somewhere: open, from a door to another, and asking no more than the ride is worth. */
export function linksOf(park: FbPark): readonly Link[] {
  if (!park.lines?.length) return NO_LINKS
  let out = links.get(park)
  if (!out) {
    out = park.lines.flatMap((l): Link[] => {
      const stations = l.posts.flatMap((p, post) => (p.what === 'station' ? [{ post, door: p.door }] : [])), r = readLines(park).get(l.id)!
      return l.open && stations.length > 1 && r.fareM <= r.worthM + 1e-3 ? [{ line: l.id, stations }] : []
    })
    links.set(park, out)
  }
  return out
}
const ridden = new WeakMap<Uint8Array, Map<string, Map<number, Int16Array>>>(), doors = new WeakMap<readonly Link[], string>()
/** The doors of these lines, all there is of them in the steps. */
function doorsOf(of: readonly Link[]): string {
  let key = doors.get(of)
  if (key === undefined) doors.set(of, (key = of.map((l) => l.stations.map((s) => s.door).join()).join('|')))
  return key
}
/** `stepsTo` where a gondola counts as LINE_CARRIES.steps from any of its doors to any other. */
function stepsRiding(park: FbPark, of: readonly Link[], cell: number): Int16Array {
  let all = ridden.get(park.kind), by = all?.get(doorsOf(of))
  if (!all) ridden.set(park.kind, (all = new Map()))
  if (!by) all.set(doorsOf(of), (by = new Map()))
  const known = by.get(cell)
  if (known) return known
  const steps = new Int16Array(W * H).fill(-1), at: number[][] = [[cell]]
  for (let d = 0; d < at.length; d++) {
    for (const c of at[d] ?? []) {
      if (steps[c]! >= 0 || !isPath(park.kind[c]!)) continue
      steps[c] = d
      const x = xOf(c), y = yOf(c)
      if (x > 0) (at[d + 1] ??= []).push(c - 1)
      if (x < W - 1) (at[d + 1] ??= []).push(c + 1)
      if (y > 0) (at[d + 1] ??= []).push(c - W)
      if (y < H - 1) (at[d + 1] ??= []).push(c + W)
      for (const l of of) if (l.stations.some((s) => s.door === c)) for (const s of l.stations) if (s.door !== c) (at[d + LINE_CARRIES.steps] ??= []).push(s.door)
    }
  }
  by.set(cell, steps)
  return steps
}
/** How the way to a platform is furnished (R300): how often one sits down on it, and whether it is lit. */
export type Furnished = Pick<Sight, 'rests' | 'lit'>
export const BARE: Furnished = { rests: 0, lit: false }
/** The legs those who walk it have more of when they are there. */
export const restLegs = (way: Furnished): number => way.rests * SCENERY_DOES.restLegs

/** The share of parties whose legs last to a platform `steps` from the gate and home again. */
export function reachShare(steps: number, way: Furnished = BARE): number {
  const [least, most] = RUN_GUESTS.legs
  return Math.min(1, Math.max(0, (most + restLegs(way) - 2 * steps + 1) / (most - least + 1)))
}

/** The share of what a pen's stars promise that the word of those who can walk to it leaves standing (RUN_DRAW). */
export const wordShare = (word: number): number => RUN_DRAW.least + (1 - RUN_DRAW.least) * word

/** Guests a day the park draws once word has got round: what the stars promise, less what a long walk costs each pen. */
export function drawsOf(park: FbPark): number {
  const sights = sightsOf(park), home = stepsTo(park, gateOf(park))
  let n = 0
  for (const s of sights) n += s.guests * wordShare(reachShare(home[s.front]!, s))
  return n
}
/** The walk from the gate to a pen's platform, square by square and on foot all the way, gondola or none; none where no path leads there. */
export function wayTo(park: FbPark, pen: number): readonly number[] {
  const s = sightsOf(park).find((x) => x.pen === pen)
  return s ? cellsTo(stepsTo(park, gateOf(park), true), s.front) : []
}
/** With a smaller share than this the hint says so of a place, in the zoo and on the island, and the best place is another where there is one. */
export const FAR_WALK = 0.9
/** The share of those who would come for one pen that can walk to it. */
export function walkTo(park: FbPark, pen: number): number {
  const s = sightsOf(park).find((x) => x.pen === pen)
  return s ? reachShare(stepsTo(park, gateOf(park))[s.front]!, s) : 1
}

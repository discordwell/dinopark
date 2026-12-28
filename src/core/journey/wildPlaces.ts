/**
 * R386: what lies in the open land beside a road of the night, between the road's own verge and where that land ends (landEnds.ts): places some forty metres apart, by turns one that somebody made
 * and left (data/wild.ts `WILD_PLACES`: five or six a road, none again on the next) and one the land made itself, each to hide in or behind and each to be told from the next. From one to another run
 * old ditches, deep enough for whoever creeps. From the road's spec and its lie alone. Pure.
 */
import type { LandLevel, LandStand, LandWay, WildPlace } from '../../contract/land.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { LAND } from '../data/land.ts'
import { WILD, WILD_PLACES } from '../data/wild.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { standOf } from '../land/place/dress.ts'
import { createRng, type Rng } from '../rng.ts'
import type { LandEnds } from './landEnds.ts'
import type { Kept } from './roadLand.ts'
import { ROAD_GROUND } from './asPrinted.ts'
import type { Lies } from './roadLies.ts'
import { evenly, offLine, pointAlong } from './roadLine.ts'

export type NaturalPlace = 'teeth' | 'windfall' | 'mere' | 'thorn' | 'knoll' | 'left'
export interface WildSite { readonly what: WildPlace | NaturalPlace; readonly at: Vec2; readonly radius: number }
export interface WildLand {
  readonly sites: readonly WildSite[]
  readonly stands: readonly LandStand[]
  readonly ways: readonly LandWay[]
  readonly mounds: LandLevel['mounds']
}

const NATURAL: readonly NaturalPlace[] = ['teeth', 'windfall', 'left', 'mere', 'thorn', 'knoll', 'teeth', 'left']
/** Those that lie out in the open land: not what lies across a road that is shut (roadStubs.ts). */
const all = (Object.keys(WILD_PLACES) as WildPlace[]).filter((k) => k !== 'bus' && k !== 'tangle')

const shuffled = <T>(of: readonly T[], rng: Rng): T[] => { const out = [...of]; for (let i = out.length - 1; i > 0; i--) { const j = rng.int(i + 1); [out[i], out[j]] = [out[j]!, out[i]!] } return out }

/** The made places of a road, the first of them first: the night deals them out, so that none of a road's is on the next. */
export function madeFor(spec: Pick<RoadSpec, 'seed'>): readonly WildPlace[] {
  const deck = shuffled(all, createRng(Math.floor(spec.seed / 16)).fork('wild')), nth = Math.max(0, (spec.seed % 16) - 1)
  return Array.from({ length: WILD.made }, (_, i) => deck[(nth * WILD.made + i) % deck.length]!)
}

export function wildPlaces(spec: RoadSpec, lies: Lies, ends: LandEnds, kept: readonly Kept[], ways: readonly LandWay[]): WildLand {
  const rng = createRng(spec.seed).fork('wild'), { min, max } = ROAD_GROUND
  const offRoad = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d)), offRiver = (p: Vec2): number => offLine(lies.river, p).d
  const lines = ways.filter((w) => w.kind === 'track').map((w) => w.at.map(([x, z]) => ({ x, z })))
  /** The turn at which a place's front looks to the road nearest it, from where he comes upon it. */
  const toRoad = (p: Vec2): number => { const q = lies.lines.map((l) => ({ l, o: offLine(l, p) })).sort((a, b) => a.o.d - b.o.d)[0]!, by = pointAlong(q.l, q.o.along).at; return exact.atan2(by.x - p.x, by.z - p.z) }
  const free = (p: Vec2, r: number): boolean => ends.inside(p) > r + WILD.clear.end && offRoad(p) > r + WILD.clear.road && offRiver(p) > r + WILD.clear.river && kept.every((k) => distance(k.at, p) > k.radius + r) && lines.every((l) => offLine(l, p).d > r + 1.6)

  // ---- where: tried all over the ground in an order of the road's own, each as far from the others as its turn asks
  const tries: Vec2[] = []
  for (let z = min.z + 8; z < max.z; z += WILD.step) for (let x = min.x + 8; x < max.x; x += WILD.step) { const p = { x: x + (rng.next() - 0.5) * WILD.step, z: z + (rng.next() - 0.5) * WILD.step }; if (ends.inside(p) > 6 && offRoad(p) > 10) tries.push(p) }
  const order = shuffled(tries, rng), sites: WildSite[] = []
  const start = lies.ends[0]!.at
  // The made ones first, for they want the most room, the first of them where he comes to it soonest; then the land's own between them.
  for (const what of madeFor(spec)) {
    // R437: it lies across a road that is shut.
    if (lies.stubs.some((s) => s.by === what)) continue
    const { radius } = WILD_PLACES[what], can = order.filter((p) => free(p, radius) && sites.every((s) => distance(s.at, p) > WILD.apart.made))
    const at = sites.length === 0 ? can.filter((p) => distance(p, start) > 60).sort((a, b) => distance(a, start) - distance(b, start))[0] : can[0]
    if (at !== undefined) sites.push({ what, at, radius })
  }
  const deck: NaturalPlace[] = []
  for (const at of order) {
    if (deck.length === 0) deck.push(...shuffled(NATURAL, rng))
    const what = deck.find((w) => free(at, WILD.natural[w]))
    if (what === undefined || sites.some((s) => distance(s.at, at) < WILD.apart.each + (s.what === what ? 24 : 0))) continue
    deck.splice(deck.indexOf(what), 1)
    sites.push({ what, at, radius: WILD.natural[what] })
  }

  // ---- what each is made of
  const stands: LandStand[] = [], mounds: { at: Vec2; radius: number; rise: number }[] = [], more: LandWay[] = []
  sites.forEach((site, i) => {
    const r = rng.fork(`site:${i}`), { at } = site, turn = r.next() * 2 * Math.PI
    let n = 0
    const from = (a: number, d: number): Vec2 => ({ x: at.x + exact.sin(turn + a) * d, z: at.z + exact.cos(turn + a) * d })
    const put = (s: Omit<LandStand, 'id' | 'at'>, p: Vec2): void => { stands.push({ id: `wild:${i}:${n++}`, at: p, ...s }) }
    /** Lying across the line from its middle to there, or along it. */
    const lies_ = (a: number, along = false): number => turn + a + (along ? Math.PI / 2 : 0) + (r.next() - 0.5) * 0.3
    switch (site.what) {
      case 'teeth': {
        // Layered rock in a broken ring over a man's head, open to one side.
        const many = 5 + r.int(2)
        for (let k = 0; k < many; k++) { const radius = 1.1 + 0.55 * r.next(); put({ kind: 'rock', radius, top: 1.9 + 1.5 * r.next(), yaw: 0 }, from(0.65 + (k * (2 * Math.PI - 1.3)) / (many - 1), 3.1 + 0.5 * r.next())) }
        return
      }
      case 'windfall': {
        // Three trunks that came down together, over one another, and the ferns that grew up in them.
        for (const [a, d, half, radius, top] of [[0, 0.2, 2.6, 0.85, 1.85], [1.9, 2.5, 2.1, 0.5, 1.1], [4.2, 2.6, 1.9, 0.5, 1.1]] as const) put({ kind: 'log', radius, half, top, yaw: lies_(a) }, from(a, d))
        for (const a of [1.1, 3.2, 5.4]) put({ kind: 'thicket', radius: 1.4 + 0.3 * r.next(), top: 1.7, yaw: turn + a }, from(a, 3.3))
        put(standOf('tree', 0.5, turn), from(3.7, 4.4))
        return
      }
      case 'mere': {
        const [a, b] = [from(0, 2.6), from(Math.PI, 2.6)]
        more.push({ id: `stream:mere:${i}`, kind: 'stream', half: 2.7, at: [a, b].map((p) => [p.x, p.z, LAND.streamBed + 0.35] as const) })
        for (let k = 0; k < 7; k++) put({ kind: 'reeds', radius: 1.6 + 0.4 * r.next(), top: 2.2, yaw: turn + k }, from(0.45 + (k * (2 * Math.PI - 0.9)) / 6, 6.9 + (k % 2) * 0.7))
        return
      }
      case 'thorn': {
        const many = 7
        for (let k = 0; k < many; k++) put({ kind: 'thicket', radius: 1.6 + 0.3 * r.next(), top: 1.75 + 0.3 * r.next(), yaw: turn + k }, from(0.5 + (k * (2 * Math.PI - 1)) / (many - 1), 3.2 + (k % 3) * 0.3))
        put(standOf('tree', 0.9, turn), from(3.14, 3.4))
        return
      }
      case 'knoll': {
        mounds.push({ at, radius: 12, rise: 3 })
        put({ kind: 'rock', radius: 1.7, top: 3.1, yaw: 0 }, at)
        put({ kind: 'rock', radius: 1.05, top: 1.3, yaw: 0 }, from(1.2, 2.9))
        put({ kind: 'thicket', radius: 1.4, top: 1.5, yaw: turn }, from(4.1, 2.8))
        return
      }
      case 'left': {
        // What whoever worked on that land left there, set down in a corner: roadside.ts gives each the looks of whose land it is.
        put({ kind: 'crates', radius: 0.8, half: 1.1, top: 1.9, yaw: turn }, from(0, 1.5))
        put({ kind: 'slab', radius: 0.7, half: 1.2, top: 1.35, yaw: turn + Math.PI / 2 }, from(1.75, 2.3))
        put({ kind: 'log', radius: 0.45, half: 1.85, top: 1.02, yaw: turn + 0.35 }, from(3.4, 2.4))
        put({ kind: 'rock', radius: 1.15, top: 1.75, yaw: 0 }, from(5, 2.9))
        return
      }
      default: put({ kind: 'place', place: site.what, radius: site.radius, top: WILD_PLACES[site.what].top, yaw: toRoad(at) + (r.next() - 0.5) * 0.7, ...(WILD_PLACES[site.what].lamp === undefined ? {} : { lamp: true as const }) }, at)
    }
  })

  // ---- the ditches: from each place to the nearest it is not joined to yet, by the ground between
  const joined = new Set<number>(), offSites = (p: Vec2, a: number, b: number): boolean => sites.every((s, i) => i === a || i === b || distance(s.at, p) > s.radius + 2)
  const pairs = sites.flatMap((a, i) => sites.slice(i + 1).map((b, k) => ({ i, k: i + 1 + k, d: distance(a.at, b.at) }))).filter((p) => p.d < WILD.ditch.most).sort((p, q) => p.d - q.d || p.i - q.i || p.k - q.k)
  for (const { i, k, d } of pairs) {
    if (joined.has(i) && joined.has(k)) continue
    const [a, b] = [sites[i]!, sites[k]!], u = scale(sub(b.at, a.at), 1 / d), bow = (rng.next() - 0.5) * 0.3 * d, side = { x: -u.z, z: u.x }
    const p = (s: number, o: number): Vec2 => add(a.at, add(scale(u, s), scale(side, o)))
    const [s0, s1] = [a.radius + 1.4, d - b.radius - 1.4], line = evenly([p(s0, 0), p(s0 + (s1 - s0) * 0.3, bow), p(s0 + (s1 - s0) * 0.7, bow * 0.6), p(s1, 0)], 4)
    if (s1 - s0 < WILD.ditch.least || !line.every((q) => ends.inside(q) > 5 && offRoad(q) > 6 && offRiver(q) > 8 && kept.every((o) => distance(o.at, q) > o.radius + 1.6) && lines.every((l) => offLine(l, q).d > 3) && offSites(q, i, k))) continue
    joined.add(i); joined.add(k)
    const deep = ROAD_DITCH.deep
    more.push({ id: `ditch:wild:${i}:${k}`, kind: 'track', half: ROAD_DITCH.half, at: line.map((q, m) => [q.x, q.z, m === 0 || m === line.length - 1 ? -0.1 : m === 1 || m === line.length - 2 ? -deep * 0.7 : -deep] as const) })
  }
  return { sites, stands, ways: more, mounds }
}
const ROAD_DITCH = { half: 0.95, deep: 1.2 } as const

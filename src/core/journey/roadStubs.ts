/**
 * R437, R445: where the paper has a junction whose other way leads nowhere he can go tonight, the ground has it too, or he who "bore left at the junction" has nothing on his map to tell him that he did not. So
 * there leaves the road, to the hand the paper has it, some thirty metres of another, with its name on a board, and one sees from the junction what an animal has done to it: the reserve's wire lies torn over it
 * in a knot, and before that the island's telephone mast, a lorry thrown over, a shuttle on its side with claws gone through its roof; its prints go up to it. As he has seen it he strikes it out on his paper
 * (struckOut.ts). Two on a road at the most, those next to its gates first. The land ends there (landEnds.ts), so that nobody walks round, and behind the wire the road goes on into the dark. Pure.
 */
import type { Goal, RoadSpec, StubBy } from '../../contract/journey.ts'
import type { LandLamp, LandStand, WildPlace } from '../../contract/land.ts'
import { AS_PRINTED as A, ROAD_LIES } from '../data/journey.ts'
import { SHUT_GATE } from '../data/dear.ts'
import { WILD_PLACES } from '../data/wild.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { crosses } from '../paper/onIsle.ts'
import { onTheGround, type Print } from '../paper/print.ts'
import { createRng } from '../rng.ts'
import { ROAD_GROUND } from './asPrinted.ts'
import { branchesOf, type Branch } from './isleWays.ts'
import { waysFor } from './place.ts'
import type { Kept } from './roadLand.ts'
import type { Lies, Stub } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'
import { madeFor } from './wildPlaces.ts'

const S = A.stubs
const TURN = 2 * Math.PI
const round = (a: number): number => { const r = a % TURN; return r < 0 ? r + TURN : r }
const headed = (v: Vec2): number => exact.atan2(v.z, v.x)

/** The way a branch goes on the ground: between the way back and the way on it has as great a share of the turn there as on the paper. */
function goesOn(b: Branch, comes: number, on: number): number {
  const [back, was] = [comes + Math.PI, b.comes + Math.PI], of = round(b.on - was), at = round(b.goes - was), now = round(on - back)
  return back + (at < of ? (at / of) * now : now + ((at - of) / (TURN - of)) * (TURN - now))
}

/**
 * What lies across the roads off one road of the night, in the order in which they are dealt. There is one such mast on the island, and one such lorry (data/wild.ts): where this road has it, it lies here and not
 * out on its open land. A shuttle lies on every other road of a night. Over the rest the wire is all there is.
 */
function shutBy(spec: RoadSpec): StubBy[] {
  const made = madeFor(spec), rng = createRng(Math.floor(spec.seed / 16)).fork('stubs'), nth = spec.seed % 16, more = (['mast', 'truck'] as const).filter((k) => made.includes(k)), bus = nth % 2 === (rng.next() < 0.5 ? 0 : 1)
  const own: StubBy[] = [...more, ...(bus ? ['bus' as const] : [])], first = createRng(spec.seed).fork('stubs').next() < 0.7
  return [...(first ? [] : ['wire' as const]), ...own, 'wire', 'wire']
}

/** Whether he came along it tonight: the roads of an island have one way between two places, so he did where one of two areas he saw one after the other lies down that road and the other does not. */
const cameBy = ({ came = [] }: RoadSpec, { leads }: Branch): boolean => came.some((a, i) => i > 0 && leads.includes(a) !== leads.includes(came[i - 1]!))

export function stubsOn(spec: RoadSpec, lies: Pick<Lies, 'ends' | 'fork' | 'lines' | 'river'> & { readonly prints: readonly Print[] }, ways: readonly (readonly Vec2[])[]): readonly Stub[] {
  const { min, max } = ROAD_GROUND, out: Stub[] = [], deck = shutBy(spec), parts = lies.fork === null ? 0 : offLine(lies.lines[0]!, lies.fork).along
  // One that leads to where he can go is none; and one that is but the few steps to an entrance of his has that, shut (shutGates.ts).
  // Nor is one shut that leads to an area he has still to see to: by that he may come there from the next.
  const none = new Set<Goal>([spec.from, ...spec.to, ...(spec.later ?? [])]), his = new Set<Goal>((spec.shut ?? []).filter((s, i) => s.near !== true || i === 0).map((s) => s.area))
  const isle = waysFor(spec), needs = spec.came === undefined ? null : new Set<Goal>(['town', ...spec.to, ...(spec.later ?? [])])
  const all = branchesOf(isle, ways).filter((b) => !none.has(b.to) && (needs === null || !b.leads.some((g) => needs.has(g))) && !(his.has(b.to) && distance(b.printed.from, isle.halt(b.to)) <= SHUT_GATE.passes)).map((b) => ({ b, off: Math.min(b.m, metresOf(ways[b.way]!) - b.m), came: cameBy(spec, b) })).sort((a, b) => Number(a.came) - Number(b.came) || a.off - b.off || a.b.m - b.b.m)
  const offRoads = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d))
  // Between two arms that the paper prints as one a wall of rock stands (landEnds.ts): none runs into that.
  const walls = lies.lines.flatMap((l, i) => lies.lines.slice(i + 1).flatMap((o, k) => (crosses(ways, i, i + 1 + k) ? [] : [[l, o] as const]))), offWalls = (p: Vec2): number => Math.min(99, ...walls.map(([l, o]) => Math.abs(offLine(l, p).d - offLine(o, p).d) / 2))
  const fits = (at: Vec2, u: Vec2, far: number): boolean => {
    for (let t = S.clear.from; t <= far + S.clear.past; t += 4) {
      const p = add(at, scale(u, t)), wide = Math.min(p.x - min.x, max.x - p.x, p.z - min.z, max.z - p.z)
      if (wide < S.clear.edge || offRoads(p) < Math.min(t * S.clear.slants, S.clear.road) || offWalls(p) < S.clear.wall || offLine(lies.river, p).d < S.clear.river || lies.ends.some((e) => distance(e.at, p) < S.clear.gates) || out.some((o) => distance(add(o.at, scale(o.out, o.far)), p) < S.clear.each)) return false
    }
    // Nor does the road he is on come round to either side of its end, or he would walk round that.
    return [far, far + S.clear.past].every((t) => [-S.clear.past, S.clear.past].every((o) => offRoads(add(add(at, scale(u, t)), { x: -u.z * o, z: u.x * o })) >= S.clear.road))
  }
  // Its board names the nearest place it leads to; of two that lead to one, the second the next.
  const nameOf = (b: Branch): Goal => b.leads.find((g) => !none.has(g) && out.every((o) => o.to !== g)) ?? b.to
  // Those his pen has something to do with come first.
  for (const { b, came } of all) {
    if (out.length === S.most) break
    const line = lies.lines[b.way]!, long = metresOf(line), m = onTheGround(lies.prints[b.way]!, b.m)
    const found = [0, 5, -5, 10, -10, 15, -15].flatMap((slide) => S.far.flatMap((far) => [0, 12, -12, 24, -24].map((lean) => ({ s: m + slide, far, lean })))).find(({ s, far, lean }) => {
      if (s < S.clear.start || s > long - S.clear.start || (lies.fork !== null && Math.abs(s - parts) < S.clear.fork)) return false
      const a = goesOff(b, line, s) + (lean * Math.PI) / 180
      return fits(pointAlong(line, s).at, { x: exact.cos(a), z: exact.sin(a) }, far)
    })
    if (found === undefined) continue
    const { s, far, lean } = found, a = goesOff(b, line, s) + (lean * Math.PI) / 180, at = pointAlong(line, s).at, u = { x: exact.cos(a), z: exact.sin(a) }
    out.push({ arm: b.way, along: s, at, out: u, far, to: nameOf(b), by: deck.shift() ?? 'wire', printed: b.printed, ...(came ? { came } : {}) })
  }
  return out
}

/** What nothing else is laid on: the way in to each and what lies across it. */
export const keptByStubs = (stubs: readonly Stub[]): Kept[] => stubs.flatMap((s) => Array.from({ length: Math.floor((s.far - 4) / 5) }, (_, k) => ({ at: add(s.at, scale(s.out, 6 + 5 * k)), radius: S.kept })))
/** How far a place is from the nearest of them. */
export const offStubs = (stubs: readonly Stub[], p: Vec2): number => Math.min(Infinity, ...stubs.map((s) => offLine([s.at, add(s.at, scale(s.out, s.far))], p).d))

/** What lies across each, its front to whoever stands at the junction: the wire in its knot, and before it, with a lamp that burns still, what else was thrown there. */
export const stubStands = (stubs: readonly Stub[]): LandStand[] => stubs.flatMap((s, i): LandStand[] => {
  const yaw = exact.atan2(-s.out.x, -s.out.z), lies = (id: string, place: WildPlace, before: number): LandStand => ({ id, kind: 'place', place, at: add(s.at, scale(s.out, s.far - before)), radius: WILD_PLACES[place].radius, top: WILD_PLACES[place].top, yaw, ...(WILD_PLACES[place].lamp === undefined ? {} : { lamp: true as const }) })
  return [lies(`stub:${i}:wire`, 'tangle', S.tangle), ...(s.by === 'wire' ? [] : [lies(`stub:${i}`, s.by, S.before[s.by])])]
})
/** The road's own lamp that still burns before it: by that one sees from the junction what lies there (looked at on the page, 2026-12-27: without it a shuttle eight metres long was a paler piece of the dark). */
export const stubLamps = (stubs: readonly Stub[]): LandLamp[] => stubs.map((s) => ({ at: add(add(s.at, scale(s.out, s.far - S.lamp)), scale({ x: -s.out.z, z: s.out.x }, ROAD_LIES.half + 0.5)), on: true }))

const goesOff = (b: Branch, line: readonly Vec2[], s: number): number => goesOn(b, headed(pointAlong(line, Math.max(1, s - S.looks)).along), headed(pointAlong(line, s + S.looks).along))

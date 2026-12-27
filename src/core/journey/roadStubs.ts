/**
 * R437: where the paper has a junction whose other way leads nowhere he can go tonight, the ground has it too, or he who "bore left at the junction" has nothing on his map to tell him that he did not. So
 * there leaves the road, to the hand the paper has it, some thirty metres of another, with its name on a board, and one sees from the junction what shuts it: the island's telephone mast down across it, a
 * lorry on its side, water over it, rock come down on it. Two on a road at the most, those next to its gates first. The land ends behind what shuts it (landEnds.ts), so that nobody walks round. Pure.
 */
import type { Goal, RoadSpec, StubBy } from '../../contract/journey.ts'
import type { LandLamp, LandStand } from '../../contract/land.ts'
import { AS_PRINTED as A, ROAD_LIES } from '../data/journey.ts'
import { WILD_PLACES } from '../data/wild.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { crosses } from '../paper/onIsle.ts'
import { onTheGround, type Print } from '../paper/print.ts'
import { createRng } from '../rng.ts'
import { ROAD_GROUND } from './asPrinted.ts'
import { branchesOf, type Branch } from './isleWays.ts'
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
 * What shuts the roads off one road of the night, in the order in which they are dealt. There is one such mast on the island, and one such lorry (data/wild.ts): where this road has it, it lies here and not out
 * on its open land. Rock and water take turns.
 */
function shutBy(spec: RoadSpec): StubBy[] {
  const made = madeFor(spec), rest: StubBy[] = createRng(spec.seed).fork('stubs').next() < 0.5 ? ['water', 'rock'] : ['rock', 'water'], [a, b] = (['mast', 'truck'] as const).filter((k) => made.includes(k))
  return [...(a === undefined ? [] : [a]), rest[0]!, ...(b === undefined ? [] : [b]), rest[1]!, ...rest]
}

export function stubsOn(spec: RoadSpec, lies: Pick<Lies, 'ends' | 'fork' | 'lines' | 'river'> & { readonly prints: readonly Print[] }, ways: readonly (readonly Vec2[])[]): readonly Stub[] {
  const { min, max } = ROAD_GROUND, out: Stub[] = [], deck = shutBy(spec), parts = lies.fork === null ? 0 : offLine(lies.lines[0]!, lies.fork).along
  // One whose nearest gate is his and stands there shut has that gate (shutGates.ts), and one that leads to where he can go is none.
  const none = new Set<Goal>([spec.from, ...spec.to, ...(spec.shut ?? []).map((s) => s.area)])
  const all = branchesOf(ways).filter((b) => !none.has(b.to)).map((b) => ({ b, off: Math.min(b.m, metresOf(ways[b.way]!) - b.m) })).sort((a, b) => a.off - b.off || a.b.m - b.b.m)
  const offRoads = (p: Vec2): number => Math.min(...lies.lines.map((l) => offLine(l, p).d))
  // Between two arms that the paper prints as one a wall of rock stands (landEnds.ts): none runs into that.
  const walls = lies.lines.flatMap((l, i) => lies.lines.slice(i + 1).flatMap((o, k) => (crosses(ways, i, i + 1 + k) ? [] : [[l, o] as const]))), offWalls = (p: Vec2): number => Math.min(99, ...walls.map(([l, o]) => Math.abs(offLine(l, p).d - offLine(o, p).d) / 2))
  const fits = (at: Vec2, u: Vec2, far: number): boolean => {
    for (let t = S.clear.from; t <= far + S.clear.past; t += 4) {
      const p = add(at, scale(u, t)), wide = Math.min(p.x - min.x, max.x - p.x, p.z - min.z, max.z - p.z)
      if (wide < S.clear.edge || offRoads(p) < Math.min(t * S.clear.slants, S.clear.road) || offWalls(p) < S.clear.wall || offLine(lies.river, p).d < S.clear.river || lies.ends.some((e) => distance(e.at, p) < S.clear.gates) || out.some((o) => distance(add(o.at, scale(o.out, o.far)), p) < S.clear.each)) return false
    }
    return true
  }
  for (const { b } of all) {
    if (out.length === S.most) break
    const line = lies.lines[b.way]!, long = metresOf(line), m = onTheGround(lies.prints[b.way]!, b.m)
    const found = [0, 5, -5, 10, -10, 15, -15].flatMap((slide) => S.far.flatMap((far) => [0, 12, -12, 24, -24].map((lean) => ({ s: m + slide, far, lean })))).find(({ s, far, lean }) => {
      if (s < S.clear.start || s > long - S.clear.start || (lies.fork !== null && Math.abs(s - parts) < S.clear.fork)) return false
      const a = goesOff(b, line, s) + (lean * Math.PI) / 180
      return fits(pointAlong(line, s).at, { x: exact.cos(a), z: exact.sin(a) }, far)
    })
    if (found === undefined) continue
    const { s, far, lean } = found, a = goesOff(b, line, s) + (lean * Math.PI) / 180, at = pointAlong(line, s).at, u = { x: exact.cos(a), z: exact.sin(a) }
    // Water wants room behind where the land ends.
    const wet = add(at, scale(u, far + S.wet)), by = deck.find((k) => k !== 'water' || (offRoads(wet) > S.wet && wet.x > min.x && wet.x < max.x && wet.z > min.z && wet.z < max.z))!
    deck.splice(deck.indexOf(by), 1)
    out.push({ arm: b.way, along: s, at, out: u, far, to: b.to, by })
  }
  return out
}

/** What nothing else is laid on: the way in to each and what lies across it. */
export const keptByStubs = (stubs: readonly Stub[]): Kept[] => stubs.flatMap((s) => Array.from({ length: Math.floor((s.far - 4) / 5) }, (_, k) => ({ at: add(s.at, scale(s.out, 6 + 5 * k)), radius: S.kept })))
/** How far a place is from the nearest of them. */
export const offStubs = (stubs: readonly Stub[], p: Vec2): number => Math.min(Infinity, ...stubs.map((s) => offLine([s.at, add(s.at, scale(s.out, s.far))], p).d))

/** What lies across each, its front to whoever stands at the junction: the mast or the lorry with their lamps, and the rock that came farthest. */
export function stubStands(spec: Pick<RoadSpec, 'seed'>, stubs: readonly Stub[]): LandStand[] {
  return stubs.flatMap((s, i): LandStand[] => {
    const rng = createRng(spec.seed).fork(`stub:${i}`), aside = { x: -s.out.z, z: s.out.x }, on = (m: number, o: number): Vec2 => add(add(s.at, scale(s.out, m)), scale(aside, o)), yaw = exact.atan2(-s.out.x, -s.out.z)
    if (s.by === 'mast' || s.by === 'truck') return [{ id: `stub:${i}`, kind: 'place', place: s.by, at: on(s.far - (s.by === 'mast' ? S.mast : S.truck), 0), radius: WILD_PLACES[s.by].radius, top: WILD_PLACES[s.by].top, yaw, lamp: true }]
    if (s.by === 'water') return []
    return [[2.6, -1.9, 1.5], [4.4, 1.6, 1.15], [1.9, 2.6, 1.7], [6.3, -0.7, 0.7]].map(([m, o, radius], k): LandStand => ({ id: `stub:${i}:${k}`, kind: 'rock', at: on(s.far - m!, o! + (rng.next() - 0.5) * 0.6), radius: radius!, top: radius! * (1.3 + 0.3 * rng.next()), yaw: 6.28 * rng.next() }))
  })
}
/** The road's own lamp that still burns before water and rock. */
export const stubLamps = (stubs: readonly Stub[]): LandLamp[] => stubs.flatMap((s) => (s.by === 'water' || s.by === 'rock' ? [{ at: add(add(s.at, scale(s.out, s.far - S.lamp)), scale({ x: -s.out.z, z: s.out.x }, ROAD_LIES.half + 0.5)), on: true }] : []))

const goesOff = (b: Branch, line: readonly Vec2[], s: number): number => goesOn(b, headed(pointAlong(line, Math.max(1, s - S.looks)).along), headed(pointAlong(line, s + S.looks).along))

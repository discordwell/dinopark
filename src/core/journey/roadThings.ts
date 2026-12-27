/**
 * What he set by day for those who sit by the road (R432; areas/roadThings.ts), on a road of the night: beside what they left, each near where it would be by day, on ground that takes it. Small growth and loose stones that lay
 * there are gone, as on any ground somebody has built on; what is large stays, and his thing goes a step round it. The bench stops a man and can be looked over, he can lie down in the flowers, the roof stands on four posts, and the
 * lamp burns or has gone out, whichever it is for the whole night. Pure.
 */
import type { CampOnRoad, Find, RoadKind, RoadSpec, RoadThing, RoadThingAt } from '../../contract/journey.ts'
import type { LandLevel, LandStand } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { gapTo, type Collider, type Shape } from '../geom/shapes.ts'
import { groundAt } from '../ground/world.ts'
import { groundOf, surfaceAt } from '../land/ground.ts'
import { createRng } from '../rng.ts'
import type { LandEnds } from './landEnds.ts'
import type { Kept } from './roadLand.ts'
import type { Lies } from './roadLies.ts'
import { offLine } from './roadLine.ts'

type Spot = readonly [across: number, before: number]
/** In the frame of what they left, metres: where it would be, the round pieces of ground it stands on, and how far it may be moved. */
export const NIGHT_THINGS: Readonly<Record<RoadKind, { readonly at: Spot; readonly foot: readonly (readonly [...Spot, radius: number])[]; readonly most: number }>> = {
  roof: { at: [0, 0], foot: [[-2.05, -1.35, 0.14], [2.05, -1.35, 0.14], [-2.05, 1.35, 0.14], [2.05, 1.35, 0.14]], most: 1 },
  bench: { at: [-4.7, 0], foot: [[-1.65, -0.15, 0.55], [0, 0, 0.6], [1.65, -0.15, 0.55]], most: 11 },
  lamp: { at: [3.1, 0.5], foot: [[0, 0, 0.35]], most: 9 },
  flowers: { at: [5.2, -0.3], foot: [[0, 0, 1.8]], most: 14 },
}
/** How large each is drawn there: the garden makes its things for a plan seen from above, and beside a kettle that a man could sit by they were a size too large. */
export const NIGHT_SIZE: Readonly<Record<RoadKind, number>> = { roof: 1, bench: 0.72, lamp: 0.8, flowers: 0.6 }
/** How far one may be turned from the way what they left looks, radians, the least first. */
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, Math.PI / 2] as const
/** Which of his lamps still burn, of so many. */
const BURNS = 0.6
/** What grows or lies loose beside a road, by its id (roadLand.ts). */
const LOOSE = /^(beside|over):/

const turned = (at: Vec2, facing: number, [x, z]: Spot): Vec2 => { const [c, s] = [exact.cos(facing), exact.sin(facing)]; return { x: at.x + x * c + z * s, z: at.z - x * s + z * c } }

export interface Ground { readonly spec: RoadSpec; readonly lies: Lies; readonly ends: LandEnds; readonly land: LandLevel; readonly taken: readonly Kept[]; readonly finds: readonly Find[] }
/** Those of his things that belong to one of the camps of this road, each where it stands; and the land with what lay under them gone. */
export function thingsOnRoad({ spec, lies, ends, land, taken, finds }: Ground, camps: readonly { readonly camp: CampOnRoad; readonly at: Vec2; readonly facing: number }[]): { readonly things: readonly RoadThingAt[]; readonly land: LandLevel } {
  if (spec.things === undefined) return { things: [], land }
  const large = land.stands.filter((s) => !LOOSE.test(s.id)), sunk = land.ways.filter((w) => w.kind === 'stream' || w.id.startsWith('ditch')).map((w) => ({ half: w.half, line: w.at.map(([x, z]) => ({ x, z })) }))
  const ground = groundOf(land), high = (p: Vec2): number => surfaceAt(ground, p.x, p.z), reach = (s: LandStand): number => s.radius + (s.half ?? 0)
  const stood: { readonly at: Vec2; readonly r: number }[] = [], things: RoadThingAt[] = []
  const free = (p: Vec2, r: number, level: number, own: Vec2): boolean => ends.inside(p) > r + 1 && lies.lines.every((l) => offLine(l, p).d > ROAD_LIES.half + r + 0.2) && large.every((s) => distance(s.at, p) > reach(s) + r) && taken.every((k) => distance(k.at, p) > k.radius + r * 0.5)
    && sunk.every((w) => offLine(w.line, p).d > w.half + r) && land.lamps.every((l) => distance(l.at, p) > r + 0.5) && land.runs.every((q) => gapTo({ kind: 'wall', a: q.a, b: q.b, thickness: 2 * q.half }, p.x, p.z) > r + 0.2)
    && finds.every((f) => distance(f.at, p) > r + (f.at === own ? 0.7 : 2)) && stood.every((s) => distance(s.at, p) > s.r + r + 0.3) && Math.abs(high(p) - level) < 1.1
  for (const { camp, at, facing } of camps) for (const kind of ['roof', 'bench', 'lamp', 'flowers'] as const) {
    const t = spec.things.find((x: RoadThing) => x.by === camp.by && x.kind === kind), N = NIGHT_THINGS[kind]
    if (t === undefined) continue
    const level = high(at)
    // Where it would be first; then round that, a step farther each time.
    const step = Math.min(0.7, N.most / 4), tries: Spot[] = [N.at, ...Array.from({ length: Math.round(N.most / step) * 14 }, (_, i): Spot => { const d = step * (1 + Math.floor(i / 14)), a = (i % 14) * 0.4488; return [N.at[0] + d * exact.cos(a), N.at[1] + d * exact.sin(a)] })]
    // Between a ditch and what stands behind it there is not always room for four posts square to the road: turned a little before it is moved.
    const spot = tries.flatMap((s) => { const p = turned(at, facing, s); return TURNS.map((by) => ({ p, faces: facing + by })) }).find(({ p, faces }) => N.foot.every(([x, z, r]) => free(turned(p, faces, [x, z]), r, level, at)))
    if (spot === undefined) continue
    stood.push(...N.foot.map(([x, z, r]) => ({ at: turned(spot.p, spot.faces, [x, z]), r })))
    things.push({ by: t.by, kind, ink: t.ink, at: spot.p, facing: spot.faces, ...(kind === 'lamp' && createRng(Math.floor(spec.seed / 16)).fork(`lamp:${t.by}`).next() < BURNS ? { burns: true as const } : {}) })
  }
  const under = (s: LandStand): boolean => LOOSE.test(s.id) && stood.some((q) => distance(q.at, s.at) < q.r + reach(s) + 0.2)
  return { things, land: things.length === 0 ? land : { ...land, stands: land.stands.filter((s) => !under(s)) } }
}

/** What of each is solid, in its own frame: from what height to what; the bench's seat and its back, its ends, a post, a bed one lies down in. */
type Solid = { readonly from: number; readonly to: number; readonly soft?: true } & ({ readonly round: readonly [...Spot, radius: number] } | { readonly wall: readonly [Spot, Spot, thick: number] })
const SOLIDS: Readonly<Record<RoadKind, readonly Solid[]>> = {
  bench: [{ wall: [[-0.95, 0], [0.95, 0], 0.68], from: 0, to: 0.52 }, { wall: [[-1.15, -0.43], [1.15, -0.43], 0.17], from: 0.5, to: 1.07 }, { round: [-1.69, -0.22, 0.41], from: 0, to: 1.22 }, { round: [1.69, -0.22, 0.41], from: 0, to: 1.22 }],
  lamp: [{ round: [0, 0, 0.24], from: 0, to: 5 }],
  roof: NIGHT_THINGS.roof.foot.map((round) => ({ round: [round[0], round[1], 0.14] as const, from: 0, to: 2.7 })),
  flowers: [{ round: [0, 0, 1.7], from: 0, to: 0.6, soft: true }],
}
/** How near a hunter sees into leaves one lies down in (breach/ownScenery.ts). */
const SOFT = 3.5

/** The level with them standing on it, each with its body at the height of the ground there. */
export function withThings(level: BreachLevel, things: readonly RoadThingAt[]): BreachLevel {
  if (things.length === 0 || level.road === undefined) return level
  const bodies = things.flatMap((t) => SOLIDS[t.kind].map((s, k): Collider => {
    const shape: Shape = 'round' in s ? { kind: 'circle', center: turned(t.at, t.facing, [s.round[0], s.round[1]]), radius: s.round[2] } : { kind: 'wall', a: turned(t.at, t.facing, s.wall[0]), b: turned(t.at, t.facing, s.wall[1]), thickness: s.wall[2] }
    const y = groundAt(level, 'round' in s ? turned(t.at, t.facing, [s.round[0], s.round[1]]) : t.at)
    return { id: `byroad:${t.by}:${t.kind}#${k}`, shape, blocksMove: s.soft !== true, blocksSight: s.soft === true, band: { from: s.from === 0 ? y - 0.6 : y + s.from, to: y + s.to }, ...(s.soft ? { soft: SOFT } : {}) }
  }))
  return { ...level, road: { ...level.road, things }, geometry: { ...level.geometry, colliders: [...level.geometry.colliders, ...bodies] } }
}

/** What of his a road takes along: what stands by the gates it goes to or comes from. */
export const thingsFor = (all: readonly RoadThing[] | undefined, camps: readonly CampOnRoad[]): readonly RoadThing[] => (all ?? []).filter((t) => camps.some((c) => c.by === t.by))

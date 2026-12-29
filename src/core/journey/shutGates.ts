/**
 * R381: where on a road the entrance of an area stands that is his and not one of the night's, or that he has seen to: where the printed map has it, as near as the ground lets it (data/dear.ts). A road out here is a fifth of the
 * printed one and its arms part once, so the place is found the way his pen's is (paper/onIsle.ts), the other way round. From the road's spec and how it lies alone. Pure.
 */
import type { RoadPost, RoadSpec, ShutArea, ShutGate } from '../../contract/journey.ts'
import { SHUT_GATE as S } from '../data/dear.ts'
import { WAY_BODIES } from '../data/mapNight.ts'
import { onThing } from '../breach/wayBodies.ts'
import type { Collider } from '../geom/shapes.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { armsOnIsle, placeOnIsle, together } from '../paper/onIsle.ts'
import { onTheGround } from '../paper/print.ts'
import { goesBy, wayBetween, type GoesBy } from './place.ts'
import type { Kept } from './roadLand.ts'
import { ROAD_GROUND, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong, yawAlong } from './roadLine.ts'
import { beside } from './roadPosts.ts'

const across = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })
/** A place of a gate's own frame on the ground. */
export const byGate = (g: Pick<ShutGate, 'at' | 'yaw'>, x: number, z: number): Vec2 => add(g.at, add(scale(right(g.yaw), x), scale(forward(g.yaw), z)))
/** A place on the ground in a gate's own frame. */
export const inGateFrame = (g: Pick<ShutGate, 'at' | 'yaw'>, p: Vec2): { readonly x: number; readonly z: number } => { const d = sub(p, g.at), r = right(g.yaw), f = forward(g.yaw); return { x: d.x * r.x + d.z * r.z, z: d.x * f.x + d.z * f.z } }
/** Whether a place lies on the ground behind a gate, or within `by` of it. */
export const behindGate = (g: Pick<ShutGate, 'at' | 'yaw'>, p: Vec2, by = 0): boolean => { const q = inGateFrame(g, p); return Math.abs(q.x) < S.half + by && q.z < 1.2 + by && q.z > -S.deep - by }

const steps = (from: number, to: number, every: number): number[] => { const n = Math.max(1, Math.ceil((to - from) / every)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n) }

export function shutGates(spec: RoadSpec, lies: Lies, kept: readonly Kept[]): readonly ShutGate[] {
  if (spec.shut === undefined || spec.shut.length === 0) return []
  const ways = spec.to.map((to) => wayBetween(spec, to)), shared = lies.fork === null ? 0 : together(ways), out: ShutGate[] = [], { min, max } = ROAD_GROUND
  const fits = (g: Pick<ShutGate, 'at' | 'yaw'>, off: number): boolean => {
    if (lies.ends.some((e) => distance(e.at, g.at) < S.clear.ends) || (lies.fork !== null && distance(lies.fork, g.at) < S.clear.fork) || out.some((o) => distance(o.at, g.at) < S.clear.each)) return false
    const ground = steps(-S.half, S.half, 6).flatMap((x) => steps(-S.deep, 1, 6).map((z) => byGate(g, x, z))), way = [-3, 0, 3].flatMap((x) => steps(2, off - 5, 4).map((z) => byGate(g, x, z)))
    return ground.every((p) => p.x > min.x + 4 && p.x < max.x - 4 && p.z > min.z + 4 && p.z < max.z - 4 && lies.lines.every((l) => offLine(l, p).d > S.clear.road) && offLine(lies.river, p).d > S.clear.river)
      && [...ground, ...way].every((p) => kept.every((k) => distance(k.at, p) > k.radius + 0.6)) && way.every((p) => offLine(lies.river, p).d > S.clear.river)
  }
  const placed = ({ area, dear, near }: ShutArea, o: GoesBy): ShutGate | undefined => {
    const { arm } = o, line = lies.lines[arm]!, far = metresOf(ways[arm]!), long = metresOf(line), parts = lies.fork === null ? 0 : offLine(line, lies.fork).along
    const m = lies.prints !== undefined ? onTheGround(lies.prints[arm]!, o.along) : o.along < shared ? (o.along / shared) * parts : parts + ((o.along - shared) / Math.max(1, far - shared)) * (long - parts)
    // Before the fork the arms are one.
    if (m < parts && arm > 0) return undefined
    const arms = near === true ? armsOnIsle(lies.lines, lies.fork, ways, lies.prints) : undefined
    for (let k = 0; k <= 2 * S.slides; k++) for (const hand of [o.hand, -o.hand] as const) for (const off of near === true ? S.offNear : S.off) {
      const s = m + (k % 2 === 1 ? 1 : -1) * Math.ceil(k / 2) * S.step
      if (s < 30 || s > long - 30) continue
      const q = pointAlong(line, s), out_ = scale(across(q.along), hand), g = { at: add(q.at, scale(out_, off)), yaw: yawAlong(scale(out_, -1)) }
      if (!fits(g, off) || (arms !== undefined && offItsPlace(arms, o, { ...g, off }) > S.near)) continue
      return { area, ...g, arm, along: s, off, from: inGateFrame(g, pointAlong(line, s - 20).at).x > 0 ? 1 : -1, ...(dear === undefined ? {} : { dear }), ...(near === true ? { near } : {}) }
    }
    return undefined
  }
  for (const a of spec.shut) for (const by of goesBy(spec, a.area)) {
    const g = a.near === true && out.length > 0 ? undefined : placed(a, by)
    if (g !== undefined) out.push(g)
  }
  return out
}

/** How far he is, who stands on the road before a gate, from the place where that road goes by the entrance on his map, metres of the map. */
export const offItsPlace = (arms: ReturnType<typeof armsOnIsle>, by: GoesBy, g: Pick<ShutGate, 'at' | 'yaw' | 'off'>): number => distance(placeOnIsle(arms, byGate(g, 0, g.off)).at, by.at)

/** The ground they take, that nothing else is laid on: behind each, and the way in to it. */
export const keptByGates = (gates: readonly ShutGate[]): Kept[] => gates.flatMap((g) => [
  ...steps(-S.half, S.half, 8).flatMap((x) => steps(-S.deep, 1, 7).map((z) => ({ at: byGate(g, x, z), radius: 5.6 }))),
  ...steps(4, g.off - 5, 4).map((z) => ({ at: byGate(g, 0, z), radius: 3.8 })),
])

/** The post at the road's edge by each, its name on a board that points to it. */
export const gatePosts = (gates: readonly ShutGate[], lies: Lies): RoadPost[] => gates.map((g, shut) => ({ at: beside(lies, lies.lines[g.arm]!, S.post.map((m) => g.along - m), offLine(lies.lines[g.arm]!, g.at).hand === 1 ? [1, -1] : [-1, 1]), fork: false, arms: [], shut }))

/** Its fence as it runs, each length by its two ends, from the gate's one wing round to the other. */
export const fenceOf = (g: ShutGate): readonly (readonly [Vec2, Vec2])[] => {
  const p = (x: number, z: number): Vec2 => byGate(g, x, z), { half, deep, front, wing } = S
  return [[p(-half, front), p(-wing, front)], [p(wing, front), p(half, front)], [p(-half, -deep), p(-half, front)], [p(half, front), p(half, -deep)], [p(half, -deep), p(-half, -deep)]]
}

/** What stops a walk at them: the gate's own walls, its leaves among them, and the fence, which is seen through. */
export const gateBodies = (gates: readonly ShutGate[]): Collider[] => gates.flatMap((g, i): Collider[] => [
  ...WAY_BODIES.gate.map((w, k): Collider => ({ id: `road:shut:${i}:${k}`, shape: { kind: 'wall', a: onThing(g.at, g.yaw, w.a), b: onThing(g.at, g.yaw, w.b), thickness: w.thickness }, blocksMove: true, blocksSight: true })),
  ...fenceOf(g).map(([a, b], k): Collider => ({ id: `road:shut:${i}:fence:${k}`, shape: { kind: 'wall', a, b, thickness: 0.3 }, blocksMove: true, blocksSight: false })),
])

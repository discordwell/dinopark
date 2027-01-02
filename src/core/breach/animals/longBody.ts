/** A hunter's whole length, as it is drawn (data/animals.ts LONG), against what has a body: its steps are asked for its middle alone. */
import type { Actor } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LONG } from '../../data/animals.ts'
import { collidersIn } from '../../geom/colliders.ts'
import * as exact from '../../geom/exactMath.ts'
import { raycast } from '../../geom/ray.ts'
import { signedDistance } from '../../geom/shapes.ts'
import type { Vec2 } from '../../geom/vec2.ts'
import { groundAt, isEdge, worldOf } from '../../ground/world.ts'

/** Its trunk and neck, metres over its feet: what is lower it stands over, and what is higher is over it. */
const TRUNK = { velociraptor: [0.64, 1.1], dilophosaurus: [1.2, 2.1] } as const

/** How deep its nose (`way` 1) or its tail (-1) lies in what has a body, metres; 0: clear. `more`: how deep a place lies in what is no body of the ground's. */
export function deepIn(level: BreachLevel, a: Pick<Actor, 'kind' | 'at' | 'feet'>, facing: number, way: 1 | -1, more?: (p: Vec2) => number): number {
  const kind = a.kind as keyof typeof LONG, long = way > 0 ? LONG[kind].nose : LONG[kind].tail, [low, high] = TRUNK[kind], feet = a.feet ?? groundAt(level, a.at), { set } = worldOf(level)
  const [x, z] = [-exact.sin(facing) * way, -exact.cos(facing) * way]
  let deep = 0
  for (let s = 0.5; s < long + 0.15; s += 0.3) {
    const m = Math.min(s, long), p = { x: a.at.x + x * m, z: a.at.z + z * m }
    // Posts a person goes between it looks through (land's slip).
    for (const c of collidersIn(set, { min: p, max: p }, (q) => q.blocksMove && q.lets === undefined && !isEdge(q) && (q.band === undefined || (q.band.from < feet + high && q.band.to > feet + low)))) deep = Math.max(deep, -signedDistance(c.shape, p).distance)
    if (more !== undefined) deep = Math.max(deep, more(p))
  }
  return deep
}

/** What stands across its length, and how much of its nose (`way` 1) or its tail (-1) lies beyond where that begins, metres. */
export interface Across { readonly past: number; readonly by: string }

/**
 * Wire, a gate, a pillar or a wall across a hunter whose middle stands at `a.at` and whose body lies `facing`: however thin it is, what is past it has gone through it (far-4,
 * 2026-12-24, at a pen's gate: "their heads come through the wire, the steel gate, the concrete pillar and the wall ... from terrifying to comic in three seconds").
 * `edges`: a cut's wall counts, which it takes in a bound where it goes on.
 */
export function across(level: BreachLevel, a: Pick<Actor, 'kind' | 'at' | 'feet'>, facing: number, way: 1 | -1, edges: boolean): Across | null {
  const kind = a.kind as keyof typeof LONG, long = way > 0 ? LONG[kind].nose : LONG[kind].tail, [low, high] = TRUNK[kind], feet = a.feet ?? groundAt(level, a.at)
  const hit = raycast(worldOf(level).set, a.at, { x: -exact.sin(facing) * way, z: -exact.cos(facing) * way }, long, (c) =>
    c.blocksMove && c.lets === undefined && (edges || !isEdge(c)) && (c.band === undefined || (c.band.from < feet + high && c.band.to > feet + low)))
  return hit === null || long - hit.distance < 1e-6 ? null : { past: long - hit.distance, by: hit.id }
}
/** How much of its nose or its tail lies in a cut's wall that rises beside it, metres; 0 where none does, or where something else stands before that. */
export function edgeAcross(level: BreachLevel, a: Pick<Actor, 'kind' | 'at' | 'feet'>, facing: number, way: 1 | -1): number {
  const hit = across(level, a, facing, way, true)
  return hit !== null && hit.by.startsWith('edge:') ? hit.past : 0
}

/** What is drawn `half` its length to either side of its middle: whether all of it is this side of the wire and the walls about it as it stands `facing`. */
export function allInside(level: BreachLevel, a: Pick<Actor, 'at' | 'feet'>, facing: number, half: number): boolean {
  const feet = a.feet ?? groundAt(level, a.at), { set } = worldOf(level)
  return [1, -1].every((way) => raycast(set, a.at, { x: -exact.sin(facing) * way, z: -exact.cos(facing) * way }, half, (c) => c.blocksMove && c.lets === undefined && !isEdge(c) && (c.band === undefined || (c.band.from < feet + 2 && c.band.to > feet + 1))) === null)
}

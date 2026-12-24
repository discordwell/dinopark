/** A hunter's whole length, as it is drawn (data/animals.ts LONG), against what has a body: its steps are asked for its middle alone. */
import type { Actor } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LONG } from '../../data/animals.ts'
import { collidersIn } from '../../geom/colliders.ts'
import * as exact from '../../geom/exactMath.ts'
import { signedDistance } from '../../geom/shapes.ts'
import type { Vec2 } from '../../geom/vec2.ts'
import { groundAt, isBore, isEdge, worldOf } from '../../ground/world.ts'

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
    for (const c of collidersIn(set, { min: p, max: p }, (q) => q.blocksMove && q.lets === undefined && !isEdge(q) && !isBore(q) && (q.band === undefined || (q.band.from < feet + high && q.band.to > feet + low)))) deep = Math.max(deep, -signedDistance(c.shape, p).distance)
    if (more !== undefined) deep = Math.max(deep, more(p))
  }
  return deep
}

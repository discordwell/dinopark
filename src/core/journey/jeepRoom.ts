/**
 * How far aside a jeep may go on its road (R340): "By itself it never runs into anything". It keeps to the middle by itself; where he turns it aside it goes no farther
 * than leaves its flank clear of a bridge's rail, a smashed jeep, a post, and it comes back to the middle before it is at one. Asked of the ground's own solids, a
 * metre at a time as it comes there. Pure.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { RoadLevel } from '../../contract/journey.ts'
import { JEEP as J } from '../data/journey.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { add, scale } from '../geom/vec2.ts'
import { inTheWay, topAt, worldOf } from '../ground/world.ts'
import { pointAlong } from './roadLine.ts'

export type Room = readonly [left: number, right: number]
const memo = new WeakMap<RoadLevel, Map<number, Room>>()

/** At one metre of an arm. Where its very middle is shut, at what stops it for good, nothing is said. */
function roomAt(level: BreachLevel, road: RoadLevel, arm: number, metre: number): Room {
  let known = memo.get(road)
  if (known === undefined) memo.set(road, (known = new Map()))
  const key = arm * 10_000 + metre, had = known.get(key)
  if (had !== undefined) return had
  const q = pointAlong(road.lines[arm]!, metre), across = { x: -q.along.z, z: q.along.x }, wide = J.half.wide + J.aside.clear
  const free = (off: number, w = wide): boolean => {
    const p = add(q.at, scale(across, off)), y = topAt(level, p)
    return !collidersIn(worldOf(level).set, { min: { x: p.x - w, z: p.z - w }, max: { x: p.x + w, z: p.z + w } }, (c) => inTheWay(c, y, J.aside.tall)).some((c) => signedDistance(c.shape, p).distance < w)
  }
  const reach = (hand: 1 | -1): number => { let off = 0; while (off < J.aside.most && free(hand * Math.min(J.aside.most, off + 0.25))) off = Math.min(J.aside.most, off + 0.25); return off }
  // Between two feet of something that stands over the road there is room for it and no more: straight through (until R375 it was let go as far aside as it liked there).
  const room: Room = free(0) ? [-reach(-1), reach(1)] : free(0, J.half.wide) ? [0, 0] : [-J.aside.most, J.aside.most]
  known.set(key, room)
  return room
}

/** From where it is to as far ahead as it needs to be back in the middle; `back`: its nose points back along the road. */
export function asideRoom(level: BreachLevel, road: RoadLevel, arm: number, along: number, back?: true): Room {
  let [left, right] = [-J.aside.most, J.aside.most] as [number, number]
  const [behind, before] = back === true ? [J.aside.ahead, J.aside.behind] : [J.aside.behind, J.aside.ahead]
  for (let m = Math.max(0, Math.floor(along) - behind); m <= along + before; m++) {
    const [l, r] = roomAt(level, road, arm, m)
    left = Math.max(left, l)
    right = Math.min(right, r)
  }
  return [left, right]
}

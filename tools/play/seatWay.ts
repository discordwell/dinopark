/**
 * R438: what stands in the way of whoever sits in the front car of one of his coasters by night: the land, a house, a tree, a lamp, the deck or the cabin of a gondola, another coaster's stair. Goes along every track with the room a
 * seated man takes, and tells each thing once, with where along the track and how high.
 */
import type { BreachLevel } from '../../src/contract/level.ts'
import { cabinNow } from '../../src/core/breach/cableways.ts'
import { onRails } from '../../src/core/breach/coasters.ts'
import { carPose, inCar } from '../../src/core/breach/seat.ts'
import { linesOf } from '../../src/core/breach/ride.ts'
import { coastersOf } from '../../src/core/breach/train.ts'
import { CABIN } from '../../src/core/data/ownNight.ts'
import { collidersIn } from '../../src/core/geom/colliders.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt, worldOf } from '../../src/core/ground/world.ts'

export interface InHisWay { readonly coaster: string; readonly what: string; readonly m: number; readonly up: number }

/** How far to each side of the middle of the car, and from how high to how high over the rails, nothing may be. */
export const ROOM = { wide: 0.62, from: 0.35, to: 1.5 } as const

export function inHisWay(level: BreachLevel): InHisWay[] {
  const { set } = worldOf(level), out: InHisWay[] = []
  coastersOf(level).forEach((c) => {
    const seen = new Set<string>(), tell = (what: string, m: number, up: number): void => { if (!seen.has(what)) { seen.add(what); out.push({ coaster: c.of.name, what, m: Math.round(m), up: Number(up.toFixed(1)) }) } }
    const cabins = linesOf(level).flatMap((l) => Array.from({ length: 40 }, (_, k) => ({ l, at: cabinNow(l, { run: (k * l.long) / 40, cabin: 0 } as never, 0) })))
    for (let m = 0; m < c.long; m += 0.5) {
      const car = carPose(c, m), foot = inCar(car, 0, ROOM.from, 0), head = inCar(car, 0, ROOM.to, 0), [low, high] = [Math.min(foot.y, head.y), Math.max(foot.y, head.y)]
      const over = low - groundAt(level, foot)
      // In his glass the rails lie on its floor; anywhere else the ground is under them.
      if (over < 0) tell(`ground at ${Math.round(m / 8) * 8}`, m, over)
      const box = { min: { x: foot.x - 1, z: foot.z - 1 }, max: { x: foot.x + 1, z: foot.z + 1 } }
      for (const s of collidersIn(set, box, (q) => q.blocksMove || q.blocksSight)) {
        if (s.band !== undefined && (s.band.to < low || s.band.from > high)) continue
        // A thing that says no height of its own stands as high as a lamp or a tree.
        if (s.band === undefined && low > groundAt(level, foot) + 7) continue
        if (signedDistance(s.shape, foot).distance < ROOM.wide) tell(s.id.replace(/\d+/g, '#'), m, low - groundAt(level, foot))
      }
      for (const f of level.own?.floors ?? []) if (f.strip === undefined && foot.x > f.box.min.x && foot.x < f.box.max.x && foot.z > f.box.min.z && foot.z < f.box.max.z && Math.max(f.y0, f.y1) > low && Math.min(f.y0, f.y1) < high) tell('floor', m, low)
      for (const { l, at } of cabins) if (distance(at, foot) < CABIN.half.z + 0.6 && at.y < high && at.y + CABIN.roof + 0.4 > low) tell(`cabin of ${l.line.name}`, m, low - groundAt(level, foot))
    }
    void onRails
  })
  return out
}

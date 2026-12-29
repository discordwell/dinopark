/** A gondola's cabin as it is now, for whoever sits in it (R405): one of a zone's own line (lineHand.ts) and one that goes from zone to zone (areas/farScene.ts) alike. */
import type { Object3D } from 'three'
import { LINE, LINE_CABINS } from '../../core/data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { TUNNEL } from '../../core/data/tunnel.ts'
import { cabinAt, roundFor, type CabinAt } from '../../core/frontback/cabins.ts'
import { divesOf, postAt, ropeAt } from '../../core/frontback/line.ts'
import type { FbLine, FbPark } from '../../core/frontback/park.ts'
import type { CarNow } from './rideHand.ts'

/** Squares a second of the zoo's life a cabin goes. */
export const CABIN_GOES = 10 / LINE_CABINS.ticksACell
/** Whether a round ends there: where the line does, or where he got on if it goes round. A station it only calls at is on his way. */
export const endsAt = (l: Pick<FbLine, 'ring'>, c: CabinAt): boolean => (l.ring ? c.stand === 0 : c.turns)

/** `clock`: ticks the cable has run; `car`: the cabin as it hangs in the scene. */
export function cabinNow(park: Pick<FbPark, 'terrain'>, l: FbLine, k: number, clock: number, car: Object3D, riders: number): CarNow {
  const round = roundFor(park, l), c = cabinAt(round, l, k, clock), here = ropeAt(round.rope, c.s), on = ropeAt(round.rope, c.s + 0.1 * c.way)
  const dive = divesOf(round.rope, l.posts).find((d) => d.way === c.way && Math.abs(d.at - c.s) < 0.4), stop = c.stand === null ? null : postAt(l.posts[c.stand]!)
  return {
    car, kind: l.cabin, stands: c.stand !== null && endsAt(l, c), v: c.stand === null ? CABIN_GOES * M : 0, slope: (on.h - here.h) / (0.1 * M), chain: false, glass: here.h < TUNNEL.floorM + LINE.hangM + 0.6,
    falls: dive ? 8 + 4 * dive.deep : 0, riders, stop: stop && { x: stop.x * M, z: stop.y * M, ticks: LINE_CABINS.standTicks - c.into },
  }
}

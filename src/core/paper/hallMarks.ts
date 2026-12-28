/**
 * Where his pen marks a keepers' hall on the paper (R445; the coordinating session, 2026-12-27, of the loop that went round all its pens: "nobody can say what it means"): at what he can use, every
 * hatch that leads down to it, and larger where its own way down is (R402). A hall that has none has the larger mark at the hatch with the shortest tunnel to it.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import { isLift } from '../breach/chair.ts'
import type { WayIn } from '../data/waysIn.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'

export interface HallMarks {
  readonly stair: Vec2
  /** The area's own way down, where the stair is that and no hatch. */
  readonly way?: WayIn
  /** The other hatches of it. */
  readonly hatches: readonly Vec2[]
}

export function hallMarks(level: BreachLevel, room: ZoneRoom): HallMarks {
  const plain = room.hatches.filter((h) => h.own === undefined), own = room.hatches.find((h) => h.own !== undefined), lift = (level.own?.lines ?? []).find(isLift)
  if (own !== undefined) return { stair: own.at, way: own.own!, hatches: plain.map((h) => h.at) }
  if (lift !== undefined) return { stair: lift.stations[lift.lift.station]!.at, way: 'cable', hatches: plain.map((h) => h.at) }
  const long = (h: ZoneRoom['hatches'][number]): number => (h.bend === undefined ? distance(h.mouth, h.at) : distance(h.mouth, h.bend) + distance(h.bend, h.at))
  const [near, ...rest] = [...plain].sort((a, b) => long(a) - long(b) || (a.pen as number) - (b.pen as number))
  return { stair: near?.at ?? room.mast.at, hatches: rest.map((h) => h.at) }
}

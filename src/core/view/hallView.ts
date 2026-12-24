/**
 * R352: an area's own keepers' hall in the frame (src/core/data/halls.ts; the art is src/assets/looks/brochure/halls): what of it stands still, and what moves in it: the thing done by
 * hand, the young one of the hatchery, what looks down the shaft of the high land. roomPieces.ts lays its doors, its tunnels and its pens' board as every room's.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { ZoneNight, ZoneRoom } from '../../contract/room.ts'
import type { EntityView, Vec3 } from '../../contract/view.ts'
import { hallFacing, hallPoint, planOf } from '../breach/roomPlace.ts'
import { ALL_CLEAR } from '../data/room.ts'
import { HALL_IDS, HALL_WORK, TUBS, YOUNG_OF, type Grown, type HallId } from '../data/halls.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { entity, v3 } from './parkPlan.ts'

/** The hall's number in the art; null: it is the room every park has. */
export const hallIndex = (room: Pick<ZoneRoom, 'hall'>): number | null => (planOf(room) === undefined || planOf(room)!.pieces.length === 0 ? null : HALL_IDS.indexOf(room.hall as HallId))

const at3 = (p: Vec2, y: number): Vec3 => v3(p.x, y, p.z)
const clamp = (t: number): number => Math.max(0, Math.min(1, t))

/** How far something stands over the shaft of the high land's hall, 0 to 1: it comes some seconds after the siren holds, stays, and goes. */
export function shadeOver(room: Pick<ZoneRoom, 'hall'>, night: ZoneNight, tick: number): number {
  if (planOf(room)?.over !== 'looks' || night.thrownAt === undefined) return 0
  const t = (tick - night.thrownAt) / TICK_HZ - LOOKS.after
  return t <= 0 || t >= LOOKS.stays ? 0 : exact.square(clamp(t / LOOKS.comes)) * clamp((LOOKS.stays - t) / LOOKS.goes)
}
const LOOKS = { after: 7, comes: 2.6, stays: 26, goes: 1.2 } as const

/** How fast the siren's crank goes round by itself with the wind in it, and how far round it is by now, in turns; null: nothing turns it. */
export function windTurns(level: Pick<BreachLevel, 'rooms'>, b: Pick<BreachState, 'rooms' | 'tick'>, z: number): number | null {
  const n = b.rooms?.zones[z]
  if (n === undefined || planOf(level.rooms![z]!)?.work?.what !== 'damper' || n.own?.done !== undefined || n.lever > 0) return null
  // Its pace swells and sinks; the turns are that pace summed.
  const [slow, fast] = HALL_WORK.wind.turns, t = b.tick / TICK_HZ, mean = (slow + fast) / 2, sway = (fast - slow) / 2
  return mean * t - (sway / 0.7) * exact.cos(0.7 * t)
}

/** Where the young one is, and how it lies: by the cold tub till its lamp burns, then in its straw. */
function youngOne(level: BreachLevel, room: ZoneRoom, night: ZoneNight, tick: number, key: string, floor: number): EntityView[] {
  const count = new Map<Grown, number>()
  for (const h of room.hatches) { const s = level.animals.find((a) => a.pen === h.pen)?.species, y = s === undefined ? undefined : YOUNG_OF[s]; if (y !== undefined) count.set(y, (count.get(y) ?? 0) + 1) }
  const kind: Grown = [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? 'triceratops'
  const done = night.own?.done, since = done === undefined ? null : (tick - done) / TICK_HZ - HALL_WORK.runs.lamp
  const { hides, lies } = TUBS.young, share = since === null ? 0 : clamp(since / YOUNG.walks)
  const way = { x: lies.x - hides.x, z: lies.z - hides.z }, long = exact.hypot2(way.x, way.z)
  // Into the straw by the side it comes from, and round once in it.
  const in_ = (long - TUBS.radius * 0.35) / long, p = { x: hides.x + way.x * in_ * share, z: hides.z + way.z * in_ * share }
  const seconds = tick / TICK_HZ, up = share > 0.78 ? YOUNG.straw * clamp((share - 0.78) / 0.12) : 0
  const toward = share > 0 ? exact.atan2(way.x, way.z) : exact.atan2(-1, -0.35)
  const look = share > 0 ? { clip: share < 1 ? ('walk' as const) : ('idle' as const) } : { clip: 'idle' as const }
  return [entity(`${key}:young`, `animal.${kind}`, at3(hallPoint(room, p), floor + up), { facing: hallFacing(room) + toward, scale: YOUNG.scale[kind] ?? 0.2, ...look, clipTime: share > 0 && share < 1 ? seconds * 2.2 : share === 1 ? 0.2 * exact.sin(seconds * 0.9) + 0.4 : seconds * 1.6, ...(share === 1 ? { tilt: 0 } : {}) })]
}
/** Its size beside a grown one's, the seconds of its walk to the lamp, and how high the straw of its tub stands. */
const YOUNG = { scale: { triceratops: 0.17, stegosaurus: 0.16, diplodocus: 0.08, gallimimus: 0.24 } as Readonly<Partial<Record<SpeciesId, number>>>, walks: 3.4, straw: 0.62 } as const

/** What of an area's own hall moves or changes: its shell with its lamps, the thing done by hand, and who is in it. `floor`: its floor, world y. */
export function hallLife(level: BreachLevel, b: Pick<BreachState, 'rooms' | 'tick'>, room: ZoneRoom, z: number, key: string, floor: number): EntityView[] {
  const which = hallIndex(room)
  if (which === null) return []
  const night = b.rooms!.zones[z]!, own = night.own, facing = hallFacing(room), at = at3(room.room.at, floor), seconds = b.tick / TICK_HZ
  const shade = shadeOver(room, night, b.tick)
  const thing = own?.done !== undefined ? { clip: 'on' as const, clipTime: (b.tick - own.done) / TICK_HZ } : { clip: 'hold' as const, clipTime: own?.share ?? 0 }
  return [
    entity(`${key}:floor`, 'keeper.own.hall', at, { facing, variant: which, ...(shade > 0 ? { clip: 'on' as const, clipTime: shade } : { clip: 'idle' as const, clipTime: seconds }) }),
    entity(`${key}:thing`, 'keeper.own.thing', at, { facing, variant: which, ...thing }),
    ...(planOf(room)?.work?.what === 'lamp' ? youngOne(level, room, night, b.tick, key, floor) : []),
  ]
}

/** Whether the siren over a hall has been wound far enough to be heard, or held (what gathers over it comes then). */
export const sounded = (night: ZoneNight): boolean => night.thrownAt !== undefined || night.lever >= ALL_CLEAR.heardFromSeconds

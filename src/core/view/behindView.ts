/** R418: what a hall has of its own while its siren is wound, in the frame: the pieces of it that move (src/assets/looks/brochure/halls/behind.ts), by how much of it is there (breach/behindHim.ts). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { EntityView } from '../../contract/view.ts'
import { scaleHand } from '../breach/behindHim.ts'
import { sirenOwnOf } from '../breach/hallAt.ts'
import { hallFacing, hallPoint } from '../breach/roomPlace.ts'
import { SCALE } from '../data/sirens.ts'
import { entity, v3 } from './parkPlan.ts'

/** `floor`: the hall's floor, world y. */
export function behindEntities(level: BreachLevel, b: Pick<BreachState, 'player' | 'rooms' | 'tick'>, room: ZoneRoom, z: number, key: string, floor: number): EntityView[] {
  if (sirenOwnOf(room) !== 'scale') return []
  const { face, small } = SCALE, roll = -2 * Math.PI * SCALE.turns * scaleHand(level, b, z)
  const hand = (name: string, at: { readonly x: number; readonly z: number }, high: number, turn: number, scale: number): EntityView => {
    const p = hallPoint(room, at)
    return entity(`${key}:behind:${name}`, 'keeper.behind', v3(p.x, floor + high, p.z), { facing: hallFacing(room) + turn, variant: 0, scale, roll })
  }
  return [hand('hand', { x: 0, z: face.z }, face.high, 0, face.radius), hand('small', small, small.high, small.turn, small.radius)]
}

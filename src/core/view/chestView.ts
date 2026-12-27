/** What moves of the cupboard in a keepers' hall, and what somebody left in it (breach/keeperChest.ts; keeper.chest): its door and its drawers as far open as they are. Its body stands with the hall (roomPieces.ts). */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ZoneRoom } from '../../contract/room.ts'
import type { EntityView } from '../../contract/view.ts'
import { CHEST } from '../data/keeperChest.ts'
import { TICK_HZ } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { chestOf, holdsOf, onChest } from '../breach/keeperChest.ts'
import { entity, v3 } from './parkPlan.ts'

/** The first of the things that are left, among keeper.chest's variants. */
const LEFT = 10

export function chestThings(level: BreachLevel, b: BreachState, room: ZoneRoom, zone: number, key: string, floor: number): EntityView[] {
  const chest = chestOf(room)
  if (chest === undefined) return []
  const facing = exact.atan2(chest.front.x, chest.front.z), opened = b.rooms!.zones[zone]!.opened ?? [], holds = holdsOf(level, room, b)
  return CHEST.opens.flatMap((part, i): EntityView[] => {
    const o = opened.find((x) => x.which === i), share = o === undefined ? 0 : Math.min(1, (b.tick - o.at) / TICK_HZ / CHEST.seconds[part.what]), has = holds[i]!
    const moves = entity(`${key}:chest:${i}`, 'keeper.chest', v3(chest.at.x, floor, chest.at.z), { facing, variant: 1 + i, clip: 'open', clipTime: share })
    if (share === 0 || has === 'rounds') return [moves]
    // In a drawer it comes out with it.
    const p = onChest(chest, part.x, part.what === 'drawer' ? part.lies.z - (1 - share) * 0.36 : part.lies.z)
    return [moves, entity(`${key}:chest:${i}:left`, 'keeper.chest', v3(p.x, floor + part.lies.y, p.z), { facing: facing + 0.25 * (i - 1), variant: LEFT + has })]
  })
}

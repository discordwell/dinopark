/**
 * R90, R95: where the strongpoint's door lamps are in the world, and which are lit, for their marks
 * (marks.ts `doorLampPrint`): one lens per relay the way out needs, in level order from Astra's first
 * lens (DOOR_LAMPS.lens), white once that relay is on (the variant's bits, `strongpointDoor`), all
 * white when the door is open.
 */
import type { EntityView } from '../../contract/view.ts'
import { DOOR_LAMPS, STRONGPOINT_DOOR } from '../../core/data/look.ts'
import type { DoorLamp } from './marks.ts'

export function doorLamps(entities: readonly EntityView[]): DoorLamp[] {
  const e = entities.find((e) => e.asset === 'building.strongpoint')
  const variant = e?.variant ?? 0
  if (!e || variant < STRONGPOINT_DOOR.variantPerLamp) return []
  const n = Math.min(STRONGPOINT_DOOR.lamps, Math.floor(variant / STRONGPOINT_DOOR.variantPerLamp))
  const open = e.clip === 'open'
  const [cos, sin] = [Math.cos(e.facing), Math.sin(e.facing)]
  const [x0, y, z] = DOOR_LAMPS.lens
  return Array.from({ length: n }, (_, i) => {
    const x = x0 + DOOR_LAMPS.pitch * i
    // As three turns an object by `facing` about Y.
    return { x: e.at.x + e.scale * (x * cos + z * sin), y: e.at.y + e.scale * y, z: e.at.z + e.scale * (-x * sin + z * cos), on: open || (variant & (1 << i)) !== 0 }
  })
}

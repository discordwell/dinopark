/**
 * R90, R95: where the strongpoint's door lamps are in the world, and which are lit, for their marks
 * (marks.ts `doorLampPrint`): one lens per relay the way out needs, in level order from Astra's first
 * lens (DOOR_LAMPS.lens), white once that relay is on (the variant's bits, `strongpointDoor`), all
 * white when the door is open. Round sixteen: a door showing the kit's sockets (a variant from SHELTER_SOCKETS.bias, the
 * kit's own lit sockets) has no lamps, and none are marked (the kit: "Omit the old doorLamps overlay").
 */
import type { EntityView } from '../../contract/view.ts'
import { DECK_LAMPS, DOOR_LAMPS, SHELTER_SOCKETS, STRONGPOINT_DOOR } from '../../core/data/look.ts'
import type { DoorLamp, Reflector } from './marks.ts'

export function doorLamps(entities: readonly EntityView[]): DoorLamp[] {
  const e = entities.find((e) => e.asset === 'building.strongpoint')
  const variant = e?.variant ?? 0
  if (!e || variant < STRONGPOINT_DOOR.variantPerLamp || variant >= SHELTER_SOCKETS.bias) return []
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

/** Round eight: the strongpoint's deck lamps in the world (DECK_LAMPS), corners and side middles, for their marks (marks.ts `deckLampPrint`). */
export function deckLamps(entities: readonly EntityView[]): Reflector[] {
  const e = entities.find((e) => e.asset === 'building.strongpoint')
  if (!e) return []
  const c = DECK_LAMPS.corner * e.scale
  const out: Reflector[] = []
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 0, 1]) if (sx !== 0 || sz !== 0) out.push({ x: e.at.x + sx * c, y: e.at.y + DECK_LAMPS.height * e.scale, z: e.at.z + sz * c })
  return out
}

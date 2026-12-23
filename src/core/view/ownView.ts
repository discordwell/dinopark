/** What the player built for pleasure, as the night's picture needs it told (R287): what keeps the rain off. */
import type { OwnLevel } from '../../contract/ownPark.ts'
import type { SceneryView } from '../../contract/view.ts'
import { CABLE } from '../data/ownNight.ts'

/** What of his keeps the rain off whoever stands under it: a stall's awning, a planted roof, a station's. */
export function ownRoofs(own: OwnLevel): NonNullable<SceneryView['roofs']>[number][] {
  const H = CABLE.deck.half + 0.4
  return [...(own.lines ?? []).flatMap((c) => c.stations.map((s) => ({ min: { x: s.at.x - H, z: s.at.z - H }, max: { x: s.at.x + H, z: s.at.z + H }, top: s.deck + 4.2 }))), ...own.pieces.flatMap((p) => {
    const half = p.broken === true ? 0 : p.kind === 'roof' ? 12 : p.kind === 'stall' ? 2.4 : 0
    return half === 0 ? [] : [{ min: { x: p.x - half, z: p.z - half }, max: { x: p.x + half, z: p.z + half }, top: p.y + (p.kind === 'roof' ? 6.6 : 4) }]
  })]
}

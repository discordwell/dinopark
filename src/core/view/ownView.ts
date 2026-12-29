/** What the player built for pleasure, as the night's picture needs it told (R287): what keeps the rain off. */
import type { OwnLevel } from '../../contract/ownPark.ts'
import type { SceneryView } from '../../contract/view.ts'
import { onPlan } from '../breach/coasters.ts'
import { CABLE, COASTER_STANDS as K } from '../data/ownNight.ts'

/** What of his keeps the rain off whoever stands under it: a stall's awning, a planted roof, a station's, a coaster's. */
export function ownRoofs(own: OwnLevel): NonNullable<SceneryView['roofs']>[number][] {
  const H = CABLE.deck.half + 0.4
  return [...[...(own.lines ?? []), ...(own.passing ?? [])].flatMap((c) => c.stations.map((s) => ({ min: { x: s.at.x - H, z: s.at.z - H }, max: { x: s.at.x + H, z: s.at.z + H }, top: s.deck + 4.2 }))), ...(own.coasters ?? []).map(({ station: s }) => {
    // The day's three hills at half their size (coaster/station.ts awning).
    const [a, b] = [onPlan(s, -K.platform.half - 0.4, -4.4), onPlan(s, K.platform.half + 0.4, 6.7)]
    return { min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) }, top: s.deck + 4 }
  }), ...own.pieces.flatMap((p) => {
    const half = p.broken === true ? 0 : p.kind === 'roof' ? 12 : p.kind === 'stall' ? 2.4 : 0
    return half === 0 ? [] : [{ min: { x: p.x - half, z: p.z - half }, max: { x: p.x + half, z: p.z + half }, top: p.y + (p.kind === 'roof' ? 6.6 : 4) }]
  })]
}

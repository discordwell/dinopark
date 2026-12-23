/**
 * The houses in the first-person frame and on the paper (src/contract/houses.ts): each house as one entity of `built.house`, its
 * plan the variant; what of the night's own gives way to it; its lamps; and what keeps the rain off. Without
 * `BreachLevel.houses` every function here leaves the frame as it was.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { EntityView, LampView, SceneryView } from '../../contract/view.ts'
import { PLAN_NAMES } from '../data/houses/names.ts'
import { inArea, placed, planOf, turnOf } from '../../level/built.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { houseLampsOf } from '../breach/wayLamps.ts'
import { worldOf } from '../ground/world.ts'
import { yourEye } from '../ground/sight.ts'
import { entity, v3 } from './parkPlan.ts'

/** The houses, one entity each. */
export function houses(level: Pick<BreachLevel, 'houses'>): EntityView[] {
  return (level.houses?.houses ?? []).map((h) => entity(`built:${h.key}`, 'built.house', v3(h.at.x, 0, h.at.z), { facing: turnOf(h), variant: PLAN_NAMES.indexOf(h.plan) }))
}

/** The houses' roofs and upper floors, for the rain (SceneryView.roofs): not a glasshouse's ribs. */
export const roofsOf = (level: Pick<BreachLevel, 'houses'>): NonNullable<SceneryView['roofs']> =>
  (level.houses?.houses ?? []).flatMap((h) => planOf(h).parts.flatMap((p) => {
    if (!((p.k === 'slab' && p.top - p.thick > 1.8) || (p.k === 'gable' && p.skin === 'sheet'))) return []
    const [a, b] = [placed(h, p.min), placed(h, p.max)]
    return [{ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) }, top: p.top }]
  }))

/** What of the night's own scenery stays where the houses stand: the site's ground, the pens with their fences, the rooms' own, the guard's post. */
const STAYS = /^(ground:site|pen:|room:|zone\d|built:|opening|way:|site:|edge:)/
export const staysByHouses = (level: BreachLevel, e: EntityView): boolean => level.houses === undefined || STAYS.test(e.key) || !inArea(level, e.at)

/** The lamps of the houses. A lamp that hangs in a house has no post of its own. */
export function houseLamps(level: BreachLevel): LampView[] {
  return houseLampsOf(level).map((l) => ({ key: `lamp:built:${l.key}`, at: v3(l.at.x, 0, l.at.z), lightY: l.y, colour: 0xffffff, on: l.on, light: LIGHT[l.kind] }))
}
/** Each kind's light as the look takes it: its power (below 0: red) and the shape of its pool. */
const LIGHT = {
  tube: { power: 7.5 },
  bulb: { power: 7, pool: 'hall' },
  lantern: { power: 11, pool: 'street' },
  red: { power: -3 },
  glow: { power: 2.6 },
} as const

/** Whether something keeps the rain off a person's head: a roof or a floor over his eyes, not a glasshouse's ribs. */
export function underRoof(level: BreachLevel, b: Pick<BreachState, 'player'>): boolean {
  if (level.houses === undefined || !inArea(level, b.player.at)) return false
  const eye = yourEye(level, b.player).y
  return collidersIn(worldOf(level).set, { min: b.player.at, max: b.player.at }, (c) => c.band !== undefined && c.band.from >= eye - 0.2 && c.blocksSight)
    .some((c) => signedDistance(c.shape, b.player.at).distance <= 0)
}

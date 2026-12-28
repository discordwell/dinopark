/**
 * What of the night stands still, as the first-person screen draws it: the scenery the core lists, with the art's own forms in place of some of it.
 * Apart from the screen, so that tools/play/walls.ts holds the walls against the very picture a player has.
 */
import { landForms } from '../../assets/looks/brochure/land.ts'
import type { EntityView, SceneryView } from '../../contract/view.ts'
import { arrivalScenery } from '../scene/arrival.ts'
import { exhibitsAtNight } from '../scene/exhibits.ts'
import { penFloors } from '../scene/land.ts'
import { ownStills } from '../scene/ownGarden.ts'
import { walkNight } from '../scene/walkNight.ts'
import { groundOf, surfaceAt } from '../../core/land/ground.ts'
import { rested } from '../../core/land/rests.ts'
import { spoorStills } from './actors.ts'

/** How far a drift of the meadow reaches, metres. */
const DRIFT = 13
/** The ground's height round a place where it is level so far out, else null. */
function levelAt(over: (x: number, z: number) => number, at: { readonly x: number; readonly z: number }, reach: number): number | null {
  const y = over(at.x, at.z)
  for (const r of [0.5, 1]) for (let k = 0; k < 12; k++) if (Math.abs(over(at.x + reach * r * Math.cos((k * Math.PI) / 6), at.z + reach * r * Math.sin((k * Math.PI) / 6)) - y) > 0.22) return null
  return y
}

export function nightStills(scenery: SceneryView): readonly EntityView[] {
  // art/arrival: the way in stands beyond the south wall, seen over it; it is ground and wrecks, so no kerb runs along it.
  // art/left, art/crowd, art/land: the day's walk life and meadow, as the night leaves them (walkNight.ts).
  // art/land: the river's eight curved bank forms, the rest of the night's dressing as it is.
  // art/exhibits: each pen is its exhibit, each building stands on its court (exhibits.ts).
  // art/night-life: what the animals left at a broken bay of each loose pen (actors.ts).
  // Round nine: a banner beside a lit kiosk comes down (walkNight.ts).
  const { plan, life } = scenery
  const walk = plan?.meadow && life ? walkNight(plan.site, plan.meadow, scenery.entities, life) : { standing: scenery.entities, laid: [] }
  const pens = scenery.land === undefined ? scenery.pens : penFloors(scenery.land, scenery.pens)
  const on = scenery.land === undefined ? null : groundOf(scenery.land), over = (x: number, z: number): number => surfaceAt(on!, x, z)
  // A drift of the meadow is one piece, some ten metres to each side: on banks it was under the ground at one end and hung over a pen's floor at the other. On the land it lies where that is level.
  const laid = on === null ? walk.laid : walk.laid.flatMap((e) => { const y = levelAt(over, e.at, DRIFT); return y === null ? [] : [{ ...e, at: { ...e.at, y: e.at.y + y } }] })
  const stills = spoorStills([...riverForms(exhibitsAtNight(walk.standing, pens, scenery.own)), ...arrivalScenery(walk.standing), ...laid, ...ownStills(scenery.own, scenery.corners)], scenery.animals)
  // What lies at a broken bay is laid out from the fence's foot, which on the land is the top of a sunk pen's wall.
  return on === null ? stills : stills.map((e) => (e.key.startsWith('spoor:') ? rested(over, { ...e, at: { ...e.at, y: e.asset === 'prop.spoor' ? 0.03 : 0 } }) : e))
}

/** art/land at night: the water tiles take their bank forms (`landForms`), keeping their joined sides; nothing else changes. */
export function riverForms(entities: readonly EntityView[]): EntityView[] {
  const river = new Map(landForms(entities.filter((e) => e.asset === 'ground.water')).map((e) => [e.key, e]))
  return entities.map((e) => river.get(e.key) ?? e)
}

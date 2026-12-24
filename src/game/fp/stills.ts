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
import { spoorStills } from './actors.ts'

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
  return spoorStills([...riverForms(exhibitsAtNight(walk.standing, pens)), ...arrivalScenery(walk.standing), ...walk.laid, ...ownStills(scenery.own, scenery.corners)], scenery.animals)
}

/** art/land at night: the water tiles take their bank forms (`landForms`), keeping their joined sides; nothing else changes. */
export function riverForms(entities: readonly EntityView[]): EntityView[] {
  const river = new Map(landForms(entities.filter((e) => e.asset === 'ground.water')).map((e) => [e.key, e]))
  return entities.map((e) => river.get(e.key) ?? e)
}

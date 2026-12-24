/**
 * art/exhibits at night (docs/art/looks/brochure.md "Inside the fence", its "Breach" paragraphs): each pen
 * is the exhibit built by day. Where the scenery lays a pen's plain floor (`ground.pen`) and the seeded
 * pen scatter of the night's dressing (plants keyed `pen:<cell>:tree` and `pen:<cell>:<k>`), the pen's own
 * `exhibitPieces` stand instead, with the scenery inside it as its reservations; a loose pen keeps its
 * exhibit, empty, its gate open (the gate and fences are the scenery's own). Each building's walk square
 * (`pave:square:<cell>`) is its service court (`servicePad`). The same exhibits go on the map in your
 * hands, the day plan's meadow trees inside a pen giving way as the builder's plan does.
 */
import type { EntityView, SceneryView } from '../../contract/view.ts'
import { exhibitPieces, servicePad } from '../../assets/looks/brochure/index.ts'

const PEN_SCATTER = /^pen:\d+:(tree|\d+)$/
const MEADOW_TREE = /^terrain:\d+:tree:/

type Pens = NonNullable<SceneryView['pens']>

const inside = (pens: Pens, x: number, z: number): boolean => pens.some((p) => x >= p.x && x < p.x + p.span && z >= p.z && z < p.z + p.span)

/** The night's scenery with each pen's exhibit and each building's court. */
export function exhibitsAtNight(entities: readonly EntityView[], pens: Pens | undefined): readonly EntityView[] {
  if (!pens || pens.length === 0) return entities
  const kept = entities
    // Only what stands in a pen that has its exhibit: a sunk one's is not here, and its trees stay (till 2026-12-23 one level pen in a park took the trees out of all the others).
    .filter((e) => e.asset !== 'ground.pen' && !(e.asset.startsWith('plant.') && PEN_SCATTER.test(e.key) && inside(pens, e.at.x, e.at.z)))
    .map((e) => (e.key.startsWith('pave:square:') ? servicePad(e) : e))
  return [...kept, ...pens.flatMap((p) => exhibitPieces(p.species, p, p.pen, entities, p.look))]
}

/** The day plan for the map in your hands with each pen's exhibit, as the builder draws its plan. */
export function exhibitsOnPaper(entities: readonly EntityView[], pens: Pens | undefined): readonly EntityView[] {
  if (!pens || pens.length === 0) return entities
  const kept = entities.filter((e) => e.asset !== 'ground.pen' && !(MEADOW_TREE.test(e.key) && inside(pens, e.at.x, e.at.z)))
  return [...kept, ...pens.flatMap((p) => exhibitPieces(p.species, p, p.pen, entities))]
}

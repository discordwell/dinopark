/** Unit `park-screens`. Which entities the plan draws as still scenery and which it moves every frame. */
import type { EntityView } from '../../contract/view.ts'

/**
 * Still scenery has no clip: it is shared, instanced and shadowed once per change. Everything with a
 * clip (animals, a closed gate) is posed and its shadow moved every frame. So is what somebody carries, though it has none: till 2026-12-29 it stood, and while one of the six took his things to his animal
 * every way of the zoo and every shadow in it was laid again in every picture.
 */
export function splitStill(entities: readonly EntityView[]): { still: EntityView[]; moving: EntityView[] } {
  const still: EntityView[] = []
  const moving: EntityView[] = []
  for (const e of entities) (e.clip === null && !e.carried ? still : moving).push(e)
  return { still, moving }
}

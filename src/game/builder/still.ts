/** Unit `park-screens`. Which entities the plan draws as still scenery and which it moves every frame. */
import type { EntityView } from '../../contract/view.ts'

/**
 * Still scenery has no clip: it is shared, instanced and shadowed once per change. Everything with a
 * clip (animals, a closed gate) is posed and its shadow moved every frame.
 */
export function splitStill(entities: readonly EntityView[]): { still: EntityView[]; moving: EntityView[] } {
  const still: EntityView[] = []
  const moving: EntityView[] = []
  for (const e of entities) (e.clip === null ? still : moving).push(e)
  return { still, moving }
}

/**
 * Unit `park-screens`. The builder's view model: the site, everything placed as entities for the
 * top-down rig, the ghost under the cursor with its refusals, the walk and its moments, the
 * regulation overlay, the ratings panel with the two gaps to the next gate, the palette with the
 * risky acts' warnings (R2, r44).
 */
import type { BuildAct, GameEvent, OperationsAct, SeedAct } from '../../contract/game.ts'
import type { BuilderCursor, BuilderView } from '../../contract/view.ts'
import { todo } from '../todo.ts'

/** Operations between days shows the builder for r56's rebuild. */
export function builderView(state: SeedAct | BuildAct | OperationsAct, cursor: BuilderCursor, events: readonly GameEvent[]): BuilderView {
  return todo('park-screens: builderView')
}

/** Unit `breach-animals`. The actors and the headline when the breach starts. */
import type { Actor, HeadlineState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { todo } from '../../todo.ts'

/** Loose and held exhibit animals in their pens, three actors per pack at its cell (r81), feeding or hunting. */
export function spawnActors(level: BreachLevel): Actor[] {
  return todo('breach-animals: spawnActors')
}

/** In the bunker doorway, phase 'away', strike index 0. */
export function startHeadline(level: BreachLevel): HeadlineState {
  return todo('breach-animals: startHeadline')
}

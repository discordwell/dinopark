/** Unit `scripted`. A first-person player for the breach: follows the level's tour on the nav grid. */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { todo } from '../todo.ts'

/**
 * Walks `level.tour` with `findPath(levelNav(level), ...)`, shoots packs in range, throws a flare
 * at a strike, returns to a station when the next leg needs more rounds than it carries (section
 * 9's fix), holds use at relays, and chooses contain when offered at `skill` above 0.5.
 */
export function nextBreachInput(act: BreachAct, skill: number): FirstPersonInput {
  return todo('scripted: nextBreachInput')
}

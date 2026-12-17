/** Unit `ratings`. Demo day (r7): the card, then back to the seed act or on to Series A. */
import type { Advance, DemoDayAct } from '../../contract/game.ts'
import { todo } from '../todo.ts'

/** `continue`: passed pays Series A into park.rounds and starts the build act; failed returns to the seed act. */
export function advanceDemoDay(act: DemoDayAct, input: { readonly kind: 'continue' }): Advance {
  return todo('ratings: advanceDemoDay')
}

/** Unit `scripted`. A builder that plays the seed and build acts by commands, as a persona would. */
import type { BuildAct, BuilderInput, SeedAct } from '../../contract/game.ts'
import { todo } from '../todo.ts'
import type { PersonaPlan } from './personas.ts'

/**
 * The next input: place, walk into the pen, present, open. Pure: the same state gives the same
 * input. It reads only the state and the public functions (checkCommand, ratePark, walkCheck).
 */
export function nextBuilderInput(state: SeedAct | BuildAct, plan: PersonaPlan): BuilderInput {
  return todo('scripted: nextBuilderInput')
}

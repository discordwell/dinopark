/**
 * Unit `breach-animals`. One tick of every actor and the headline (r68 to r73, r81, r82, r88 to
 * r93, table 3.7): fodder notices, crouches and leaps; large animals hold territory, swing, charge
 * and rest; the headline walks the strike schedule, calls, hunts and gives up; flares lure.
 * Nothing attacks underground or inside a station.
 */
import type { AnimalTickInput, AnimalTickResult } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { todo } from '../../todo.ts'

export function stepAnimals(level: BreachLevel, input: AnimalTickInput): AnimalTickResult {
  return todo('breach-animals: stepAnimals')
}

/** Unit `breach-core`. R57, R59: where the park is lit at night. */
import type { Vec2 } from '../geom/vec2.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { cellOfWorld } from '../ids.ts'

/** R57, R59: whether `at` stands in a powered lamp's light: a walk or road cell whose relay is on. */
export function litAt(level: BreachLevel, relaysOn: readonly boolean[], at: Vec2): boolean {
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell !== null && level.relays.some((r) => relaysOn[r.id] === true && r.lamps.includes(cell))
}

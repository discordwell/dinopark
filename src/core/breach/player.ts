/** Unit `breach-core`. Walking (r74, r80): stances, sprint time, forest, collisions, tunnels, stations. */
import type { FirstPersonInput, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { todo } from '../todo.ts'

/** One tick of movement with `moveCircle` against `levelColliders(level)`. Returns the new player and the cells walked. */
export function movePlayer(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } {
  return todo('breach-core: movePlayer')
}

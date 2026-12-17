/** Unit `breach-core`. Rules 92 to 94: the ending card and the score line. */
import type { BreachAct, EndingCard } from '../../contract/game.ts'
import { todo } from '../todo.ts'

/** r94: 100% for contain, 35% for escape, less 10 points per death, never below 5%. */
export function sharePercent(ending: 'contain' | 'escape', deaths: number): number {
  return todo('breach-core: sharePercent')
}

export function endingCard(act: BreachAct): EndingCard {
  return todo('breach-core: endingCard')
}

/** Unit `shell`. The cards between acts: demo day, the IPO bell (with the bridge card's two gaps), the ending. */
import type { DemoDayAct, EndingAct, IpoAct } from '../../contract/game.ts'
import type { CardView } from '../../contract/view.ts'
import { todo } from '../todo.ts'

export function cardView(act: DemoDayAct | IpoAct | EndingAct): CardView {
  return todo('shell: cardView')
}

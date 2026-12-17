/** Unit `park-screens`. The console's view model (R9): a small live map, alarms with their options, teams. */
import type { GameEvent, OperationsAct } from '../../contract/game.ts'
import type { ConsoleView } from '../../contract/view.ts'
import { todo } from '../todo.ts'

export function consoleView(act: OperationsAct, events: readonly GameEvent[]): ConsoleView {
  return todo('park-screens: consoleView')
}

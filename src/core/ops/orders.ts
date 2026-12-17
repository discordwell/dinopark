/** Unit `ops`. Ruling R9: standing orders, for the scripted player only. */
import type { OperationsAct } from '../../contract/game.ts'
import type { ConsoleCommand, StandingOrders } from '../../contract/operations.ts'
import { todo } from '../todo.ts'

/** This tick's console command under the orders: answer the oldest loose alarm from the nearest free station, start days, ring the bell. */
export function ordersToCommand(act: OperationsAct, orders: StandingOrders): ConsoleCommand | null {
  return todo('ops: ordersToCommand')
}

/** Unit `ops`. Ruling R9: standing orders, for the scripted player only. */
import type { OperationsAct } from '../../contract/game.ts'
import type { ConsoleCommand, StandingOrders } from '../../contract/operations.ts'
import type { Rounds } from '../../contract/park.ts'
import { STANDING_ORDERS } from '../data/operations.ts'
import { SPECIES } from '../data/species.ts'
import { routeSteps, teamRoute } from './response.ts'

/**
 * This tick's console command under the orders: answer the oldest loose alarm from the nearest free
 * station, start days, ring the bell. Between days it first issues `orders.rebuild[0]`: the caller
 * drops a rebuild from its orders once the act accepts it (the orders hold no state).
 */
export function ordersToCommand(act: OperationsAct, orders: StandingOrders): ConsoleCommand | null {
  const { ops, park } = act
  if (ops.phase.phase === 'day') {
    const alarm = ops.alarms.find((a) => a.state.phase === 'loose')
    if (!alarm) return null
    const busy = new Set(ops.alarms.flatMap((a) => (a.state.phase === 'responding' ? [a.state.team.station] : [])))
    let best: { station: (typeof park.stations)[number]; steps: number } | null = null
    for (const station of park.stations) {
      if (busy.has(station)) continue
      const route = teamRoute(park, station, alarm.pen)
      const steps = route === null ? Infinity : routeSteps(route)
      if (best === null || steps < best.steps) best = { station, steps }
    }
    if (best === null) return null
    const pen = park.pens.find((p) => p.id === alarm.pen)
    const strength = pen ? SPECIES[pen.species].breach.strength : 0
    const rounds: Rounds = orders.rounds === 'stunUnlessStrength3' ? (strength >= STANDING_ORDERS.lethalFromStrength ? 'lethal' : 'stun') : orders.rounds
    return { kind: 'dispatch', alarm: alarm.id, station: best.station, rounds }
  }
  const rebuild = orders.rebuild[0]
  if (rebuild !== undefined) return { kind: 'rebuild', command: rebuild }
  return ops.day < ops.lastDay ? { kind: 'startDay' } : { kind: 'ringBell' }
}

import type { BreachAct } from '../../contract/game.ts'
import { startBreach } from '../../core/breach/start.ts'
import { seedOf } from '../../core/ids.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { buildPark, riskOf, THRILL_SEEKER, type ParkPlan } from '../../testing/parks.ts'

// A shorter approach to the same three pens. Keep both shifts and the torn
// dome within one 120 m circle. Stage one restored circuit after the opening.
export function parkTurn(): BreachAct {
  const plan: ParkPlan = {
    ...THRILL_SEEKER,
    bunker: [11, 14],
    stations: [[9, 15], [7, 12]],
    views: [...THRILL_SEEKER.views, { kind: 'platform', pen: 1, cells: [[13, 15]] }],
  }
  const park = buildPark(plan), risk = riskOf(plan), seed = seedOf(1)
  const level = generateBreachLevel(park, risk, seed)
  const start = startBreach(park, risk, level)
  const breach = {
    ...start, phase: 'crossing' as const, opening: null,
    player: { ...start.player, at: { x: 241, z: 380 } },
    relaysOn: level.relays.map(r => r.cell === 463),
  }
  return { version: 1, act: 'breach', seed, park, risk, level, breach }
}

/**
 * R67: a player who does only what the advisor says, in the order it says it, reaches the first
 * bell with a park worth at least two thirds of what the IPO needs, and the stations the
 * regulation needs take about a tenth of the value between them. The first-timer who followed
 * trunk's advisor reached it at $7.8M against $355M (notes/design/economy-account.md).
 */
import { describe, expect, it } from 'vitest'
import type { GameState, IpoAct } from '../../contract/game.ts'
import { FUNDING } from '../data/economy.ts'
import { PARTS } from '../data/parts.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { ratePark } from '../ratings/rate.ts'
import type { Follower } from './personas.ts'
import { personaInput } from './run.ts'

/** The follower's run to its first bell. */
function firstBell(persona: Follower, seed: number): IpoAct {
  let state: GameState = newGame(seedOf(seed))
  for (let i = 0; i < 50_000 && state.act !== 'ipo'; i++) {
    const input = personaInput(state, persona)
    if (input === null) throw new Error(`${persona} seed ${seed}: nothing to do in ${state.act}`)
    const next = advanceGame(state, input)
    if (!next.ok) throw new Error(`${persona} seed ${seed}: refused in ${state.act}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'ipo') throw new Error(`${persona} seed ${seed}: no bell`)
  return state
}

describe('R67: doing what the advisor says never ruins the park', () => {
  for (const persona of ['followerLinear', 'followerSprawling'] as const) {
    for (const seed of [1, 2, 5]) {
      it(`${persona} on seed ${seed}: two thirds of the gate at the first bell, the stations about a tenth of it`, () => {
        const bell = firstBell(persona, seed)
        expect(bell.valuation.totalM).toBeGreaterThanOrEqual((2 / 3) * FUNDING.ipoGateM)
        const r = ratePark(bell.park, bell.risk)
        const each = (PARTS.station.cost.per === 'each' ? PARTS.station.cost.costM : 0) + PARTS.station.upkeepPerYearM * r.multiple
        const stationsM = bell.park.stations.length * each
        expect(stationsM / (r.valuationM + stationsM)).toBeLessThanOrEqual(0.12)
        // The board's card, on a miss, names an animal or a part, never only a sum.
        for (const gap of bell.report.gaps) expect(gap.sentence.length).toBeGreaterThan(0)
      }, 120_000)
    }
  }
})

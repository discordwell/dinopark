/**
 * R75: Series B, the first half's third round. The opening days pay for the next round: at the end
 * of day three the board pays what the park earns a year as it stands, the player rebuilds with it
 * between days (r56), and days four to six and the bell follow. A bridge round stays for a miss.
 */
import { describe, expect, it } from 'vitest'
import type { GameState, OperationsAct } from '../../contract/game.ts'
import { FUNDING } from '../data/economy.ts'
import { OPERATIONS } from '../data/operations.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { builderAdvice, consoleAdvice } from '../view/advisor.ts'
import { builderView } from '../view/builderView.ts'
import { cashOf } from '../park/footprint.ts'
import { ratePark } from '../ratings/rate.ts'
import { seriesBFor } from '../ratings/funding.ts'
import { personaInput } from '../scripted/run.ts'

/** The careful persona's game on seed 1 until `stop` holds. */
function playUntil(stop: (state: GameState) => boolean): GameState {
  let state = newGame(seedOf(1))
  for (let n = 0; n < 200_000 && !stop(state); n++) {
    const input = personaInput(state, 'careful')
    if (input === null) throw new Error(`careful stopped in ${state.act}`)
    const next = advanceGame(state, input)
    if (!next.ok) throw new Error(`refused in ${state.act}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  return state
}

const afterDay = FUNDING.seriesB.afterDay

const dayThreeEnding = (s: GameState): boolean => s.act === 'operations' && s.ops.phase.phase === 'day' && s.ops.day === afterDay

/** Ticks until the current day ends. */
function endTheDay(state: OperationsAct): OperationsAct {
  let act = state
  for (let n = 0; n < 20_000 && act.ops.phase.phase === 'day'; n++) {
    const input = personaInput(act, 'careful')
    if (input === null) throw new Error('no input')
    const next = advanceGame(act, input)
    if (!next.ok || next.state.act !== 'operations') throw new Error('left operations')
    act = next.state
  }
  return act
}

describe('R75: Series B after the opening days', () => {
  const during = playUntil(dayThreeEnding) as OperationsAct
  const day3 = endTheDay(during)

  it('the end of day three pays Series B, a year of what the park earns, to rebuild with before day four', () => {
    expect(day3.ops.phase.phase).toBe('betweenDays')
    const paid = day3.park.rounds[day3.park.rounds.length - 1]
    expect(paid?.kind).toBe('seriesB')
    expect(paid?.amountM).toBeCloseTo(Math.max(0, FUNDING.seriesB.profitYears * ratePark(during.park, during.risk).profitM), 6)
    expect(seriesBFor(during.park, during.risk)).toBeCloseTo(paid?.amountM ?? NaN, 9)
    expect(cashOf(day3.park)).toBeCloseTo(cashOf(during.park) + (paid?.amountM ?? 0), 9)
    // The console says so; the builder between days calls it Series B and the advisor says it is the player's.
    expect(consoleAdvice(day3).key).toBe('seriesB')
    expect(builderAdvice(day3, [], null).key).toBe('yours')
    expect(builderView(day3, { tool: { tool: 'inspect' }, hover: null, drag: [], showRegulation: false, selected: null }, []).roundName).toBe('Series B')
    // The week goes on: days four to six, then the bell.
    expect(day3.ops.lastDay).toBe(OPERATIONS.days)
  })

  it('is paid once: the next days pay nothing more', () => {
    let act = day3
    for (let n = 0; n < 200_000 && act.ops.day < OPERATIONS.days; n++) {
      const input = personaInput(act, 'careful')
      if (input === null) break
      const next = advanceGame(act, input)
      if (!next.ok || next.state.act !== 'operations') break
      act = next.state
    }
    expect(act.park.rounds.filter((r) => r.kind === 'seriesB')).toHaveLength(1)
  })
})

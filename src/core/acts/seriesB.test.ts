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
import { ipoShare, ipoValueM, seriesBFor } from '../ratings/funding.ts'
import { VALUE_CAUSES } from '../data/economy.ts'
import { consoleView } from '../view/consoleView.ts'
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

describe("R93: one event, one number (the builder's 03:10Z find: the board paid $35.6M and the value moved +$31.4M)", () => {
  const played = endTheDay(playUntil(dayThreeEnding) as OperationsAct)
  // The case the builder saw: the week's siren hurt guests at a viewing point and the animal was shot.
  const record = played.park.operations ?? { events: [], bridgeRounds: 0 as const }
  const view0 = played.park.views[0]?.id ?? null
  const pen = played.park.pens[0]
  const team = played.park.stations[0]
  const events = pen && team ? [...record.events, { day: 1, pen: pen.id, team, rounds: 'lethal' as const, pathCells: 5, incident: view0, injured: null }] : []
  const day3: OperationsAct = { ...played, park: { ...played.park, operations: { ...record, events } } }
  const paid = day3.park.rounds.find((r) => r.kind === 'seriesB')
  const unpaid = { ...day3.park, rounds: day3.park.rounds.filter((r) => r.kind !== 'seriesB') }

  it("the value moves by exactly the board's money, with the week's incidents, the drill and the seat in it", () => {
    expect(events.length).toBeGreaterThan(0)
    expect(view0).not.toBeNull()
    expect(ipoShare(day3.park, day3.risk)).not.toBeCloseTo(1, 3)
    expect(ipoValueM(day3.park, day3.risk) - ipoValueM(unpaid, day3.risk)).toBeCloseTo(paid?.amountM ?? NaN, 9)
  })

  it("the console carries that one number: Series B's card, its line and its move of the value", () => {
    const view = consoleView(day3, [])
    const move = view.moves.find((m) => m.word === VALUE_CAUSES.seriesB)
    expect(view.seriesB?.amountM).toBe(paid?.amountM)
    expect(move?.deltaM).toBe(paid?.amountM)
    expect(view.seriesB?.line).toContain(`$${(paid?.amountM ?? 0).toFixed(1)}M`)
  })
})

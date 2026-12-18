/**
 * R76: one ruler for the gauge, the hand and the advisor. Found by the third stranger's play and the
 * builder lane's hand play on trunk 6a0c84f: the builder's bar said $410.1M with "That's an IPO
 * number" and one click on "Open the park" later it said $352.7M, because the gauge counted the
 * drill and the seat by the headline only once the park had run; the advisor said "That's an IPO
 * number" at $313.8M of $355M (its Series A aim is two thirds of the gate); a deck that raised the
 * value was labelled "too scary" and moving in by the headline "price".
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState, OperationsAct } from '../../contract/game.ts'
import { STEP_LINES } from '../data/advisor.ts'
import { FUNDING } from '../data/economy.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { advisorLine } from '../scripted/followerBot.ts'
import type { Persona } from '../scripted/personas.ts'
import { personaInput } from '../scripted/run.ts'
import { ipoValueM } from './funding.ts'
import { shownValue } from './shown.ts'
import { valueChange } from './valueChange.ts'

/** Each Series A state the persona passes through, and the operations act its opening click makes. */
function toOpening(persona: Persona, seed: number): { readonly builds: BuildAct[]; readonly opened: OperationsAct; readonly last: BuildAct } {
  let state: GameState = newGame(seedOf(seed))
  const builds: BuildAct[] = []
  for (let i = 0; i < 20_000; i++) {
    const input = personaInput(state, persona)
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    if (state.act === 'build') builds.push(state)
    if (state.act === 'build' && next.state.act === 'operations') return { builds, opened: next.state, last: state }
    state = next.state
  }
  throw new Error(`${persona} ${seed}: never opened`)
}

const SLOW = 120_000

describe('R76: one ruler for the gauge, the hand and the advisor', () => {
  for (const [persona, seed] of [['followerLinear', 1], ['careful', 3], ['thrillSeeker', 1]] as const) {
    it(`${persona} on seed ${seed}: the value shown does not move when the park opens`, () => {
      const { last, opened } = toOpening(persona, seed)
      expect(shownValue(opened.park, opened.risk).valueM).toBeCloseTo(shownValue(last.park, last.risk).valueM, 6)
    }, SLOW)
  }

  it('the advisor calls it an IPO number only at the gate or over it', () => {
    const { builds } = toOpening('followerLinear', 1)
    let early = 0
    for (const state of builds) {
      const line = advisorLine(state)
      if (line.text === STEP_LINES.open) expect(ipoValueM(state.park, state.risk)).toBeGreaterThanOrEqual(FUNDING.ipoGateM)
      if (line.text === STEP_LINES.openEarly) early++
    }
    // The follower stops at the advisor's two-thirds aim, under the gate, and hears the early line.
    expect(early).toBeGreaterThan(0)
  }, SLOW)

  it('a move that raises the value is never labelled too scary or too tame, and a seat is not a price', () => {
    for (const [persona, seed] of [['thrillSeeker', 1], ['careful', 3]] as const) {
      const { builds } = toOpening(persona, seed)
      for (let i = 0; i + 1 < builds.length; i++) {
        const now = builds[i] as BuildAct
        const input = personaInput(now, persona)
        if (input?.act !== 'build' || input.input.kind !== 'command') continue
        const next = builds[i + 1] as BuildAct
        const change = valueChange(now.park, now.risk, input.input.command, next.park, next.risk)
        if (change.deltaM > 0) expect(['tooScary', 'tooTame']).not.toContain(change.cause)
        if (input.input.command.kind === 'occupy') expect(change.cause).not.toBe('price')
      }
    }
  }, SLOW)
})

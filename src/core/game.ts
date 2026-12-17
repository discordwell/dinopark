/**
 * The run's one entry point. `advanceGame` routes an input to its act's advance function and
 * refuses an input for another act; `legalInputs` routes to each act's list. Written with the
 * contract; the acts' own files hold the rules.
 */
import { IDLE_INPUT } from '../contract/breach.ts'
import type { Advance, GameInput, GameState, LegalInputs } from '../contract/game.ts'
import type { Seed } from '../contract/ids.ts'
import { advanceBreach } from './acts/breach.ts'
import { advanceBuild, legalBuildInputs } from './acts/build.ts'
import { advanceDemoDay } from './acts/demoDay.ts'
import { advanceIpo } from './acts/ipo.ts'
import { advanceOperations, legalOperationsInputs } from './acts/operations.ts'
import { advanceSeed, legalSeedInputs, startSeedAct } from './acts/seed.ts'

export const newGame = (seed: Seed): GameState => startSeedAct(seed)

export function advanceGame(state: GameState, input: GameInput): Advance {
  if (state.act === 'ending') return { ok: false, state, refusal: { code: 'ended' } }
  if (input.act !== state.act) return { ok: false, state, refusal: { code: 'wrongAct', expected: state.act, got: input.act } }
  switch (input.act) {
    case 'seed':
      return advanceSeed(state as Extract<GameState, { act: 'seed' }>, input.input)
    case 'demoDay':
      return advanceDemoDay(state as Extract<GameState, { act: 'demoDay' }>, input.input)
    case 'build':
      return advanceBuild(state as Extract<GameState, { act: 'build' }>, input.input)
    case 'operations':
      return advanceOperations(state as Extract<GameState, { act: 'operations' }>, input.input)
    case 'ipo':
      return advanceIpo(state as Extract<GameState, { act: 'ipo' }>, input.input)
    case 'breach':
      return advanceBreach(state as Extract<GameState, { act: 'breach' }>, input.input)
  }
}

/** Some inputs the current act accepts; empty only when the run has ended. */
export function legalInputs(state: GameState): LegalInputs {
  const inputs = ((): GameInput[] => {
    switch (state.act) {
      case 'seed':
        return legalSeedInputs(state)
      case 'demoDay':
        return [{ act: 'demoDay', input: { kind: 'continue' } }]
      case 'build':
        return legalBuildInputs(state)
      case 'operations':
        return legalOperationsInputs(state)
      case 'ipo':
        return [{ act: 'ipo', input: { kind: 'continue' } }]
      case 'breach':
        return [{ act: 'breach', input: IDLE_INPUT }]
      case 'ending':
        return []
    }
  })()
  const [first, ...rest] = inputs
  return first ? { ended: false, inputs: [first, ...rest] } : { ended: true }
}

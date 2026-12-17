/**
 * Round one's finding: on seeds 19 and 54 the three plan personas could not build in the seed act.
 * The first place it went wrong is the layout search: section 8's parks were only moved east or
 * west (and mirrored), so a river across the plan's rows (seed 19) or a visitor center against the
 * east edge (seed 54) left no place for any of them. The search now also moves a park a few rows
 * north or south, its walk still joined to the visitor center.
 */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../contract/game.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { layoutOf } from './builderBot.ts'
import { PERSONA_PLANS, type PlanPersona } from './personas.ts'
import { personaInput } from './run.ts'

describe('the plan personas build on every site', () => {
  for (const seed of [19, 54]) {
    for (const persona of Object.keys(PERSONA_PLANS) as PlanPersona[]) {
      it(`${persona} on seed ${seed} lays a park and opens it`, () => {
        const plan = PERSONA_PLANS[persona]
        const site = newGame(seedOf(seed)).park
        expect([plan.park, ...plan.fallbackParks].some((p) => layoutOf(site, p) !== null)).toBe(true)
        let state: GameState = newGame(seedOf(seed))
        for (let i = 0; i < 5_000 && state.act !== 'operations'; i++) {
          const input = personaInput(state, persona)
          if (input === null) break
          const next = advanceGame(state, input)
          if (!next.ok) break
          state = next.state
        }
        expect(state.act).toBe('operations')
      }, 60_000)
    }
  }
})

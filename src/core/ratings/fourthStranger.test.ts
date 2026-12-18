/**
 * The first half's fourth stranger (docs/play/fourth-half on lane/proof2, trunk 93b3a13): a
 * dilophosaurus demo, then the advisor's raptor and diplodocus. Replayed by the scripted first-timer
 * on the same choices: the pens are numbered 01, 02, 03 (they read 01, 03, 06), the advisor's
 * raptor gains in the hand once seen (it read -$13.0M), and no click moves the value without a cause
 * that is its own (the strongpoint showed -$40M as its $6M "price").
 */
import { describe, expect, it } from 'vitest'
import type { BuilderCommand } from '../../contract/builder.ts'
import type { GameState } from '../../contract/game.ts'
import type { ValueChange } from '../../contract/ratings.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { applyCommand } from '../park/commands.ts'
import { nextFirstTimerInput } from '../scripted/firstTimerBot.ts'
import { penNumber } from '../view/builderView.ts'
import { valueChange } from './valueChange.ts'

interface Step {
  readonly command: BuilderCommand
  readonly hand: ValueChange
  readonly priceM: number
}

function play(): { readonly steps: readonly Step[]; readonly final: GameState } {
  const plan = { shape: 'linear', demo: 'dilophosaurus' } as const
  let state: GameState = newGame(seedOf(1))
  const steps: Step[] = []
  for (let n = 0; n < 2_000 && state.act !== 'operations'; n++) {
    if (state.act === 'demoDay') {
      const next = advanceGame(state, { act: 'demoDay', input: { kind: 'continue' } })
      if (!next.ok) throw new Error('demo day refused')
      state = next.state
      continue
    }
    if (state.act !== 'seed' && state.act !== 'build') throw new Error(`stopped in ${state.act}`)
    const input = nextFirstTimerInput(state, plan)
    if (input === null || input.kind !== 'command') throw new Error('the first-timer stopped')
    const round = state.act === 'seed' ? 'seed' : state.round
    if (round !== 'seed') {
      const applied = applyCommand(state.park, state.risk, input.command, round)
      if ('park' in applied) steps.push({ command: input.command, hand: valueChange(state.park, state.risk, input.command, applied.park, applied.risk), priceM: applied.park.spentM - state.park.spentM })
    }
    const next = advanceGame(state, state.act === 'seed' ? { act: 'seed', input } : { act: 'build', input })
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  return { steps, final: state }
}

describe('the fourth stranger\'s first half, replayed', () => {
  const { steps, final } = play()

  it('pens are numbered 01, 02, 03 in the order placed', () => {
    if (!('park' in final)) throw new Error('no park')
    expect(final.park.pens.map((p) => penNumber(p.id))).toEqual(final.park.pens.map((_, i) => i + 1))
  })

  it('the advisor\'s raptor shows a gain once seen', () => {
    const raptor = steps.find((s) => s.command.kind === 'placePen' && s.command.species === 'velociraptor')
    expect(raptor?.hand.seenDeltaM).toBeGreaterThan(0)
  })

  it('a building that costs more value than its price names why: the drill, not the price', () => {
    for (const s of steps.filter((x) => x.command.kind === 'placeBuilding' && x.hand.deltaM < -x.priceM - 0.5)) expect(s.hand.cause).not.toBe('price')
  })
})

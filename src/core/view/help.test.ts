/** Every screen of a whole run says what to do next once: the help line, or the advisor where it speaks (R35, R36). */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../../contract/game.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { scriptedInput } from '../scripted/run.ts'
import { helpLine } from './help.ts'
import { IDLE_UI, viewOf } from './screen.ts'

/**
 * The thrill-seeker's whole run on seed 1 as its inputs, chosen once and shared by the tests below:
 * choosing an input costs far more than applying it, so each test replays the inputs instead.
 */
let thrillSeekerInputs: readonly GameInput[] | null = null
function* thrillSeekerRun(): Generator<GameState> {
  if (thrillSeekerInputs === null) {
    const inputs: GameInput[] = []
    let state: GameState = newGame(seedOf(1))
    for (let i = 0; i < 200_000 && state.act !== 'ending'; i++) {
      const input = scriptedInput(state, 'thrillSeeker')
      const result = advanceGame(state, input)
      if (!result.ok) throw new Error(`the scripted run was refused in ${state.act}`)
      inputs.push(input)
      state = result.state
    }
    thrillSeekerInputs = inputs
  }
  let state: GameState = newGame(seedOf(1))
  yield state
  for (const input of thrillSeekerInputs) {
    const result = advanceGame(state, input)
    if (!result.ok) throw new Error(`the replayed run was refused in ${state.act}`)
    state = result.state
    yield state
  }
}

describe('helpLine', () => {
  it('R34: a new game opens with the visitor center and the lab built and one instruction, to pick the demo\'s animal', () => {
    const state = newGame(seedOf(1))
    expect([state.park.visitorCenter, state.park.lab].every((c) => c !== null)).toBe(true)
    const view = viewOf(state, IDLE_UI, [])
    expect(view.screen === 'builder' ? view.view.advice.key : null).toBe('demoPen')
    expect(helpLine(state, IDLE_UI)).toBe('')
  })

  it('r1, R35: every act of a scripted run says one next step, never two at once', () => {
    let state: GameState = newGame(seedOf(1))
    const seen = new Set<string>()
    const breachLines: string[] = []
    let last = ''
    let i = 0
    for (state of thrillSeekerRun()) {
      if (state.act === 'ending') break
      const line = helpLine(state, IDLE_UI)
      // A whole view every step of the operations days costs a minute; look at every step where the
      // act or the help line changes, and every 16th step between.
      const moment = `${state.act} ${line}`
      const sixteenth = i++ % 16 === 0
      const look = moment !== last || sixteenth
      last = moment
      if (!look) continue
      const view = viewOf(state, IDLE_UI, [])
      const advice = view.screen === 'builder' || view.screen === 'console' ? view.view.advice.text : ''
      const card = view.screen === 'card'
      // Exactly one of: the help line, the advisor, a card's own button. The opening (R41) says at
      // most one, and nothing where the scene itself shows the way (2026-12-17: its first seconds need no words).
      // The breach after it says what the world cannot, so it may say nothing too (R35, R57: a relay is
      // found by its light), and only briefly.
      const said = [line.length > 5, advice.length > 10, card].filter(Boolean)
      if (state.act === 'breach') {
        expect(said.length).toBeLessThanOrEqual(1)
        if (state.breach.opening === null) breachLines.push(line)
      } else expect(said).toHaveLength(1)
      seen.add(state.act)
    }
    seen.add(state.act)
    expect(helpLine(state, IDLE_UI)).toMatch(/Play again/)
    expect([...seen]).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
    // The owner: "There's way too much text." In the breach, a short line, and none for most of it.
    expect(Math.max(...breachLines.map((l) => l.length))).toBeLessThanOrEqual(60)
    expect(breachLines.filter((l) => l === '').length).toBeGreaterThan(breachLines.length / 2)
  }, 180_000)

  it('on a touch screen, names the touch controls, never W A S D, the mouse or a key', () => {
    const lines = new Set<string>()
    for (const state of thrillSeekerRun()) if (state.act === 'breach') lines.add(helpLine(state, IDLE_UI, 'touch'))
    expect(lines.size).toBeGreaterThanOrEqual(3)
    for (const line of lines) expect(line).not.toMatch(/W A S D|mouse|click|hold [EM]\b|\(F\)|Press [12]/)
    // The opening names the left thumb only where a touch player is stuck (src/core/view/opening.test.ts);
    // the scripted player never is, so here the touch controls are named by the later lines.
    expect([...lines].join(' ')).toMatch(/[Hh]old Use/)
  }, 180_000)
})

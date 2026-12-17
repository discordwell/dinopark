/** The first-run help line: a next step on every screen of a whole run, and the regulation's sentence as the owner wrote it. */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../contract/game.ts'
import { REGULATION } from '../data/regulation.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { scriptedInput } from '../scripted/run.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { helpLine } from './help.ts'
import { IDLE_UI } from './screen.ts'

describe('helpLine', () => {
  it('R34: starts the seed act with the visitor center and the lab built and the first choice to make', () => {
    expect(helpLine(newGame(seedOf(1)), IDLE_UI)).toBe('Your visitor center and lab are built. Pick a starter pen (gallimimus, stegosaurus or dilophosaurus) and click open ground: this is your demo.')
  })

  it('r1: says one sentence in every act of a scripted run', () => {
    let state: GameState = newGame(seedOf(1))
    const seen = new Set<string>()
    for (let i = 0; i < 200_000 && state.act !== 'ending'; i++) {
      const line = helpLine(state, IDLE_UI)
      expect(line.length).toBeGreaterThan(10)
      seen.add(state.act)
      const result = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
      if (result.ok) state = result.state
    }
    seen.add(state.act)
    expect(helpLine(state, IDLE_UI)).toMatch(/Play again/)
    expect([...seen]).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
  }, 60_000)

  it('on a touch screen, names the touch controls, never W A S D, the mouse or a key', () => {
    let state: GameState = newGame(seedOf(1))
    const lines = new Set<string>()
    for (let i = 0; i < 200_000 && state.act !== 'ending'; i++) {
      if (state.act === 'breach') lines.add(helpLine(state, IDLE_UI, 'touch'))
      const result = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
      if (result.ok) state = result.state
    }
    expect(lines.size).toBeGreaterThanOrEqual(3)
    for (const line of lines) expect(line).not.toMatch(/W A S D|mouse|click|hold [EM]\b|\(F\)|Press [12]/)
    expect([...lines].join(' ')).toMatch(/left thumb/)
  }, 60_000)

  it('r36, R10: a park short of stations is told the regulation in the owner\'s words', () => {
    const park = { ...buildPark(PLANS.THRILL_SEEKER), stations: [] }
    const state: GameState = { version: 1, act: 'build', seed: seedOf(1), park, risk: riskOf(PLANS.THRILL_SEEKER), round: 'seriesA' }
    expect(helpLine(state, IDLE_UI).startsWith(REGULATION.sentence)).toBe(true)
  })
})

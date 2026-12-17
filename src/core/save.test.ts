/** The save: a decoded save is the state that was saved and plays on to the same ending; anything else is refused, never thrown. */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../contract/game.ts'
import * as RULES from './data/rules.ts'
import { advanceGame, newGame } from './game.ts'
import { seedOf } from './ids.ts'
import { decodeSave, encodeSave, rulesStamp, SAVE_EVENTS, SAVE_FORMAT, SAVE_RULES, whereSaved, worthKeeping, type LiveGame } from './save.ts'
import { PERSONAS } from './scripted/personas.ts'
import { personaInput, runToEnd } from './scripted/run.ts'

const SEED = seedOf(20261217)
/** The browser saves after a discrete input and at SAVE_EVENTS; the test also saves every 499th input, mid-day and mid-breach. */
const discrete = (input: GameInput): boolean => input.act === 'demoDay' || input.act === 'ipo' || ((input.act === 'seed' || input.act === 'build') && input.input.kind === 'command')

describe('a save', () => {
  it('is the state that was saved, and plays on to the same ending, from every save point of whole runs of all three personas', () => {
    for (const persona of PERSONAS) {
      const unbroken = runToEnd({ seed: SEED, persona, maxInputs: 400_000 })
      expect(unbroken.ended).toBe(true)

      let state: GameState = newGame(SEED)
      const savedIn = new Set<string>()
      for (let i = 0; state.act !== 'ending' && i < 400_000; i++) {
        const input = personaInput(state, persona)
        if (!input) throw new Error(`${persona}: no input in ${state.act}`)
        const next = advanceGame(state, input)
        if (!next.ok) throw new Error(`${persona}: refused in ${state.act}`)
        state = next.state
        if (state.act === 'ending' || !(discrete(input) || next.events.some((e) => SAVE_EVENTS.has(e.kind)) || i % 499 === 0)) continue
        const loaded = decodeSave(encodeSave(state, i))
        if (!loaded.ok) throw new Error(`${persona}: a save in ${state.act} was refused: ${loaded.reason}`)
        // Strict: -0, NaN, undefined against missing, a Map or a typed array would each differ here.
        expect(loaded.game).toStrictEqual(state)
        expect(loaded.savedAt).toBe(i)
        savedIn.add(state.act === 'breach' ? `breach:${state.breach.phase}` : state.act)
        state = loaded.game
      }
      expect(JSON.stringify(state), persona).toBe(JSON.stringify(unbroken.final))
      expect([...savedIn].sort(), persona).toEqual(expect.arrayContaining(['build', 'demoDay', 'ipo', 'operations', 'seed', 'breach:crossing']))
    }
  }, 120_000)

  it('is a few kilobytes before the breach and under 100 kB in it, far inside localStorage\'s 5 MB', () => {
    let state: GameState = newGame(SEED)
    const most: Partial<Record<GameState['act'], number>> = {}
    for (let i = 0; state.act !== 'ending'; i++) {
      const next = advanceGame(state, personaInput(state, 'thrillSeeker')!)
      const changed = next.state.act !== state.act
      state = next.state
      if (state.act !== 'ending' && (changed || i % 499 === 0)) most[state.act] = Math.max(most[state.act] ?? 0, encodeSave(state, 0).length)
    }
    expect(most.ipo).toBeLessThan(20_000)
    expect(most.breach).toBeLessThan(100_000)
  }, 60_000)
})

describe('decodeSave refuses, and never throws', () => {
  const game = newGame(SEED) as LiveGame
  const text = encodeSave(game, 0)
  const tamper = (change: (file: Record<string, unknown>) => void): string => {
    const file = JSON.parse(text) as Record<string, unknown>
    change(file)
    return JSON.stringify(file)
  }

  it.each([
    ['text that is not JSON', 'not a save', 'unreadable'],
    ['a save cut short', text.slice(0, text.length / 2), 'unreadable'],
    ['JSON that is not a save', '[1, 2, 3]', 'unreadable'],
    ['a save of another format', tamper((f) => (f.format = SAVE_FORMAT + 1)), 'otherFormat'],
    ['a save from other rules', tamper((f) => (f.rules = 'older rules')), 'otherRules'],
    ['an ended run', tamper((f) => (f.state = { ...game, act: 'ending' })), 'broken'],
    ['a state this build cannot play', tamper((f) => (f.state = { ...game, park: null })), 'broken'],
  ])('%s', (_what, saved, reason) => {
    expect(decodeSave(saved)).toEqual({ ok: false, reason })
  })

  it('reads its own save', () => {
    expect(decodeSave(text)).toEqual({ ok: true, game, savedAt: 0 })
  })

  it('stamps the rules with every number in their tables, so one changed number refuses an older save', () => {
    expect(rulesStamp({ ...RULES })).toBe(SAVE_RULES)
    expect(rulesStamp({ ...RULES, AMMO: { ...RULES.AMMO, startRounds: RULES.AMMO.startRounds + 1 } })).not.toBe(SAVE_RULES)
  })
})

describe('worthKeeping', () => {
  it('R34: a new run is not kept until its first pen, though the game has built the visitor center and the lab', () => {
    const fresh = newGame(SEED)
    expect(worthKeeping(fresh)).toBe(false)
    let state: GameState = fresh
    while (state.act === 'seed' && state.park.pens.length === 0) state = advanceGame(state, personaInput(state, 'careful')!).state
    expect(worthKeeping(state)).toBe(true)
  })
})

describe('whereSaved', () => {
  it('names the act, the day and the valuation, or the relays on', () => {
    let state: GameState = newGame(SEED)
    const lines = new Map<string, string>()
    for (let i = 0; state.act !== 'ending'; i++) {
      if (!lines.has(state.act)) lines.set(state.act, whereSaved(state))
      if (state.act === 'operations' && state.ops.day === 3 && !lines.has('day3')) lines.set('day3', whereSaved(state))
      state = advanceGame(state, personaInput(state, 'thrillSeeker')!).state
    }
    expect(lines.get('seed')).toMatch(/^The seed round/)
    expect(lines.get('build')).toMatch(/^Series A, building the park\. Valued at \$\d+M\.$/)
    expect(lines.get('day3')).toMatch(/^Operations, day 3 of 6 (under way|done)\. Valued at \$\d+M\.$/)
    expect(lines.get('ipo')).toMatch(/^The IPO: valued at \$[\d.]+[MB]\.$/)
    expect(lines.get('breach')).toMatch(/^The breach: 0 of \d+ relays on\.$/)
  }, 60_000)
})

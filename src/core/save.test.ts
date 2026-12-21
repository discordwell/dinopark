/**
 * The save: a decoded save is the state that was saved and plays on to the same ending, but for a night
 * under way, which comes back at the door, whole (05 step 4); anything else is refused, never thrown.
 */
import { describe, expect, it } from 'vitest'
import type { GameInput, GameState } from '../contract/game.ts'
import * as RULES from './data/rules.ts'
import { advanceGame, newGame } from './game.ts'
import { memberId, seedOf } from './ids.ts'
import { decodeSave, encodeSave, rulesStamp, SAVE_EVENTS, SAVE_FORMAT, SAVE_RULES, whereSaved, worthKeeping, type LiveGame } from './save.ts'
import { PERSONAS, type Persona } from './scripted/personas.ts'
import { personaInput } from './scripted/run.ts'
import { startBreach } from './breach/start.ts'
import { atTheDoorAgain } from './breach/hits.ts'
import { corridorLevel } from '../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../testing/parks.ts'

const SEED = seedOf(20261217)
/** The browser saves after a discrete input and at SAVE_EVENTS; the test also saves every 499th input, mid-day and mid-breach. */
const discrete = (input: GameInput): boolean => input.act === 'demoDay' || input.act === 'ipo' || ((input.act === 'seed' || input.act === 'build') && input.input.kind === 'command')

/**
 * A persona's whole run on SEED: the inputs it chose and where they ended. Chosen once and shared by
 * the tests below, which replay the inputs: choosing an input costs far more than applying it.
 */
const runs = new Map<Persona, { readonly inputs: readonly GameInput[]; readonly final: GameState }>()
function runOf(persona: Persona): { readonly inputs: readonly GameInput[]; readonly final: GameState } {
  const known = runs.get(persona)
  if (known) return known
  const inputs: GameInput[] = []
  let state: GameState = newGame(SEED)
  while (state.act !== 'ending' && inputs.length < 400_000) {
    const input = personaInput(state, persona)
    if (!input) throw new Error(`${persona}: no input in ${state.act}`)
    const next = advanceGame(state, input)
    if (!next.ok) throw new Error(`${persona}: refused in ${state.act}`)
    inputs.push(input)
    state = next.state
  }
  if (state.act !== 'ending') throw new Error(`${persona}: no ending in 400000 inputs`)
  const run = { inputs, final: state }
  runs.set(persona, run)
  return run
}

/** Every state of the thrill-seeker's run after the first, in order, with the input that made it. */
function* thrillSeekerStates(): Generator<{ readonly state: GameState; readonly i: number }> {
  let state: GameState = newGame(SEED)
  for (const [i, input] of runOf('thrillSeeker').inputs.entries()) {
    state = advanceGame(state, input).state
    yield { state, i }
  }
}

describe('a save', () => {
  // Found by play (R75's larger parks): a level's spawn yaw facing straight down an axis is -0, which JSON wrote as 0.
  it('keeps -0 as -0', () => {
    const game = newGame(SEED)
    if (game.act !== 'seed') throw new Error('a new game starts in the seed act')
    const state: LiveGame = { ...game, park: { ...game.park, spentM: -0 } }
    const loaded = decodeSave(encodeSave(state, 0))
    expect(loaded.ok && Object.is(loaded.game.act === 'seed' ? loaded.game.park.spentM : NaN, -0)).toBe(true)
  })

  // Asked by actors (2026-12-18 05:20Z): where a member fell rides the save, so the body stays put after a reload of the page.
  it('keeps where a member fell', () => {
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const level = corridorLevel()
    const breach = { version: 1, seed: SEED, act: 'breach', park, risk, level, breach: startBreach(park, risk, level) } as const
    const fell = { at: { x: 12.25, z: -3.5 }, yaw: -0 }
    const hit = { tick: breach.breach.tick, cause: { kind: 'headline' as const }, takenBy: memberId(0), died: true, fell }
    const state: LiveGame = { ...breach, breach: { ...breach.breach, hits: [hit] } }
    const loaded = decodeSave(encodeSave(state, 0))
    if (!loaded.ok || loaded.game.act !== 'breach') throw new Error('not loaded')
    expect(loaded.game.breach.hits).toEqual([hit])
    expect(Object.is(loaded.game.breach.hits[0]?.fell?.yaw, -0)).toBe(true)
  })

  // 05 step 4 (round twelve): the night has no saves. A night saved under way loads as it would begin
  // again at the door, whole; the run is checked against that and plays on from the state it left.
  it('is the state that was saved, and plays on to the same ending, from every save point of whole runs of all three personas; a night under way loads at the door', () => {
    for (const persona of PERSONAS) {
      // The persona chose each input from the state it saw; with every load strictly equal to what
      // was saved, it would choose the same again, so the saved run replays its choices.
      const unbroken = runOf(persona)
      let state: GameState = newGame(SEED)
      const savedIn = new Set<string>()
      for (const [i, input] of unbroken.inputs.entries()) {
        const next = advanceGame(state, input)
        if (!next.ok) throw new Error(`${persona}: refused in ${state.act}`)
        state = next.state
        if (state.act === 'ending' || !(discrete(input) || next.events.some((e) => SAVE_EVENTS.has(e.kind)) || i % 499 === 0)) continue
        const loaded = decodeSave(encodeSave(state, i))
        if (!loaded.ok) throw new Error(`${persona}: a save in ${state.act} was refused: ${loaded.reason}`)
        expect(loaded.savedAt).toBe(i)
        savedIn.add(state.act === 'breach' ? `breach:${state.breach.phase}` : state.act)
        if (state.act === 'breach' && state.breach.opening === null) {
          // Strict, as below; the night comes back at the door, and the unbroken run goes on.
          expect(loaded.game).toStrictEqual({ ...state, breach: atTheDoorAgain(state.breach, state.level) })
          if (loaded.game.act !== 'breach') throw new Error('not a breach')
          expect(loaded.game.breach.save.at).toBe('door')
          expect(loaded.game.breach.phase).toBe('crossing')
          continue
        }
        // Strict: -0, NaN, undefined against missing, a Map or a typed array would each differ here.
        expect(loaded.game).toStrictEqual(state)
        state = loaded.game
      }
      expect(JSON.stringify(state), persona).toBe(JSON.stringify(unbroken.final))
      expect([...savedIn].sort(), persona).toEqual(expect.arrayContaining(['build', 'demoDay', 'ipo', 'operations', 'seed', 'breach:crossing']))
    }
  }, 1800_000)

  it('is a few kilobytes before the breach and under 100 kB in it, far inside localStorage\'s 5 MB', () => {
    const most: Partial<Record<GameState['act'], number>> = {}
    let act = ''
    for (const { state, i } of thrillSeekerStates()) {
      const changed = state.act !== act
      act = state.act
      if (state.act === 'ending' || !(changed || i % 499 === 0)) continue
      const text = encodeSave(state, 0)
      most[state.act] = Math.max(most[state.act] ?? 0, text.length)
      // R212: the night's bodies are worked out again on load (the play-on test above proves them laid the same), never written.
      if (state.act === 'breach') expect(text).not.toContain('"id":"body:')
    }
    expect(most.ipo).toBeLessThan(20_000)
    expect(most.breach).toBeLessThan(100_000)
  }, 240_000)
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
    expect(rulesStamp({ ...RULES, AMMO: { ...RULES.AMMO, startRounds: RULES.AMMO.doorRifle.rounds + 1 } })).not.toBe(SAVE_RULES)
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
    const lines = new Map<string, string>()
    for (const { state } of [{ state: newGame(SEED) as GameState }, ...thrillSeekerStates()]) {
      if (state.act === 'ending') break
      if (!lines.has(state.act)) lines.set(state.act, whereSaved(state))
      if (state.act === 'operations' && state.ops.day === 3 && !lines.has('day3')) lines.set('day3', whereSaved(state))
    }
    expect(lines.get('seed')).toMatch(/^The seed round/)
    expect(lines.get('build')).toMatch(/^Series A, building the park\. Valued at \$\d+M\.$/)
    expect(lines.get('day3')).toMatch(/^Operations, day 3 of 4 (under way|done)\. Valued at \$[\d.]+[MB]\.$/)
    expect(lines.get('ipo')).toMatch(/^The IPO: valued at \$[\d.]+[MB]\.$/)
    expect(lines.get('breach')).toMatch(/^The breach: 0 of \d+ relays on\.$/)
  }, 240_000)
})

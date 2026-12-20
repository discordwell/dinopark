// The native night harness (tools/play/night.ts): the same acts give the same night, a night of waits steps fast, and
// the scripted night player driven through the harness's actions plays the same game as when it drives the core itself.
import { describe, expect, it } from 'vitest'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { nightAtTheDoor, parseAct, type DoorSwitches } from './night.ts'
import { actionsOf, createNightPlay, type Summary } from './nightPlay.ts'

/** A night stopped here has not ended. */
const NIGHT_TICKS_MOST = 45 * 60 * TICK_HZ

/** One list of acts, as an agent might send them: words to actions, then the night stepped by each. */
const ACTS = [
  'do=wait&ms=3000',
  'do=raise&ms=4000',
  'do=lower,walk&dir=12&ms=6000',
  'do=turn&deg=-35&ms=500',
  'do=run&dir=12&ms=8000',
  'do=stop,fire&ms=1500',
  'do=sneak&dir=2&ms=5000',
  'do=use&ms=3000',
  'do=walk&dir=9&ms=4000',
  'do=wait&ticks=90',
]

function playActs(park: string, switches: DoorSwitches = {}): Summary {
  const { act, seed } = nightAtTheDoor(park, undefined, switches)
  const night = createNightPlay({ start: act, park, seed, out: null })
  for (const words of ACTS) {
    night.look()
    const { actions, ticks } = parseAct(new URLSearchParams(words))
    night.act(actions, ticks, words)
  }
  return night.end()
}

describe('the night harness', () => {
  it('gives the same summary for the same acts on the same park and seed', () => {
    for (const [park, switches] of [['compact', {}], ['thin', {}], ['exposed', { way: 'map' }]] as const) {
      const first = playActs(park, switches)
      expect(first.minutes).toBeGreaterThan(0.6)
      expect(playActs(park, switches)).toEqual(first)
    }
  }, 120_000)

  it('steps a twenty-minute night of waits in under thirty seconds of its own time', () => {
    const { act, seed } = nightAtTheDoor('exposed')
    const night = createNightPlay({ start: act, park: 'exposed', seed, out: null })
    // The step's own time is the CPU this thread spends on it. The wall clock also counts the time a busy machine keeps
    // the thread waiting: a check's full parallel suite, at a load of 15 to 74 on 16 cores, took 15 s of wall for what
    // took 5.7 s alone.
    // Coordinator, 2026-12-20: on the gate's worker (8 slower threads, the whole suite beside it) the thread's own time
    // was 10.85 s against the 10 s this first asked, with nothing else failing. The budget is 30 s: forty times faster
    // than play, which still runs hundreds of nights in the time one is played.
    const before = process.threadCpuUsage()
    night.act([], 20 * 60 * TICK_HZ)
    const used = process.threadCpuUsage(before)
    expect(night.tick).toBe(night.over ? night.tick : 20 * 60 * TICK_HZ)
    expect((used.user + used.system) / 1000).toBeLessThan(30_000)
  }, 120_000)

  it('turns words into actions that take effect a reaction after the look', () => {
    const { actions, ticks } = parseAct(new URLSearchParams('do=turn,fire&deg=90&ms=500'))
    expect(ticks).toBe(15)
    expect(actions).toEqual([{ kind: 'turn', radians: -Math.PI / 2 }, { kind: 'fire' }])
    // ms=-5 rounded to no time and was taken as an act (a check, 2026-12-20).
    expect(() => parseAct(new URLSearchParams('do=wait&ms=-5'))).toThrow(/negative/)
    const { act, seed } = nightAtTheDoor('compact')
    const night = createNightPlay({ start: act, park: 'compact', seed, out: null })
    expect(night.reactionTicks).toBe(8)
    const yaw = (s: GameState): number => (s as BreachAct).breach.player.yaw
    const before = yaw(night.state)
    // The look is at tick T: ticks T to T+7 run on what was held; the turn is the input of tick T+8.
    night.act(actions, 8)
    expect(yaw(night.state)).toBe(before)
    expect(night.look().pending).toHaveLength(1)
    night.act([], 1)
    expect(yaw(night.state)).not.toBe(before)
  })
})

/** The scripted night player driving the core itself, as src/core/testing/night.ts plays it. */
function botDirect(start: BreachAct, profile: BreachProfile): GameState {
  let state: GameState = start
  let mind: BotMind = FRESH_MIND
  for (let t = 0; state.act === 'breach' && t < NIGHT_TICKS_MOST; t++) {
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error(`refused: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  return state
}

/** The same player, each tick's input given to the harness as its actions, with no reaction. */
function botThroughHarness(start: BreachAct, park: string, seed: number, profile: BreachProfile): { readonly state: GameState; readonly summary: Summary } {
  const night = createNightPlay({ start, park, seed, reactionMs: 0, out: null })
  let mind: BotMind = FRESH_MIND
  while (!night.over && night.tick < NIGHT_TICKS_MOST) {
    const step = nextBreachStep(night.state as BreachAct, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    night.act(actionsOf(step.input), 1)
  }
  return { state: night.state, summary: night.summary() }
}

describe('the scripted night player through the harness', () => {
  // Three parks, so three seeds (4, 33 and 16): the same ending, the same clock, the same card.
  for (const park of ['compact', 'sprawling', 'exposed']) {
    it(`plays the same night on ${park} as it does driving the core`, () => {
      const { act, seed } = nightAtTheDoor(park)
      const direct = botDirect(act, 'skilled')
      const through = botThroughHarness(act, park, seed, 'skilled')
      expect(direct.act).toBe('ending')
      expect(through.state).toEqual(direct)
      expect(through.summary.ended).toBe(direct.act === 'ending' ? direct.card.ending : null)
    }, 240_000)
  }
})

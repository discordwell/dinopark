/** Every screen of a whole run says what to do next once: the help line, or the advisor where it speaks (R35, R36). */
import { describe, expect, it } from 'vitest'
import type { GameState } from '../../contract/game.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { scriptedInput } from '../scripted/run.ts'
import { helpLine } from './help.ts'
import { IDLE_UI, viewOf } from './screen.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { PLAYER } from '../data/breach.ts'
import { signedDistance } from '../geom/shapes.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'

/** What one screen says: how many of the help line, the advisor and a card's own button speak at once. */
interface Moment {
  readonly act: GameState['act']
  readonly line: string
  readonly said: number
  /** A day after the first running with no siren up: nothing to do but watch, so nothing need be said (R93; the builder's 03:10Z ask). */
  readonly quiet: boolean
}

/** What the tests below read from the thrill-seeker's whole run on seed 1. */
interface Watched {
  /** A moment wherever the act or the help line changes, and every 16th step between. */
  readonly moments: readonly Moment[]
  /** The help line in the breach after the opening, at those moments. */
  readonly breachLines: readonly string[]
  /** Every help line the breach gives a touch screen. */
  readonly touchLines: ReadonlySet<string>
  readonly final: GameState
}

/**
 * The thrill-seeker's whole run on seed 1, played once and watched once for every test below:
 * choosing an input and modelling a whole view cost far more than the assertions, and both tests read
 * the same run.
 */
let watched: Watched | null = null
function watch(): Watched {
  if (watched !== null) return watched
  const moments: Moment[] = []
  const breachLines: string[] = []
  const touchLines = new Set<string>()
  let state: GameState = newGame(seedOf(1))
  let last = ''
  for (let i = 0; i < 200_000 && state.act !== 'ending'; i++) {
    const line = helpLine(state, IDLE_UI)
    if (state.act === 'breach') touchLines.add(helpLine(state, IDLE_UI, 'touch'))
    // A whole view every step of the operations days costs a minute; look at every step where the
    // act or the help line changes, and every 16th step between.
    const moment = `${state.act} ${line}`
    const look = moment !== last || i % 16 === 0
    last = moment
    if (look) {
      const view = viewOf(state, IDLE_UI, [])
      const advice = view.screen === 'builder' || view.screen === 'console' ? view.view.advice.text : ''
      const said = [line.length > 5, advice.length > 10, view.screen === 'card'].filter(Boolean).length
      const quiet = state.act === 'operations' && state.ops.phase.phase === 'day' && state.ops.day > 1 && state.ops.alarms.length === 0
      moments.push({ act: state.act, line, said, quiet })
      if (state.act === 'breach' && state.breach.opening === null) breachLines.push(line)
    }
    const result = advanceGame(state, scriptedInput(state, 'thrillSeeker'))
    if (!result.ok) throw new Error(`the scripted run was refused in ${state.act}`)
    state = result.state
  }
  watched = { moments, breachLines, touchLines, final: state }
  return watched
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
    const { moments, breachLines, final } = watch()
    // Exactly one of: the help line, the advisor, a card's own button. The opening (R41) says at
    // most one, and nothing where the scene itself shows the way (2026-12-17: its first seconds need no words).
    // The breach after it says what the world cannot, so it may say nothing too (R35, R57: a relay is
    // found by its light), and only briefly.
    for (const m of moments) {
      // A quiet day after the first says nothing: the player has read 'Guests in' and the day passes by itself (R93).
      if (m.act === 'breach' || m.quiet) expect(m.said, m.line).toBeLessThanOrEqual(1)
      else expect(m.said, `${m.act}: ${m.line}`).toBe(1)
    }
    expect(final.act).toBe('ending')
    expect(helpLine(final, IDLE_UI)).toMatch(/Play again/)
    expect([...new Set([...moments.map((m) => m.act), final.act])]).toEqual(['seed', 'demoDay', 'build', 'operations', 'ipo', 'breach', 'ending'])
    // The owner: "There's way too much text." In the breach, a short line, and none for most of it.
    expect(Math.max(...breachLines.map((l) => l.length))).toBeLessThanOrEqual(60)
    expect(breachLines.filter((l) => l === '').length).toBeGreaterThan(breachLines.length / 2)
  }, 720_000)

  it('on a touch screen, names the touch controls, never W A S D, the mouse or a key', () => {
    const lines = watch().touchLines
    expect(lines.size).toBeGreaterThanOrEqual(3)
    // Any case: a touch line that begins 'Hold E' names a key as surely as one that says 'hold E'.
    for (const line of lines) expect(line).not.toMatch(/W A S D|mouse|click|hold [EM]\b|\(F\)|Press [12]/i)
    // The opening names the left thumb only where a touch player is stuck (src/core/view/opening.test.ts);
    // the scripted player never is, so here the touch controls are named by the later lines.
    expect([...lines].join(' ')).toMatch(/[Hh]old Use/)
  }, 720_000)
})

describe('the hold at a relay, from every side', () => {
  // Stranger F (docs/play/breach-f/README.md, R126 (d)): "HOLD E shows only from a metre away on one side". On the
  // three reference nights it says Hold E wherever you stand within the hand's reach of a dead relay's box, on
  // every side you can stand.
  it.each(REFERENCE_PARK_NAMES)('says Hold E all round every relay of %s at the hand\'s reach', (name) => {
    const door = atTheDoor(cutAt(buildReferencePark(name)).act)
    const level = door.level
    const blocks = level.geometry.colliders.filter((c) => c.blocksMove)
    let spots = 0
    for (const relay of level.relays)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * Math.PI
        const at = { x: relay.box.x + Math.cos(a) * (PLAYER.useRangeMetres - 0.2), z: relay.box.z + Math.sin(a) * (PLAYER.useRangeMetres - 0.2) }
        if (blocks.some((c) => signedDistance(c.shape, at).distance < PLAYER.radius)) continue
        spots++
        const b = { ...door.breach, phase: 'crossing' as const, opening: null, player: { ...door.breach.player, at, walkedMetres: 100 } }
        expect(helpLine({ ...door, breach: b }, IDLE_UI), `relay ${relay.id} from ${(k * 360) / 16} degrees`).toBe('Hold E')
      }
    expect(spots).toBeGreaterThan(level.relays.length * 12)
  })
})

/** The shell's session in Node: window.__dino's act and step semantics against a recording advance. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { Advance, BreachAct, GameInput, GameState } from '../../contract/game.ts'
import { alarmId, seedOf } from '../../core/ids.ts'
import { IDLE_UI, screenOf } from '../../core/view/screen.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { createSession } from './session.ts'
import { signSays } from './hooks.ts'

const park = buildPark(PLANS.THRILL_SEEKER)
const level = corridorLevel()
const breach: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park, risk: riskOf(PLANS.THRILL_SEEKER), level, breach: corridorBreachState(level) }
/** Only `act` matters to the session; the recording advance never reads the rest. */
const operations = { ...breach, act: 'operations' } as unknown as GameState

function recording(start: GameState, next: (input: GameInput) => GameState = () => start) {
  const inputs: GameInput[] = []
  const session = createSession(start, (_state, input): Advance => {
    inputs.push(input)
    const state = next(input)
    return { ok: true, state, events: state.act === start.act ? [] : [{ kind: 'actChanged', from: start.act, to: state.act }] }
  })
  return { session, inputs }
}

/** A session whose every operations tick starts a day. */
function dayStarting(start: GameState) {
  return { session: createSession(start, (state): Advance => ({ ok: true, state, events: [{ kind: 'dayStarted', day: 2 }] })) }
}

describe('the session behind window.__dino', () => {
  it('feeds a hold to every tick of a step and its presses to the first tick only', () => {
    const { session, inputs } = recording(breach)
    expect(session.act({ hold: { moveZ: 1, fire: true, choose: 'escape' } })).toBeNull()
    session.tick()
    session.tick()
    session.tick()
    expect(inputs).toEqual([
      { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1, fire: true, choose: 'escape' } },
      { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1 } },
      { act: 'breach', input: { ...IDLE_INPUT, moveZ: 1 } },
    ])
  })

  it('holds a breach GameInput given to act instead of applying it', () => {
    const { session, inputs } = recording(breach)
    expect(session.act({ act: 'breach', input: { ...IDLE_INPUT, use: true } })).toBeNull()
    expect(inputs).toEqual([])
    session.tick()
    expect(inputs).toEqual([{ act: 'breach', input: { ...IDLE_INPUT, use: true } }])
  })

  it('sends a console command to the first operations tick only, and null after', () => {
    const { session, inputs } = recording(operations)
    const command = { kind: 'dispatch', alarm: alarmId(0), station: cell(10, 10), rounds: 'stun' } as const
    expect(session.act({ act: 'operations', input: { kind: 'tick', input: { command } } })).toBeNull()
    session.tick()
    session.tick()
    expect(inputs).toEqual([
      { act: 'operations', input: { kind: 'tick', input: { command } } },
      { act: 'operations', input: { kind: 'tick', input: { command: null } } },
    ])
  })

  it('rests the screens UI when a tick changes the act, and hands its events over once', () => {
    const ending = { ...breach, act: 'ending' } as unknown as GameState
    const { session, inputs } = recording(operations, () => ending)
    session.setUi({ rebuilding: true })
    const result = session.act({ act: 'operations', input: { kind: 'tick', input: { command: null } } })
    expect(result).toBeNull()
    session.tick()
    expect(inputs).toHaveLength(1)
    expect(session.game.act).toBe('ending')
    expect(session.ui).toEqual(IDLE_UI)
    expect(session.takeEvents()).toEqual([{ kind: 'actChanged', from: 'operations', to: 'ending' }])
    expect(session.takeEvents()).toEqual([])
  })

  it('r56: closes the rebuild when the next day starts', () => {
    const { session } = dayStarting(operations)
    session.setUi({ rebuilding: true })
    session.tick()
    expect(session.ui.rebuilding).toBe(false)
  })

  it('applies a card continue at once and ticks nothing on a card', () => {
    const ipo = { ...breach, act: 'ipo' } as unknown as GameState
    const { session, inputs } = recording(ipo, () => breach)
    session.tick()
    expect(inputs).toEqual([])
    const result = session.act({ act: 'ipo', input: { kind: 'continue' } })
    expect(result?.ok).toBe(true)
    expect(session.game.act).toBe('breach')
  })

  it('leaves the state alone on a refusal', () => {
    const session = createSession(breach, (state) => ({ ok: false, state, refusal: { code: 'ended' } }))
    const result = session.act({ act: 'ipo', input: { kind: 'continue' } })
    expect(result).toMatchObject({ ok: false, refusal: { code: 'ended' } })
    expect(session.game).toBe(breach)
    expect(session.events).toEqual([])
  })

  // Found by playing seed 1 (2026-12-17): a siren during the test ride paused the day, the ride only
  // took walk ticks and showed first person, so the alarm could never be answered and the day never
  // ended. R31 took the ride off the screen: its day is on the console like any other.
  it('section 6, r43, R31: the test ride\'s day runs on the console, siren or none, and a dispatch takes a tick', () => {
    const loose = { id: alarmId(0), pen: 0, day: 3, startedTick: 0, state: { phase: 'loose' } }
    const ops = { day: 3, lastDay: 6, phase: { phase: 'day', tickInDay: 10 }, speed: 1, alarms: [loose], schedule: [], consoleBreaches: 1, replacing: [], testRide: null }
    const riding = { ...breach, act: 'operations', park: { ...park, operations: { events: [], testRideDay: 3, bridgeRounds: 0 } }, ops } as unknown as GameState
    expect(screenOf(riding, IDLE_UI)).toBe('console')
    expect(screenOf({ ...riding, ops: { ...ops, alarms: [] } } as unknown as GameState, IDLE_UI)).toBe('console')
    const { session, inputs } = recording(riding)
    const command = { kind: 'dispatch', alarm: alarmId(0), station: cell(14, 10), rounds: 'stun' } as const
    session.act({ act: 'operations', input: { kind: 'tick', input: { command } } })
    session.tick()
    session.tick()
    expect(inputs).toEqual([
      { act: 'operations', input: { kind: 'tick', input: { command } } },
      { act: 'operations', input: { kind: 'tick', input: { command: null } } },
    ])
  })
})

// Look round twenty-five (stranger T, docs/play/breach-t finding 2: "Click the view to look around." was never seen at
// the door: the page opened paused, and the pause's line stood where it would be).
describe('the one box over the view', () => {
  it('says how to look around until the mouse has first been held, and only then that the night waits', () => {
    expect(signSays(true, false, false)).toBe('Click the view to look around.')
    expect(signSays(false, false, false)).toBe('Click the view to look around.')
    expect(signSays(true, true, false)).toBe('Paused. Click the view to go on.')
    expect(signSays(true, false, true)).toBe('Touch the view to look around.')
  })
})

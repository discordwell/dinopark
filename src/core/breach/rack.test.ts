/**
 * Round nineteen (RACK; stranger T, notes/play/breach-t: "rack.take:4 sounded as I walked past SECURITY buildings, five
 * times. I never chose to take rounds and never saw a rack."): a rack gives its rounds when you ask at it (use, at its
 * locker or inside), once, and nothing as you walk in or past.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { seedOf } from '../ids.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { AMMO } from '../data/breach.ts'
import { rackAt, rackInReach, rackPoint } from './power.ts'
import { breachView } from '../view/firstPersonView.ts'

const level = corridorLevel()
const m = level.cellWorldMetres
const station = level.stations[0]!.cell

function actAt(b: Partial<BreachState>): BreachAct {
  const start = corridorBreachState(level)
  return { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: { ...start, withYou: [], waiting: [], party: [], ...b } }
}

function step(act: BreachAct, input: FirstPersonInput): { act: BreachAct; events: readonly GameEvent[] } {
  const next = advanceBreach(act, input)
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}

const kinds = (events: readonly GameEvent[]) => events.map((e) => e.kind).filter((k) => k === 'refilled' || k === 'rackEmpty' || k === 'rifleFull')

describe('a rack gives when you ask at it, once', () => {
  const start = corridorBreachState(level)
  const full = rackAt(level, start, station)

  test('walking into the station gives nothing; use inside gives what the rifle has room for; drawn dry it is empty', () => {
    expect(full).toBeGreaterThan(0)
    const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
    let s = step(actAt({ rounds: 1, player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }), { ...IDLE_INPUT, moveZ: 1 })
    expect(s.act.breach.player.inside).toBe(station)
    expect(kinds(s.events)).toEqual([])
    expect(s.act.breach.rounds).toBe(1)
    s = step(s.act, { ...IDLE_INPUT, use: true })
    expect(kinds(s.events)).toEqual(['refilled'])
    const taken = Math.min(full, AMMO.doorRifle.holds - 1)
    expect(s.act.breach.rounds).toBe(1 + taken)
    expect(rackAt(level, s.act.breach, station)).toBe(full - taken)
    // Spend the rifle down to nothing and ask again until the rack is dry.
    for (let i = 0; i < 4 && rackAt(level, s.act.breach, station) > 0; i++) {
      s = step({ ...s.act, breach: { ...s.act.breach, rounds: 0 } }, IDLE_INPUT)
      s = step(s.act, { ...IDLE_INPUT, use: true })
      expect(kinds(s.events)).toEqual(['refilled'])
    }
    s = step(s.act, IDLE_INPUT)
    s = step(s.act, { ...IDLE_INPUT, use: true })
    expect(kinds(s.events)).toEqual(['rackEmpty'])
    expect(rackAt(level, s.act.breach, station)).toBe(0)
  })

  // Round twenty (the brief's step 2: "a player is never surprised to have thrown rounds away"; round nineteen left the
  // rest behind and spent the rack, unseen): what the rifle has no room for stays in the rack.
  test('at its locker outside, use takes what the rifle has room for and the rack keeps the rest; the rifle full is refused', () => {
    const locker = rackPoint(level, station)
    const at = { x: locker.x - 1, z: locker.z }
    expect(rackInReach(level, { ...start, player: { ...start.player, at, inside: null } })).toBe(station)
    const rounds = AMMO.doorRifle.holds - 1
    let s = step(actAt({ rounds, player: { ...start.player, at, inside: null } }), { ...IDLE_INPUT, use: true })
    expect(kinds(s.events)).toEqual(['refilled'])
    expect(s.act.breach.rounds).toBe(AMMO.doorRifle.holds)
    expect(rackAt(level, s.act.breach, station)).toBe(full - 1)
    s = step(s.act, IDLE_INPUT)
    s = step(s.act, { ...IDLE_INPUT, use: true })
    expect(s.events).toContainEqual({ kind: 'rifleFull', station })
    expect(rackAt(level, s.act.breach, station)).toBe(full - 1)
  })

  // Round twenty (the brief's step 2: "a rack shows what it holds, the prompt shows what the rifle would take"): at a
  // rack the prompt carries both, as a count and no sentence, and the locker is drawn holding its count.
  test('at a rack the prompt shows what it holds and what the rifle would take; the locker holds its count', () => {
    const locker = rackPoint(level, station)
    const player = { ...start.player, at: { x: locker.x - 1, z: locker.z }, inside: null }
    const rounds = AMMO.doorRifle.holds - 2
    const view = breachView(actAt({ rounds, player }), [])
    expect(view.hud.prompt).toMatchObject({ text: `+${Math.min(2, full)}`, rack: { holds: full, takes: Math.min(2, full) } })
    expect(view.entities.find((e) => e.key === `station:${station}:ammo`)?.variant).toBe(full)
    const fullRifle = breachView(actAt({ rounds: AMMO.doorRifle.holds, player }), [])
    expect(fullRifle.hud.prompt?.rack).toEqual({ holds: full, takes: 0 })
  })

  // Found by cut.seed2 (twistAware seed 2, day 3): the skilled player stood 56 minutes in a station pressing use at a
  // rack of 5 with room for 8, its relay already on beside it; the relay's answer came first and the rack never gave.
  test('a relay already on beside the rack does not keep it from giving', () => {
    const at = corridorPoint(10, 10)
    const relay = level.relays[0]!
    const beside = { ...level, relays: [{ ...relay, box: { x: at.x + 2, z: at.z } }] }
    const b: BreachState = { ...corridorBreachState(beside), withYou: [], waiting: [], party: [], rounds: 1, relaysOn: [true], player: { ...start.player, at, inside: station } }
    const next = advanceBreach({ ...actAt({}), level: beside, breach: b }, { ...IDLE_INPUT, use: true })
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    expect(kinds(next.events)).toEqual(['refilled'])
    expect(next.state.breach.rounds).toBe(1 + Math.min(full, AMMO.doorRifle.holds - 1))
  })

  test('with the rifle full, use takes nothing, is refused, and the rack keeps its rounds', () => {
    const at = corridorPoint(10, 10)
    const s = step(actAt({ rounds: AMMO.doorRifle.holds, player: { ...start.player, at, inside: station } }), { ...IDLE_INPUT, use: true })
    expect(kinds(s.events)).toEqual(['rifleFull'])
    expect(rackAt(level, s.act.breach, station)).toBe(full)
  })
})

/** R60: the first rifle is not at the door. A dark station is a refuge that saves, with no one in it and nothing in its locker. */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { relayId, seedOf } from '../ids.ts'
import { FIRST_RIFLE } from '../data/level.ts'
import { HOLDS } from '../data/breach.ts'
import { generateBreachLevel } from '../../level/generate.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { stationState } from './power.ts'

const lit = corridorLevel()
const m = lit.cellWorldMetres

/** Walks east one tick from the station's doorstep, unarmed and alone, into the station at (10, 10). */
function enter(level: BreachLevel) {
  const start = corridorBreachState(level)
  const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
  const b: BreachState = { ...start, armed: false, rounds: 0, flares: 0, withYou: [], party: [], player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }
  const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
  const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { breach: next.state.breach, events: next.events }
}

describe('R60: dark stations', () => {
  test('a dark station saves and gives nothing: no rifle, no rounds, no flare, nobody', () => {
    const dark: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) }
    const { breach, events } = enter(dark)
    expect(breach.player.inside).toBe(cell(10, 10))
    expect(breach.save.at).toBe(cell(10, 10))
    expect(events.map((e) => e.kind)).toEqual(['saved'])
    expect([breach.armed, breach.rounds, breach.flares, breach.withYou.length]).toEqual([false, 0, 0, 0])
  })

  test('a staffed station gives the rifle, rounds, its flare and its member, and saves', () => {
    const { breach, events } = enter(lit)
    expect(events.map((e) => e.kind)).toEqual(['refilled', 'memberJoined', 'saved'])
    expect([breach.armed, breach.rounds > 0, breach.flares, breach.withYou.length]).toEqual([true, true, 1, 1])
  })
})

describe('R88: a station is empty, waiting for power, or staffed', () => {
  test('the three states, from the level and the relays on', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })), closedCenters: [{ corner: cell(3, 3), door: cell(4, 4) }] }
    const station = lit.stations[0]!.cell
    expect(stationState(waiting, [false], station)).toBe('waitingForPower')
    expect(stationState(waiting, [true], station)).toBe('staffed')
    expect(stationState(lit, [false], station)).toBe('staffed')
    expect(stationState({ ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) }, [true], station)).toBe('empty')
    expect(stationState(waiting, [true], cell(4, 4))).toBe('empty')
  })
})

describe('R39: a command center you did not sit in', () => {
  test('is a dark refuge: entering saves and gives nothing', () => {
    // The corridor's station cell stands in for the closed center's door: no station there, a center's door.
    const centered: BreachLevel = {
      ...lit,
      stations: [],
      closedCenters: [{ corner: cell(10, 9), door: cell(10, 10) }],
      geometry: { ...lit.geometry, safeZones: lit.geometry.safeZones.map((z) => (z.cell === cell(10, 10) ? { ...z, kind: 'center' as const } : z)) },
    }
    const { breach, events } = enter(centered)
    expect(breach.player.inside).toBe(cell(10, 10))
    expect(events.map((e) => e.kind)).toEqual(['saved'])
    expect([breach.armed, breach.rounds, breach.flares, breach.withYou.length]).toEqual([false, 0, 0, 0])
  })
})

describe('R74: no park arms you at the door', () => {
  test('a staffed station waiting for its relay is dark until that relay is on, then gives the rifle and its member', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })) }
    const before = enter(waiting)
    expect(before.events.map((e) => e.kind)).toEqual(['saved'])
    expect([before.breach.armed, before.breach.withYou.length]).toEqual([false, 0])
    const start = corridorBreachState(waiting)
    const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
    const on: BreachState = { ...start, relaysOn: start.relaysOn.map(() => true), armed: false, rounds: 0, flares: 0, withYou: [], party: [], player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level: waiting, breach: on }
    const after = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
    if (!after.ok || after.state.act !== 'breach') throw new Error('left the breach')
    expect(after.state.breach.armed).toBe(true)
    expect(after.state.breach.withYou.length).toBe(1)
  })

  test('the careful park, whose one station stands by the door, powers it from a relay at least the first rifle\'s walk round, and the radio says which', () => {
    const park = buildPark(PLANS.CAREFUL)
    const level = generateBreachLevel(park, riskOf(PLANS.CAREFUL), seedOf(1))
    const staffed = level.stations.filter((s) => !s.dark)
    expect(staffed).toHaveLength(1)
    const relay = level.relays.find((r) => r.id === staffed[0]?.poweredBy)
    expect(relay).toBeDefined()
    const steps = (a: number, b: number) => Math.abs((a % 30) - (b % 30)) + Math.abs(Math.floor(a / 30) - Math.floor(b / 30))
    // At least the walk with the relay's hold, the cells counted on the grid (the generator measures
    // them along the ground, where a step off the path costs more).
    const seconds = (steps(level.door, relay!.cell) + steps(relay!.cell, staffed[0]!.cell)) * FIRST_RIFLE.secondsPerStep + HOLDS.relaySeconds
    expect(seconds).toBeGreaterThanOrEqual(FIRST_RIFLE.minWalkSeconds - 2 * FIRST_RIFLE.secondsPerStep)
    expect(level.rollCall.some((l) => l.startsWith('No power') && l.includes(`(${relay!.cell % 30}, ${Math.floor(relay!.cell / 30)})`))).toBe(true)
  })
})

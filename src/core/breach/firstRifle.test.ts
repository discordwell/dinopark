/** R60: the first rifle is not at the door. A dark station is a refuge with no one in it and nothing in its locker. 05 rule 3: no station saves. */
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

/**
 * Walks east one tick from the station's doorstep, unarmed and alone, into the station at (10, 10). Nobody
 * waits there: what the station itself gives, not a man the cut left in it (05 rule 3, detail.test.ts).
 */
function enter(level: BreachLevel) {
  const start = corridorBreachState(level)
  const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
  const b: BreachState = { ...start, armed: false, rounds: 0, flares: 0, withYou: [], waiting: [], party: [], player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }
  const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
  const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { breach: next.state.breach, events: next.events }
}

describe('R60: dark stations', () => {
  test('a dark station gives nothing and does not save: no rifle, no rounds, no flare, nobody', () => {
    const dark: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) }
    const { breach, events } = enter(dark)
    expect(breach.player.inside).toBe(cell(10, 10))
    expect(breach.save.at).toBe('door')
    expect(events.map((e) => e.kind)).toEqual(['stationDead'])
    expect([breach.armed, breach.rounds, breach.flares, breach.withYou.length]).toEqual([false, 0, 0, 0])
  })

  // R116 (2026-12-18): a station gives the rifle, the refills and the save, not people.
  // 05 rule 3 (2026-12-18) takes the save away: a station gives the rifle and the refills.
  test('a staffed station gives the rifle, rounds and its flare, and does not save; R116: no member', () => {
    const { breach, events } = enter(lit)
    expect(events.map((e) => e.kind)).toEqual(['refilled'])
    expect(breach.save.at).toBe('door')
    expect([breach.armed, breach.rounds > 0, breach.flares, breach.withYou.length]).toEqual([true, true, 1, 0])
  })
})

describe('R88: a station is empty, waiting for power, or staffed', () => {
  test('the three states, from the level and the relays on', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })), closedCenters: [{ corner: cell(3, 3), door: cell(4, 4), step: cell(4, 5) }] }
    const station = lit.stations[0]!.cell
    expect(stationState(waiting, [false], station)).toBe('waitingForPower')
    expect(stationState(waiting, [true], station)).toBe('staffed')
    expect(stationState(lit, [false], station)).toBe('staffed')
    expect(stationState({ ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) }, [true], station)).toBe('empty')
    expect(stationState(waiting, [true], cell(4, 4))).toBe('empty')
  })
})

describe('R39: a command center you did not sit in', () => {
  test('is a dark refuge: entering gives nothing', () => {
    // The corridor's station cell stands in for the closed center's door: no station there, a center's door.
    const centered: BreachLevel = {
      ...lit,
      stations: [],
      closedCenters: [{ corner: cell(10, 9), door: cell(10, 10), step: cell(9, 10) }],
      geometry: { ...lit.geometry, safeZones: lit.geometry.safeZones.map((z) => (z.cell === cell(10, 10) ? { ...z, kind: 'center' as const } : z)) },
    }
    const { breach, events } = enter(centered)
    expect(breach.player.inside).toBe(cell(10, 10))
    expect(events.map((e) => e.kind)).toEqual(['stationDead'])
    expect([breach.armed, breach.rounds, breach.flares, breach.withYou.length]).toEqual([false, 0, 0, 0])
  })
})

describe('R74: no park arms you at the door', () => {
  test('a staffed station waiting for its relay is dark until that relay is on, then gives the rifle (R116: no member)', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })) }
    const before = enter(waiting)
    expect(before.events.map((e) => e.kind)).toEqual(['stationDead'])
    expect([before.breach.armed, before.breach.withYou.length]).toEqual([false, 0])
    const start = corridorBreachState(waiting)
    const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 0.05 }
    const on: BreachState = { ...start, relaysOn: start.relaysOn.map(() => true), armed: false, rounds: 0, flares: 0, withYou: [], waiting: [], party: [], player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }
    const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level: waiting, breach: on }
    const after = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
    if (!after.ok || after.state.act !== 'breach') throw new Error('left the breach')
    expect(after.state.breach.armed).toBe(true)
    expect(after.state.breach.withYou.length).toBe(0)
  })

  // R95(a) (2026-12-17): the lead relay, by the door, wakes the station; with no station farther, the
  // walk through it is the longest there is, short of the first rifle's 90 s: R95 has the first relay at
  // the door and a short hold, and this park has nothing farther to send you to.
  test('the careful park, whose one station stands by the door, powers it from the lead relay, and the radio says which', () => {
    const park = buildPark(PLANS.CAREFUL)
    const level = generateBreachLevel(park, riskOf(PLANS.CAREFUL), seedOf(1))
    const staffed = level.stations.filter((s) => !s.dark)
    expect(staffed).toHaveLength(1)
    const relay = level.relays.find((r) => r.id === staffed[0]?.poweredBy)
    expect(relay?.kind).toBe('lead')
    expect(level.rollCall.some((l) => l.startsWith('No power') && l.includes(`(${relay!.cell % 30}, ${Math.floor(relay!.cell / 30)})`))).toBe(true)
  })
})

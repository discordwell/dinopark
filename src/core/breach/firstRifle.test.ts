/** What a station gives as you enter it and ask at its rack (round nineteen, RACK). 05 rule 10: every station is lit. 05 rule 3: no station saves. R39: a closed command center gives nothing. */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { relayId, seedOf } from '../ids.ts'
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
  const b: BreachState = { ...start, armed: false, rounds: 0, withYou: [], waiting: [], party: [], player: { ...start.player, at: doorstep, yaw: -Math.PI / 2 } }
  const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
  const next = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  // Round nineteen (RACK): inside, use asks the rack.
  const asked = advanceBreach(next.state, { ...IDLE_INPUT, use: true })
  if (!asked.ok || asked.state.act !== 'breach') throw new Error('left the breach')
  return { breach: asked.state.breach, events: [...next.events, ...asked.events] }
}

describe('05 rule 10: every station is lit (R60\'s dark stations and R74\'s power chain are gone)', () => {
  test('a station a level marks dark, or waiting for a relay, gives the rifle and rounds all the same', () => {
    for (const level of [
      { ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) },
      { ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], poweredBy: relayId(0) })) },
    ]) {
      const { breach, events } = enter(level)
      expect(events.map((e) => e.kind)).toEqual(['refilled'])
      expect([breach.armed, breach.rounds > 0]).toEqual([true, true])
    }
  })

  // R116 (2026-12-18): a station gives the rifle, the refills and the save, not people.
  // 05 rule 3 (2026-12-18) takes the save away: a station gives the rifle and the refills.
  test('a staffed station gives the rifle and rounds, and does not save; R116: no member', () => {
    const { breach, events } = enter(lit)
    expect(events.map((e) => e.kind)).toEqual(['refilled'])
    expect(breach.save.at).toBe('door')
    expect([breach.armed, breach.rounds > 0, breach.withYou.length]).toEqual([true, true, 0])
  })
})

describe('R88: what a refuge is', () => {
  test('05 rule 10: every station is staffed, whatever is pulled; a command center you did not sit in is empty', () => {
    const level: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0), dark: true })), closedCenters: [{ corner: cell(3, 3), door: cell(4, 4), step: cell(4, 5) }] }
    const station = lit.stations[0]!.cell
    expect(stationState(level, [false], station)).toBe('staffed')
    expect(stationState(level, [true], station)).toBe('staffed')
    expect(stationState(level, [true], cell(4, 4))).toBe('empty')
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
    // Entering says it is dead; use inside (round nineteen's ask at the rack) is answered the same.
    expect(events.map((e) => e.kind)).toEqual(['stationDead', 'stationDead'])
    expect([breach.armed, breach.rounds, breach.withYou.length]).toEqual([false, 0, 0])
  })
})

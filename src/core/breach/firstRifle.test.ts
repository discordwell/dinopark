/** R60: the first rifle is not at the door. A dark station is a refuge that saves, with no one in it and nothing in its locker. */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { seedOf } from '../ids.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'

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

/**
 * Look round twenty-eight, step 2 (gameplay's round twenty, `Prompt.rack` "+N"; R157 (3): "the cap shows wherever E will work
 * and nowhere else"): at a rack the rifle has room to take from, E stands at its locker with the rounds E puts in the rifle;
 * with the rifle full (E refused) or the rack empty, no key.
 */
import { describe, expect, test } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { seedOf } from '../ids.ts'
import { corridorBreachState, corridorLevel } from '../../testing/levels.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { AMMO } from '../data/breach.ts'
import { KEYCAP_AT } from '../data/look.ts'
import { rackAt, rackPoint } from '../breach/power.ts'
import { keycapsOf } from './keycaps.ts'

const level = corridorLevel()
const station = level.stations[0]!.cell
const start = corridorBreachState(level)
const actAt = (b: Partial<BreachState>): BreachAct => ({ version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: { ...start, withYou: [], waiting: [], party: [], ...b } })

describe("a rack's E", () => {
  const locker = rackPoint(level, station)
  const player = { ...start.player, at: { x: locker.x - 1, z: locker.z }, inside: null }
  const full = rackAt(level, start, station)

  test('stands at the locker with the rounds the rifle would take; not with the rifle full, not with the rack empty', () => {
    expect(full).toBeGreaterThan(0)
    expect(keycapsOf(actAt({ rounds: AMMO.doorRifle.holds - 2, player }))).toEqual([{ keys: ['E'], at: { x: locker.x, y: KEYCAP_AT.rack, z: locker.z }, count: Math.min(2, full) }])
    expect(keycapsOf(actAt({ rounds: AMMO.doorRifle.holds, player }))).toEqual([])
    const dry = { racksTaken: [...start.racksTaken, station] }
    expect(rackAt(level, { ...start, ...dry }, station)).toBe(0)
    expect(keycapsOf(actAt({ rounds: 0, player, ...dry }))).toEqual([])
  })
})

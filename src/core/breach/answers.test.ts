/**
 * R95(d) (2026-12-17): "Nothing answers E with nothing." The fourth night: "The red-lit posts with
 * hanging arms (gates), the masts and the kiosks gave no prompt and E did nothing at each." A use press
 * within reach of a thing that cannot be used yet is answered with an event that names it and what it
 * waits for; proof's finding of 20:09Z (a dark station saved without a word) is answered on entering.
 */
import { describe, expect, test } from 'vitest'
import { IDLE_INPUT, type BreachState, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { relayId, seedOf } from '../ids.ts'
import { corridorBreachState, corridorLevel, corridorPoint } from '../../testing/levels.ts'
import { buildPark, cell, PLANS, riskOf } from '../../testing/parks.ts'
import { advanceBreach } from '../acts/breach.ts'
import { LEVEL_WORLD } from '../data/level.ts'
import { PLAYER } from '../data/breach.ts'
import { relayInReach } from './power.ts'

const lit = corridorLevel()
const m = lit.cellWorldMetres
const station = cell(10, 10)
const relay = lit.relays[0]!

/** One tick from `at` facing `yaw` with `input`, from a breach changed by `over`; the events. */
function press(level: BreachLevel, at: { x: number; z: number }, yaw: number, over: Partial<BreachState> = {}, input: Partial<FirstPersonInput> = { use: true }): { events: readonly GameEvent[]; act: BreachAct } {
  const start = corridorBreachState(level)
  const b: BreachState = { ...start, withYou: [], party: [], ...over, player: { ...start.player, at, yaw, ...(over.player ?? {}) } }
  const act: BreachAct = { version: 1, seed: seedOf(1), act: 'breach', park: buildPark(PLANS.THRILL_SEEKER), risk: riskOf(PLANS.THRILL_SEEKER), level, breach: b }
  const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { events: next.events, act: next.state }
}
const answers = (events: readonly GameEvent[]) => events.filter((e) => e.kind === 'stationDead' || e.kind === 'relayAlreadyOn' || e.kind === 'rackEmpty' || e.kind === 'doorBarred')

// Outside the station's west wall, a metre off it, facing it (yaw -pi/2 faces east).
const doorstep = { ...corridorPoint(10, 10), x: corridorPoint(10, 10).x - m / 2 - 1 }

describe('R95(d): nothing answers use with nothing', () => {
  // 05 rule 10: no station is dark (R60, R74 and R126 (b)'s dead clicks naming a relay are gone); a command center
  // you did not sit in (R39) still answers with a dead click, naming nothing.
  test('a command center you did not sit in: a dead click, naming no relay', () => {
    const centered: BreachLevel = {
      ...lit,
      stations: [],
      closedCenters: [{ corner: cell(10, 9), door: station, step: cell(9, 10) }],
      geometry: { ...lit.geometry, safeZones: lit.geometry.safeZones.map((z) => (z.cell === station ? { ...z, kind: 'center' as const } : z)) },
    }
    expect(answers(press(centered, doorstep, -Math.PI / 2).events)).toEqual([{ kind: 'stationDead', station, relay: null }])
  })

  test('a relay already on: its breaker is heard running', () => {
    const facing = { x: relay.box.x - 1.5, z: relay.box.z }
    expect(answers(press(lit, facing, -Math.PI / 2, { relaysOn: [true], relayProgress: [45] }).events)).toEqual([{ kind: 'relayAlreadyOn', relay: relay.id }])
  })

  // Round nineteen (RACK): a rack gives on use, once; the rack you emptied answers the next use.
  test('inside a lit station, the rack you emptied', () => {
    const at = corridorPoint(10, 10)
    expect(answers(press(lit, at, 0, { racksTaken: [station], player: { ...corridorBreachState(lit).player, at, inside: station } }).events)).toEqual([{ kind: 'rackEmpty', station }])
  })

  test('on the press, not on every tick it is held; and nothing out in the open', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })) }
    const first = press(waiting, doorstep, -Math.PI / 2)
    const held = advanceBreach(first.act, { ...IDLE_INPUT, use: true })
    expect(held.ok && answers(held.events)).toEqual([])
    expect(answers(press(lit, corridorPoint(7, 10), 0).events)).toEqual([])
  })
})

/**
 * R95(b), the fifth stranger (2026-12-18): "Within reach of the box, use works and the instruction shows
 * from every side and when touching it, whatever way the player or the box faces."
 */
describe('R95(b): a relay is in reach from every side, whatever way you face', () => {
  const sides = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (k * Math.PI) / 4)
  const yaws = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
  test('touching or two metres off, from eight sides and four facings, the hold starts', () => {
    for (const metres of [0.8, 2]) for (const side of sides) for (const yaw of yaws) {
      const at = { x: relay.box.x + metres * Math.cos(side), z: relay.box.z + metres * Math.sin(side) }
      const { act } = press(lit, at, yaw)
      expect(relayInReach(lit, act.breach)?.id, `${metres} m at ${side.toFixed(2)} facing ${yaw.toFixed(2)}`).toBe(relay.id)
      expect(act.breach.relayProgress[0], `${metres} m at ${side.toFixed(2)} facing ${yaw.toFixed(2)}`).toBeGreaterThan(0)
    }
  })
  // Round sixteen (Addendum 21 (e)): the reach is PLAYER.relayReachMetres from the box's faces.
  test('out of the lever\'s reach nothing is in reach', () => {
    const at = { x: relay.box.x + Math.hypot(LEVEL_WORLD.relayBox.halfX, LEVEL_WORLD.relayBox.halfZ) + PLAYER.relayReachMetres + 0.5, z: relay.box.z }
    expect(relayInReach(lit, press(lit, at, Math.PI / 2).act.breach)).toBeNull()
  })
})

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
  test('a station waiting for its relay: a dead click, naming the relay', () => {
    const waiting: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, poweredBy: relayId(0) })) }
    expect(answers(press(waiting, doorstep, -Math.PI / 2).events)).toEqual([{ kind: 'stationDead', station, relay: relayId(0) }])
  })

  /**
   * Round eleven (stranger H, sprawling: "E did nothing" at four dead stations): a station dark from the
   * start waits for no relay, so its answer named none and the lead had nowhere to turn (R126 (b)). It
   * names the relay that wakes the nearest station still waiting for power, else the first job not on.
   */
  test('a station dark from the start: a dead click naming a relay to throw; inside it too; none once every job is on', () => {
    const dark: BreachLevel = { ...lit, stations: lit.stations.map((s) => ({ ...s, waiting: [], dark: true })) }
    expect(answers(press(dark, doorstep, -Math.PI / 2).events)).toEqual([{ kind: 'stationDead', station, relay: relayId(0) }])
    const inside = press(dark, corridorPoint(10, 10), 0, { player: { ...corridorBreachState(dark).player, at: corridorPoint(10, 10), inside: station } })
    expect(answers(inside.events)).toEqual([{ kind: 'stationDead', station, relay: relayId(0) }])
    expect(answers(press(dark, doorstep, -Math.PI / 2, { relaysOn: dark.relays.map(() => true) }).events)).toEqual([{ kind: 'stationDead', station, relay: null }])
  })

  test('a station dark from the start beside one waiting for power: the relay that wakes that one, the first rifle\'s while unarmed', () => {
    const other = cell(10, 14)
    const two: BreachLevel = {
      ...lit,
      relays: [...lit.relays, { ...relay, id: relayId(1) }],
      doorRelays: [relayId(0), relayId(1)],
      firstRifle: cell(10, 18),
      stations: [
        ...lit.stations.map((s) => ({ ...s, waiting: [], dark: true })),
        { cell: other, waiting: [], dark: false, poweredBy: relayId(0), rounds: 10 },
        { cell: cell(10, 18), waiting: [], dark: false, poweredBy: relayId(1), rounds: 10 },
      ],
    }
    expect(answers(press(two, doorstep, -Math.PI / 2, { armed: false }).events)).toEqual([{ kind: 'stationDead', station, relay: relayId(1) }])
    expect(answers(press(two, doorstep, -Math.PI / 2, { armed: true }).events)).toEqual([{ kind: 'stationDead', station, relay: relayId(0) }])
  })

  test('a relay already on: its breaker is heard running', () => {
    const facing = { x: relay.box.x - 1.5, z: relay.box.z }
    expect(answers(press(lit, facing, -Math.PI / 2, { relaysOn: [true], relayProgress: [45] }).events)).toEqual([{ kind: 'relayAlreadyOn', relay: relay.id }])
  })

  test('inside a lit station, the rack you emptied coming in', () => {
    const at = corridorPoint(10, 10)
    expect(answers(press(lit, at, 0, { player: { ...corridorBreachState(lit).player, at, inside: station } }).events)).toEqual([{ kind: 'rackEmpty', station }])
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
  test('out of use range nothing is in reach', () => {
    const at = { x: relay.box.x + PLAYER.useRangeMetres + 0.5, z: relay.box.z }
    expect(relayInReach(lit, press(lit, at, Math.PI / 2).act.breach)).toBeNull()
  })
})

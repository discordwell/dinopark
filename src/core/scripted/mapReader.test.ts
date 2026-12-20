/**
 * lane/way, 2026-12-19: the map-reading scripted player (mapReader.ts). Two nights of tools/way-nights.ts never ended
 * before these held: the first-timer slid along a fence for 57 minutes (exposed, seed 1: it walked few metres and was
 * never stopped long, so no leg ever ended), and the slow player held the key through a warning's knock for 50 (compact,
 * seed 3: R81 keeps a knocked map down until the key is let go).
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { withWay } from '../breach/mapNight.ts'
import { MAP_READERS } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { nextOpeningInput } from './breachBot.ts'
import { freshWayMind, mapReading } from './mapReader.ts'

function armed(): BreachAct {
  const found = referencePark('compact')
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return act
}

const later = (act: BreachAct, seconds: number): BreachAct => ({ ...act, breach: { ...act.breach, tick: (act.breach.tick + Math.round(seconds * TICK_HZ)) as Tick } })

describe('the map reader', () => {
  // Read once already, nothing new since (else every objective being new is a reason to read).
  const first = armed()
  const start = { ...first, breach: { ...first.breach, mapNight: { ...first.breach.mapNight!, readAt: first.breach.tick } } }

  it('reads again after readEverySeconds though it walked no leg and was never stopped', () => {
    const r = MAP_READERS.firstTimer
    const read = { ...freshWayMind(start.breach), readAt: start.breach.tick as number }
    expect(mapReading(later(start, r.readEverySeconds - 1), 'firstTimer', read, false).input).toBeNull()
    expect(mapReading(later(start, r.readEverySeconds), 'firstTimer', read, false).input?.map).toBe(true)
  })

  it('lets go of a knocked-down map and tries again only knockedWaitSeconds after', () => {
    const r = MAP_READERS.slow
    const knocked = { ...start, breach: { ...start.breach, map: { ...start.breach.map!, raisedSeconds: 0, knocked: true as const } } }
    const reading = { ...freshWayMind(start.breach), readingSince: start.breach.tick as number }
    const let_go = mapReading(knocked, 'slow', reading, false)
    expect(let_go.input).toBeNull()
    expect(let_go.mind.readingSince).toBe(-1)
    const clear = { ...start, breach: { ...start.breach, map: { ...start.breach.map!, knocked: undefined } } }
    expect(mapReading(later(clear, r.knockedWaitSeconds - 0.5), 'slow', let_go.mind, false).input).toBeNull()
    expect(mapReading(later(clear, r.knockedWaitSeconds), 'slow', let_go.mind, false).input).toEqual({ ...IDLE_INPUT, map: true })
  })
})

/**
 * lane/way, 2026-12-20 (R182 (3), (5), Addendum 29; the brief's step 3): under the map's night, from every point of the walk
 * a lamp the view draws burning is in view as the night starts (wayLamps.ts: the cut leaves walk lamps burning all night on
 * no job's power where none is), and the bearings close at full speed only under a lamp that burns. Found at 26ca799e: the
 * bearings took every job's lamp cell for lit from the first second (sight.ts litAt, today's hunters' rule: "lit all
 * night"), while the view drew those lamps dead until their job was on. The built parks: vagueNeverWrong.built1/2.test.ts.
 */
import { describe, expect, it } from 'vitest'
import { REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { referenceWayPark } from '../testing/wayParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { cellCentreWorld } from '../ids.ts'
import { burningAt, darkWalkPoints } from './wayLamps.ts'
import { placesWithNothingTall } from '../testing/wayTall.ts'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { BEARINGS } from '../data/mapNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { withWay } from './mapNight.ts'

const burning = (act: Parameters<typeof breachView>[0]) => breachView(act, []).lamps.filter((l) => l.on).map((l) => ({ x: l.at.x, z: l.at.z }))

describe("R182 (5): a burning lamp in view from every point of the walk under the map's night", () => {
  for (const name of REFERENCE_PARK_NAMES) {
    it(`${name}: none dark as the night starts; the cut's lamps are the only ones that burn and today's do not`, () => {
      const p = referenceWayPark(name)
      const lamps = p.act.level.way?.lamps ?? []
      expect(lamps.length).toBeGreaterThan(0)
      expect(darkWalkPoints(p.act.level, p.act.park, burning(p.act))).toEqual([])
      // Without the cut's lamps the walk has dark points (what the cut mends).
      const unlit = { ...p.act, level: { ...p.act.level, way: { ...p.act.level.way!, lamps: [] } } }
      expect(darkWalkPoints(unlit.level, unlit.park, burning(unlit)).length).toBeGreaterThan(0)
      // Today's night: the same lamps dead as before.
      const on = new Set(breachView(p.today, []).lamps.filter((l) => l.on).map((l) => l.key))
      for (const c of lamps) expect(on.has(`lamp:${c}`)).toBe(false)
      expect(p.today.level.way).toBeUndefined()
      // And every ringed place and weapon station has something tall beside it, on the map and the skyline.
      expect(placesWithNothingTall(p.act)).toEqual([])
    }, 120_000)
  }

  it("R182 (3): a job's lamp burns for the bearings once its job is on, an all-night lamp from the start", () => {
    const { level } = referenceWayPark('compact').act
    const job = level.relays.find((r) => r.lamps.some((c) => !(level.way?.lamps ?? []).includes(c)))!
    const cell = job.lamps.find((c) => !(level.way?.lamps ?? []).includes(c))!
    const at = cellCentreWorld(cell, level.cellWorldMetres)
    const off = level.relays.map(() => false)
    expect(burningAt(level, off, at)).toBe(false)
    expect(burningAt(level, off.map((_, i) => i === job.id), at)).toBe(true)
    const allNight = cellCentreWorld(level.way!.lamps![0]!, level.cellWorldMetres)
    expect(burningAt(level, off, allNight)).toBe(true)
  })

  it("R182 (3), found at 26ca799e: on a dead job's lamp cell the map closes the circle at the dark's rate, at full speed once the job is on", () => {
    const found = referencePark('compact')
    let act: BreachAct = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
    const step = (a: BreachAct, input = IDLE_INPUT): BreachAct => {
      const next = advanceBreach(a, input)
      if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
      return next.state
    }
    while (act.breach.opening !== null) act = step(act)
    const { level } = act
    const cell = level.relays.flatMap((r) => r.lamps).find((c) => !(level.way?.lamps ?? []).includes(c) && !level.stations.some((s) => s.cell === c))!
    const job = level.relays.find((r) => r.lamps.includes(cell))!
    const closed = (relayOn: boolean): number => {
      let a: BreachAct = { ...act, breach: { ...act.breach, relaysOn: level.relays.map((r) => relayOn && r.id === job.id), player: { ...act.breach.player, at: cellCentreWorld(cell, level.cellWorldMetres), inside: null, underground: null }, mapNight: { ...act.breach.mapNight!, bearings: { ...act.breach.mapNight!.bearings, circleMetres: BEARINGS.loosest.circleMetres, grewAt: act.breach.tick } } } }
      for (let i = 0; i < 2 * TICK_HZ; i++) a = step(a, { ...IDLE_INPUT, map: true })
      return BEARINGS.loosest.circleMetres - a.breach.mapNight!.bearings.circleMetres
    }
    const dark = closed(false)
    const lit = closed(true)
    expect(dark).toBeGreaterThan(0)
    expect(dark / lit).toBeCloseTo(BEARINGS.darkRate, 1)
  })
})

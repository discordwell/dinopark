/**
 * The coordinating session's ruling A (2026-12-20, R194): the map prints the names of the two places it rings at the
 * start, and the same name stands at the place, read from where the map's circle puts you when you think you have
 * arrived. Three step-mode players read the unnamed cross as first aid and the padlock as a shelter, and believed they
 * stood on each mark 59 m and 81 m from the place (night-step-21 to -23). What a player meets now: "Airfield" and "Town
 * gate" by the two marks; the airfield ringed on its apron, among the wrecks, where its sign stands; the town's name on
 * its gate.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { BEARINGS, MAP_READERS, PLACE_SIGNS } from '../data/mapNight.ts'
import { nightOf } from '../frontback/night.ts'
import { lineOfSight } from '../geom/ray.ts'
import { add, distance, forward, scale } from '../geom/vec2.ts'
import { nextOpeningInput } from '../scripted/breachBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { referencePark, REFERENCE_PARK_NAMES } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { cellCentre, levelColliders } from '../../level/geometry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { wayLevelOf, withWay } from './mapNight.ts'

function armed(name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct {
  const found = referencePark(name)
  let act = withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
  while (act.breach.opening !== null) {
    const next = advanceBreach(act, nextOpeningInput(act))
    if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
    act = next.state
  }
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
}

describe.each(REFERENCE_PARK_NAMES)('R194 (A) on %s', (name) => {
  const start = armed(name)
  const way = start.level.way!
  const m = start.level.cellWorldMetres
  const airfield = way.signs!.find((s) => s.place === 'airfield')!
  const town = way.signs!.find((s) => s.place === 'town')!

  it('the paper prints each first mark\'s name beside it, and rings the airfield where its sign stands', () => {
    const up = advanceBreach(start, { ...IDLE_INPUT, map: true })
    if (!up.ok || up.state.act !== 'breach') throw new Error('left the breach')
    const rings = breachView(up.state, []).hud.map!.way!.rings
    expect(rings.map((r) => [r.kind, r.name])).toEqual([['airfield', PLACE_SIGNS.names!.airfield], ['town', PLACE_SIGNS.names!.town]])
    expect([rings[0]!.x * m, rings[0]!.y * m]).toEqual([airfield.at.x, airfield.at.z])
    expect([rings[1]!.x * m, rings[1]!.y * m]).toEqual([town.at.x, town.at.z])
    expect(PLACE_SIGNS.names).toEqual({ airfield: 'Airfield', town: 'Town gate', sensor: 'Sensor' })
  })

  it('the same names stand at the places: the airfield\'s sign among the wrecks, facing the way you come; the town\'s on its gate', () => {
    const view = breachView(start, []).way!
    // R202 (I): and each sensor's, sensorSigns.test.ts.
    expect(view.signs.filter((s) => s.place !== 'sensor').map((s) => [s.place, s.name])).toEqual([['airfield', 'Airfield'], ['town', 'Town gate']])
    // Among the wrecks: within sight's reach of both, and in sight of the radio. Map night round five: where a sensor's sign
    // stands within PLACE_SIGNS.board.besideMetres of that place, the airfield's box goes onto its mast (compact's first;
    // signShape.test.ts), still in sight of the radio; the place it was chosen at is among the wrecks.
    const found = referencePark(name)
    const chosen = wayLevelOf(atTheDoor(nightOf(found.park, found.seed as Seed).act)).signs!.find((s) => s.place === 'airfield')!
    expect(distance(chosen.at, airfield.at)).toBeLessThanOrEqual(airfield.beside === true ? PLACE_SIGNS.board.besideMetres : 0)
    // On sprawling one lies three metres farther off than it was laid, clear of a pen's wire (R369).
    for (const w of way.airfield.wrecks) expect(distance(chosen.at, w.at)).toBeLessThan(PLACE_SIGNS.readMetres / 2 + 2)
    expect(lineOfSight(levelColliders(start.level), airfield.at, way.airfield.radio)).toBe(true)
    expect([town.at, town.yaw]).toEqual([way.town.gate.at, way.town.gate.yaw])
    // Coming the way the apron faces, it is in sight and read from its reading distance in. R212: from where a walker
    // stands, not inside a station's walls (on compact the line's last point is a station's middle, its east wall between).
    const inStation = (p: { x: number; z: number }) => start.level.stations.some((st) => {
      const c = cellCentre(start.level, st.cell)
      const [w, , l] = assetSpec('station.security').size
      return Math.abs(p.x - c.x) < w / 2 && Math.abs(p.z - c.z) < l / 2
    })
    for (const d of [10, 20, PLACE_SIGNS.readMetres - 1]) {
      const p = add(chosen.at, scale(forward(chosen.yaw), d))
      if (inStation(p)) continue
      expect(lineOfSight(levelColliders(start.level), p, airfield.at), `${d} m out`).toBe(true)
    }
  })

  it('every scripted reader walks on a circle tight enough that, its middle on the ring, it stands within the sign\'s reading', () => {
    // The truth lies within truthMost of the radius from the circle's middle.
    for (const r of Object.values(MAP_READERS)) expect(BEARINGS.truthMost * r.lostMetres).toBeLessThanOrEqual(PLACE_SIGNS.readMetres)
  })

  it('a sign settles the circle: raised within BEARINGS.signMetres of the airfield\'s sign, it is as tight as can be', () => {
    const near = add(airfield.at, scale(forward(airfield.yaw), 3))
    const loose = { ...start, breach: { ...start.breach, player: { ...start.breach.player, at: near, inside: null, underground: null }, mapNight: { ...start.breach.mapNight!, bearings: { ...start.breach.mapNight!.bearings, circleMetres: BEARINGS.loosest.circleMetres, fanDegrees: BEARINGS.loosest.fanDegrees } } } }
    const up = advanceBreach(loose, { ...IDLE_INPUT, map: true })
    if (!up.ok || up.state.act !== 'breach') throw new Error('left the breach')
    expect(up.state.breach.mapNight!.bearings.circleMetres).toBe(BEARINGS.tightestStanding.circleMetres)
  })
})

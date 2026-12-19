/**
 * Sound eight, R152 (night-local-6: "I never saw or heard a helicopter"): the way out is heard from the frame the door
 * opens, where the view stands the helicopter (the shelter), and not before.
 */
import { describe, expect, it } from 'vitest'
import { startBreach } from '../../core/breach/start.ts'
import { cellCentreWorld, seedOf } from '../../core/ids.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'
import { createFlight } from '../fp/flight.ts'
import { sceneOf } from './scene.ts'
import { flightOf, heliAt } from './wayOut.ts'

describe('sound eight, R152: the way out heard', () => {
  it('is heard over the shelter, where the view stands the helicopter, once every relay is on, and not before', () => {
    const level = corridorLevel()
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const before = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const off = sceneOf(before, null)
    if (off.kind !== 'night') throw new Error(off.kind)
    expect(off.wayOut).toBeUndefined()
    const after = { ...before, breach: { ...before.breach, relaysOn: level.relays.map(() => true) } }
    const on = sceneOf(after, null)
    if (on.kind !== 'night') throw new Error(on.kind)
    expect(on.wayOut).toEqual(flightOf(cellCentreWorld(level.strongpoint, level.cellWorldMetres), 0))
    const heli = breachView(after, []).entities.find((e) => e.asset === 'vehicle.helicopter')
    expect(heli && Math.hypot(heli.at.x - on.wayOut!.pad.x, heli.at.z - on.wayOut!.pad.z)).toBeLessThan(level.cellWorldMetres)
    expect(breachView(before, []).entities.some((e) => e.asset === 'vehicle.helicopter')).toBe(false)
  })

  // Sound nine (the brief's step 4): the rotor follows the screen's flight in, not the pad.
  it('is heard where the screen flies the helicopter, from far out down to the pad', () => {
    const level = corridorLevel()
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const before = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const after = { ...before, breach: { ...before.breach, relaysOn: level.relays.map(() => true) } }
    const view = breachView(after, [])
    const scene = sceneOf(after, { screen: 'firstPerson', view })
    if (scene.kind !== 'night' || !scene.wayOut) throw new Error('no way out')
    const fly = createFlight()
    fly(view.entities.filter((e) => e.asset !== 'vehicle.helicopter'), 0)
    let was = 0
    for (const seconds of [0, 5, 15, 30, HELI_FLIGHT.seconds]) {
      const drawn = fly(view.entities, seconds - was).find((e) => e.asset === 'vehicle.helicopter')!
      was = seconds
      const heard = heliAt(scene.wayOut, seconds)
      expect(Math.hypot(drawn.at.x - heard.at.x, drawn.at.z - heard.at.z), `${seconds} s`).toBeLessThan(0.01)
    }
    expect(Math.hypot(heliAt(scene.wayOut, 0).at.x - scene.wayOut.pad.x, heliAt(scene.wayOut, 0).at.z - scene.wayOut.pad.z)).toBeCloseTo(HELI_FLIGHT.from)
  })
})

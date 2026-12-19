/**
 * Sound eight, R152 (night-local-6: "I never saw or heard a helicopter"): the way out is heard from the frame the door
 * opens, where the view stands the helicopter (the shelter), and not before.
 */
import { describe, expect, it } from 'vitest'
import { startBreach } from '../../core/breach/start.ts'
import { cellCentreWorld, seedOf, tickOf } from '../../core/ids.ts'
import { TICK_HZ } from '../../core/data/scale.ts'
import { corridorLevel } from '../../testing/levels.ts'
import { playOpening } from '../../testing/opening.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { breachView } from '../../core/view/firstPersonView.ts'
import { HELI_FLIGHT } from '../../core/data/look.ts'
import { createFlight, padOf } from '../fp/flight.ts'
import { sceneOf } from './scene.ts'
import { createFlightClock, heardFlight } from './wayOut.ts'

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
    const shelter = cellCentreWorld(level.strongpoint, level.cellWorldMetres)
    expect(on.wayOut).toEqual(padOf({ x: shelter.x, y: 0, z: shelter.z }, 0))
    const heli = breachView(after, []).entities.find((e) => e.asset === 'vehicle.helicopter')
    expect(heli && Math.hypot(heli.at.x - on.wayOut!.pad.x, heli.at.z - on.wayOut!.pad.z)).toBeLessThan(level.cellWorldMetres)
    expect(breachView(before, []).entities.some((e) => e.asset === 'vehicle.helicopter')).toBe(false)
  })

  // Sound thirteen (round nineteen's HELI_BOARD: four seconds of boarding with nothing heard for them): the scene says how
  // long you have been boarding, so the boots, the door and the rotor's lift are heard on its clock.
  it('says how long you have been boarding, from the tick it began, and nothing before', () => {
    const level = corridorLevel()
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const before = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const open = { ...before, breach: { ...before.breach, relaysOn: level.relays.map(() => true) } }
    const flight = (b: typeof open.breach) => {
      const scene = sceneOf({ ...open, breach: b }, null)
      if (scene.kind !== 'night' || !scene.wayOut) throw new Error('no way out')
      return scene.wayOut
    }
    expect(flight(open.breach).boarding).toBeUndefined()
    expect(flight({ ...open.breach, boarding: tickOf(open.breach.tick - TICK_HZ / 2) }).boarding).toBeCloseTo(0.5, 6)
  })

  // Sound nine (the brief's step 4): the rotor follows the screen's flight in, not the pad. Sound ten (look twenty-three,
  // 4640a439): the line in is chosen at the last pull from where the player stands and faces, so the ear is held to the
  // eye for three places and three looks, and neither path turns when the player does after it.
  it('is heard where the screen flies the helicopter, on the line chosen from where you stood and faced, down to the pad', () => {
    const level = corridorLevel()
    const park = buildPark(PLANS.THRILL_SEEKER)
    const risk = riskOf(PLANS.THRILL_SEEKER)
    const before = playOpening({ version: 1, seed: seedOf(941131843), act: 'breach', park, risk, level, breach: startBreach(park, risk, level) }).act
    const after = { ...before, breach: { ...before.breach, relaysOn: level.relays.map(() => true) } }
    const view = breachView(after, [])
    const scene = sceneOf(after, { screen: 'firstPerson', view })
    if (scene.kind !== 'night' || !scene.wayOut) throw new Error('no way out')
    const shelter = cellCentreWorld(level.strongpoint, level.cellWorldMetres)
    const heli = view.entities.find((e) => e.asset === 'vehicle.helicopter')!
    expect(scene.wayOut.pad).toEqual(padOf(heli.at, view.entities.find((e) => e.asset === 'building.strongpoint')!.facing).pad)
    const starts: string[] = []
    for (const [dx, dz] of [[0, 30], [-60, -10], [45, 80]] as const) {
      for (const yaw of [0, 2.1, -2.3]) {
        const eye = { at: { x: shelter.x + dx, y: 1.65, z: shelter.z + dz }, yaw }
        const fly = createFlight()
        fly(view.entities.filter((e) => e.asset !== 'vehicle.helicopter'), 0, eye)
        const heard = heardFlight(scene.wayOut, { ...eye.at, yaw })
        // The player turns away and walks on after the last pull: the line in was chosen.
        const later = { at: { x: eye.at.x + 7, y: 1.65, z: eye.at.z - 5 }, yaw: yaw + 1.3 }
        let was = 0
        for (const seconds of [0, 5, 15, 30, HELI_FLIGHT.seconds]) {
          const drawn = fly(view.entities, seconds - was, seconds === 0 ? eye : later).find((e) => e.asset === 'vehicle.helicopter')!
          was = seconds
          const at = heard(seconds)
          expect(Math.hypot(drawn.at.x - at.x, drawn.at.y - at.y, drawn.at.z - at.z), `${dx},${dz} ${yaw} at ${seconds} s`).toBeLessThan(0.01)
        }
        // It starts in front of that look, HELI_FLIGHT.aside or so off it, as the eye sees it.
        const start = heard(0)
        const across = Math.atan2((start.x - eye.at.x) * Math.cos(yaw) - (start.z - eye.at.z) * Math.sin(yaw), -(start.x - eye.at.x) * Math.sin(yaw) - (start.z - eye.at.z) * Math.cos(yaw))
        expect(Math.abs(across), `${dx},${dz} ${yaw}`).toBeLessThan(HELI_FLIGHT.aside * 1.5)
        starts.push(`${Math.round(start.x)},${Math.round(start.z)}`)
      }
    }
    // Nine eyes, nine lines in: none of them is the one landing line the ear followed before.
    expect(new Set(starts).size).toBe(9)
  })

  // Sound eleven (round ten's not-done: "the rotor flies its 40 s from that moment, while the picture shows it already part
  // way or waiting on the pad"): the ear keeps the screen's clock (flight.ts createFlight) from the first frame.
  it("keeps the flight's clock as the screen does: from the frame the helicopter comes, or already landed when it was there on the first", () => {
    const flight = padOf({ x: 0, y: 0, z: 0 }, 0)
    // The door opens at 3 s; the sound's engine may start any time later, and hears 4 s flown at 7 s.
    const clock = createFlightClock()
    expect(clock(undefined, 0)?.flown).toBeUndefined()
    expect(clock(flight, 3)?.flown).toBe(0)
    expect(clock(flight, 7)?.flown).toBe(4)
    // The page opened with the door already open: on its pad, as the screen draws it.
    const reopened = createFlightClock()
    expect(reopened(flight, 100)?.flown).toBe(Infinity)
    expect(reopened(flight, 130)?.flown).toBe(Infinity)
    // As the screen would draw it from such a first frame.
    const screen = createFlight()
    const heli = { key: 'helicopter', asset: 'vehicle.helicopter', at: { x: 0, y: 0, z: 0 }, facing: 0, clip: 'idle', clipTime: 0, scale: 1, length: null, tint: 'none' } as const
    const drawn = screen([heli], 1 / 60, { at: { x: 30, y: 1.6, z: 30 }, yaw: 0 }).find((e) => e.asset === 'vehicle.helicopter')!
    expect(drawn.clip).toBe('heliWait')
    const path = heardFlight(flight, null)
    expect(path(Infinity)).toEqual(path(HELI_FLIGHT.seconds))
  })
})

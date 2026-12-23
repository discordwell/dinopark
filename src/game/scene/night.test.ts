/** The hand-lamp behind an unpowered station's shutters (R88, R102): its mark sits on the station's own lamp. */
import { describe, expect, test } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import { HAND_LAMP } from '../../core/data/look.ts'
import { handLamps, underGround } from './night.ts'
import { handLampPrint } from './marks.ts'

const station = (clip: EntityView['clip'], facing: number, clipTime: number): EntityView =>
  ({ key: 'station:5', asset: 'station.security', at: { x: 40, y: 0, z: 60 }, facing, clip, clipTime, scale: 1, length: null, tint: 'none' })

describe('hand-lamp', () => {
  test('only an unpowered station has one, inside its own footprint, whichever way it faces', () => {
    expect(handLamps([station('empty', 0, 0), station('staffed', 0, 0)])).toEqual([])
    for (const facing of [0, Math.PI / 2, Math.PI]) {
      const [lamp, ...more] = handLamps([station('unpowered', facing, 1)])
      expect(more).toEqual([])
      // The lamp stands behind the station's front shutters: on the side the station faces.
      const front = { x: Math.sin(facing), z: Math.cos(facing) }
      expect((lamp!.x - 40) * front.x + (lamp!.z - 60) * front.z).toBeGreaterThan(1)
    }
  })

  test("walks with the station's clip, not a clock of its own", () => {
    const at = (t: number) => handLamps([station('unpowered', 0, t)])[0]!
    expect(at(0.5).x).not.toBeCloseTo(at(3).x, 1)
    expect(at(0.5).x).toBeCloseTo(at(5.5).x, 5)
  })

  test('its mark fades in from a distance, leaving the lit cage to carry it up close', () => {
    const value = (metres: number) => {
      let most = 0
      handLampPrint(metres, 0, 0, (_r, _u, _w, _h, v) => { most = Math.max(most, v) })
      return most
    }
    expect(value(HAND_LAMP.nearFrom - 1)).toBe(0)
    expect(value((HAND_LAMP.nearFrom + HAND_LAMP.nearFull) / 2)).toBeGreaterThan(0)
    expect(value((HAND_LAMP.nearFrom + HAND_LAMP.nearFull) / 2)).toBeLessThan(value(HAND_LAMP.nearFull + 1))
  })
})

describe('a light under the ground', () => {
  test('is one with a metre of ground over it: a lamp on a sunk floor burns in the open, a keeper room\'s under it does not', () => {
    const gorge = (x: number): number => (x < 100 ? -5.4 : 0)
    expect(underGround([50, -2.5, 0], gorge)).toBe(false)
    expect(underGround([150, -3, 0], gorge)).toBe(true)
    expect(underGround([50, -8.4, 0], gorge)).toBe(true)
    // A flare thrown down into a sunk pen lay lit and lit nothing.
    expect(underGround([20, -2.9, 0], () => -3)).toBe(false)
  })
})

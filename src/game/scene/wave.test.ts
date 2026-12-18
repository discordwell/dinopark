import { describe, expect, it } from 'vitest'
import type { EntityView, FirstPersonView, LampView } from '../../contract/view.ts'
import { RELAY_LOOK } from '../../core/data/look.ts'
import { createLampWave } from './wave.ts'

const lamp = (i: number, on: boolean): LampView => ({ key: `lamp:${i}`, at: { x: 10 * i, y: 4, z: 0 }, colour: 0xffffff, on })
const post = (i: number, on: boolean): EntityView => ({ key: `lamp:${i}`, asset: 'prop.lamp', at: { x: 10 * i, y: 0, z: 0 }, facing: 0, clip: on ? 'on' : 'dead', clipTime: 0, scale: 1, length: null, tint: 'none' })
const view = (on: boolean): FirstPersonView =>
  ({ camera: { at: { x: 0, y: 1.65, z: 0 } }, lamps: [1, 2, 3].map((i) => lamp(i, on)), entities: [1, 2, 3].map((i) => post(i, on)) }) as unknown as FirstPersonView
const lit = (v: FirstPersonView) => v.lamps.filter((l) => l.on).map((l) => l.key)

describe('R87: the lamps a relay feeds come on one after another away from you', () => {
  it('nearest first, a step apart, the post and its light together; a lamp lit at the start is lit at once', () => {
    const wave = createLampWave()
    expect(lit(wave(view(false), 0))).toEqual([])
    const step = RELAY_LOOK.lampEverySeconds
    expect(lit(wave(view(true), 1))).toEqual(['lamp:1'])
    const mid = wave(view(true), 1 + step * 1.5)
    expect(lit(mid)).toEqual(['lamp:1', 'lamp:2'])
    expect(mid.entities.map((e) => e.clip)).toEqual(['on', 'on', 'dead'])
    expect(lit(wave(view(true), 1 + step * 2.5))).toEqual(['lamp:1', 'lamp:2', 'lamp:3'])
    expect(lit(createLampWave()(view(true), 5))).toEqual(['lamp:1', 'lamp:2', 'lamp:3'])
  })
  it('R95(c): in the order the view gives, toward the station the relay wakes, not by distance', () => {
    const wave = createLampWave()
    const led = (on: boolean): FirstPersonView => {
      const v = view(on)
      // The farthest lamp leads (it lies on the way to the station), then the nearest.
      return { ...v, lamps: v.lamps.map((l, i) => ({ ...l, lead: [2, 1, 0][i]! })) }
    }
    wave(led(false), 0)
    const step = RELAY_LOOK.lampEverySeconds
    expect(lit(wave(led(true), 1))).toEqual(['lamp:3'])
    expect(lit(wave(led(true), 1 + step * 1.5))).toEqual(['lamp:2', 'lamp:3'])
  })
})

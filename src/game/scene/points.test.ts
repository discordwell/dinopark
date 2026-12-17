/** Lights seen through the dark (R57, src/game/scene/points.ts): a dead lamp shows nothing, a dead relay blinks red, a lit one is steady white. */
import { describe, expect, test } from 'vitest'
import type { EntityView, LampView } from '../../contract/view.ts'
import { FAR_LIGHTS } from '../../core/data/look.ts'
import { blinkOn, farLights } from './points.ts'
import { entityLights } from './night.ts'

const lamp = (key: string, on: boolean): LampView => ({ key, at: { x: 1, y: 7, z: 2 }, colour: 0, on })
const thing = (key: string, asset: EntityView['asset'], clip: EntityView['clip']): EntityView =>
  ({ key, asset, at: { x: 100, y: 0, z: 0 }, facing: 0, clip, clipTime: 0, scale: 1, length: null, tint: 'none' })

describe('far lights', () => {
  test('a lit lamp is a point, a dead one is none: the walk without power is a gap', () => {
    const lights = farLights([], [lamp('lamp:1', true), lamp('lamp:2', false)], [])
    expect(lights).toHaveLength(1)
    expect(lights[0]![3]).toBe('lamp')
  })

  test("the opening's stage lights light the set but show no point: a white star over the pair was the bug", () => {
    expect(farLights([], [lamp('lamp:opening:pair', true), lamp('lamp:opening:tunnel:0', true)], [])).toEqual([])
  })

  test("the console's screens light the dome in the opening and are dark when dead", () => {
    expect(entityLights(thing('opening:console', 'bunker.console', 'idle'))).toHaveLength(1)
    expect(entityLights(thing('bunker:console', 'bunker.console', 'dead'))).toEqual([])
  })

  test("a relay's lantern is a red blinking point while dead and a white one once on", () => {
    const [dead] = farLights([], [], [thing('beacon:0', 'marker.relay', 'dead')])
    const [on] = farLights([], [], [thing('beacon:0', 'marker.relay', 'on')])
    expect(dead![3]).toBe('relayDead')
    expect(on![3]).toBe('relayOn')
    expect(dead![1]).toBeGreaterThan(9)
    expect(FAR_LIGHTS.kinds.relayDead.red && !FAR_LIGHTS.kinds.relayOn.red).toBe(true)
  })

  test('a red carried light is a beacon, a burning flare too', () => {
    const lights = farLights([[0, 5, 0, -6], [0, 3, 0, 5]], [lamp('flare:1', true)], [])
    expect(lights.map((l) => l[3])).toEqual(['beacon', 'lamp', 'beacon'])
  })

  test("a dead relay's blink is on half the time and steady kinds are always on", () => {
    const hz = FAR_LIGHTS.kinds.relayDead.blinkHz
    expect(blinkOn('relayDead', 0.1 / hz)).toBe(true)
    expect(blinkOn('relayDead', 0.6 / hz)).toBe(false)
    expect(blinkOn('lamp', 0.6 / hz)).toBe(true)
  })
})

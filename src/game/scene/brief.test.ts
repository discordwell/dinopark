/** The brief lights (src/game/scene/brief.ts): a burning flare comes first, a relay pops only when it turns on. */
import { describe, expect, test } from 'vitest'
import { Vector3 } from 'three'
import type { EntityView, FirstPersonView } from '../../contract/view.ts'
import { NIGHT_LIGHTS } from '../../core/data/look.ts'
import { createBriefLights } from './brief.ts'

const thing = (key: string, asset: EntityView['asset'], clip: EntityView['clip'] = null): EntityView =>
  ({ key, asset, at: { x: 10, y: 0, z: 10 }, facing: 0, clip, clipTime: 0, scale: 1, length: null, tint: 'none' })
const frame = (entities: EntityView[], flares: number): FirstPersonView => ({
  mode: 'breach',
  entities,
  lamps: Array.from({ length: flares }, (_, i) => ({ key: `flare:${i}`, at: { x: 50, y: 1, z: 50 }, colour: 0, on: true })),
} as unknown as FirstPersonView)

describe('brief lights', () => {
  test('a burning flare outranks the nearer broken bay alarm', () => {
    const lights = createBriefLights([thing('pen:0:broken', 'fence.broken')]).frame(frame([], 1), new Vector3(10, 1.7, 10), 0)
    expect(lights.map((l) => l.colour)).toEqual([NIGHT_LIGHTS.flare.colour, NIGHT_LIGHTS.alarm.colour])
  })

  test('a relay pops when it turns on, not when it was on as the screen opened, and the pop fades', () => {
    const eye = new Vector3()
    const brief = createBriefLights([])
    expect(brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'dead')], 0), eye, 0)).toEqual([])
    const popped = brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'on')], 0), eye, 1)
    expect(popped.map((l) => l.colour)).toEqual([NIGHT_LIGHTS.relayOn.colour])
    expect(brief.frame(frame([thing('relay:1', 'relay.box', 'on'), thing('relay:2', 'relay.box', 'on')], 0), eye, 1 + NIGHT_LIGHTS.relayOn.seconds)).toEqual([])
  })
})

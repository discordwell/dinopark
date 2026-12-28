/** R432: what he had set by a road for those who sat there stands on, is taken up from there by the garden's own way, and nothing new is set there. */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import { campsAt } from '../../core/areas/campsOut.ts'
import { playIsle } from '../../core/areas/play.ts'
import { ROAD_DRAWN, ROAD_KINDS, roadAfter, roadSpots } from '../../core/areas/roadThings.ts'
import { waysOn, type Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { ROAD_UP } from '../../core/view/campWords.ts'
import { roadHand, roadThingLights, roadThingView } from './roadHand.ts'

const isle: Isle = playIsle(5, landingZoo(5), 'sensible', 10, { breeds: 'none' }).isle, { by } = campsAt(isle)[0]!, ways = waysOn(isle), mid = ways.sits(by), spots = roadSpots(ways, by)

describe('the hand by the road', () => {
  it('takes up what is under it for what it brings, and is the garden’s own over anything else', () => {
    const has = roadAfter(isle, { do: 'byRoad', by, kind: 'flowers', ink: 2 })!.isle
    expect(roadHand(has, 'take', spots.flowers)).toMatchObject({ act: { by, kind: 'flowers', ink: null }, text: ROAD_UP.flowers, priceM: -SCENERY.flowers.priceM })
    expect(roadHand(has, 'take', { x: spots.flowers.x + 300, z: spots.flowers.z })).toBeNull()
    expect(roadHand(isle, 'take', mid)).toBeNull()
    expect(roadHand(has, 'bench', mid)).toBeNull()
    expect(roadHand(has, null, mid)).toBeNull()
  })
  it('draws each in an asset there is, and his lamp lights its ground', () => {
    for (const kind of ROAD_KINDS) {
      const v = roadThingView(ways, { by, kind, ink: 1 })
      expect(assetSpec(v.asset).name).toBe(kind === 'roof' ? 'camp.roof' : `garden.${kind}`)
      expect(v.scale).toBe(ROAD_DRAWN[kind].scale)
    }
    expect(roadThingLights(ways, [{ by, kind: 'lamp', ink: 1, day: 0 }]).map((l) => [l.x, l.z])).toEqual([[spots.lamp.x, spots.lamp.z], [spots.lamp.x, spots.lamp.z]])
    expect(roadThingLights(ways, [{ by, kind: 'bench', ink: 1, day: 0 }])).toEqual([])
  })
})

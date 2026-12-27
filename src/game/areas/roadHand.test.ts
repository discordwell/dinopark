/** R432, point 4: with a thing of the garden's in the hand, over the people by the road or the ground beside them, he finds out that he can build for them; and they use it. */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { CampOut } from '../../core/areas/campsOut.ts'
import { campsAt } from '../../core/areas/campsOut.ts'
import { playIsle } from '../../core/areas/play.ts'
import { ROAD_DRAWN, ROAD_KINDS, roadAfter, roadSpots } from '../../core/areas/roadThings.ts'
import type { Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { SITS } from '../../core/data/landmarks.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { CAMP_SAYS, CAMP_TOLD, ROAD_SAYS } from '../../core/view/campWords.ts'
import { createCamps } from './camps.ts'
import { placeUnder, roadHand, roadThingLights, roadThingView, seatOn } from './roadHand.ts'

const isle: Isle = playIsle(5, landingZoo(5), 'sensible', 10, { breeds: 'none' }).isle, { by } = campsAt(isle)[0]!, mid = { x: SITS[by][0], z: SITS[by][1] }

describe('the hand by the road', () => {
  it('is for them over the people and over the ground beside them, and the garden’s own elsewhere', () => {
    for (const p of [mid, { x: mid.x + 9, z: mid.z }, { x: mid.x, z: mid.z - 14 }]) expect(placeUnder(isle, p) === by || areaOver(p)).toBe(true)
    expect(roadHand(isle, 'bench', 1, mid)).toMatchObject({ act: { do: 'byRoad', by, kind: 'bench', ink: 1 }, priceM: SCENERY.bench.priceM, bad: false, text: ROAD_SAYS.sets.bench })
    expect(roadHand(isle, null, 1, mid)).toBeNull()
    expect(roadHand(isle, 'bench', 1, null)).toBeNull()
    expect(roadHand(isle, 'bench', 1, { x: mid.x + 300, z: mid.z })).toBeNull()
    // Within an area it is the area's garden, however near.
    const s = areaSpec('landing')
    expect(placeUnder(isle, { x: s.x + 100, z: s.z + 100 })).toBeNull()
  })
  it('shows the thing where it would stand, and says of any other that there is no room for it', () => {
    const [ghost] = roadHand(isle, 'lamp', 1, mid)!.ghost
    expect(ghost).toMatchObject({ asset: 'garden.lamp', tint: 'ghostOk', at: { x: roadSpots(by).lamp.x, z: roadSpots(by).lamp.z } })
    for (const kind of ['fountain', 'statue', 'hedge'] as const) expect(roadHand(isle, kind, 0, mid)).toMatchObject({ act: null, bad: true, text: ROAD_SAYS.only })
  })
  it('says when they have it already, changes its colour, and takes up what is under it for what it brings', () => {
    const has = roadAfter(isle, { do: 'byRoad', by, kind: 'flowers', ink: 2 })!.isle, spot = roadSpots(by).flowers
    expect(roadHand(has, 'flowers', 2, mid)).toMatchObject({ act: null, bad: true, text: ROAD_SAYS.has })
    expect(roadHand(has, 'flowers', 3, mid)).toMatchObject({ text: ROAD_SAYS.other, bad: false })
    expect(roadHand(has, 'take', 0, spot)).toMatchObject({ act: { kind: 'flowers', ink: null }, text: ROAD_SAYS.up.flowers, priceM: -SCENERY.flowers.priceM })
    expect(roadHand(isle, 'take', 0, mid)).toMatchObject({ act: null, text: ROAD_SAYS.nothing })
  })
  it('draws each in an asset there is, and his lamp lights its ground', () => {
    for (const kind of ROAD_KINDS) {
      const v = roadThingView({ by, kind, ink: 1 })
      expect(assetSpec(v.asset).name).toBe(kind === 'roof' ? 'camp.roof' : `garden.${kind}`)
      expect(v.scale).toBe(ROAD_DRAWN[kind].scale)
    }
    expect(roadThingLights([{ by, kind: 'lamp', ink: 1, day: 0 }]).map((l) => [l.x, l.z])).toEqual([[roadSpots(by).lamp.x, roadSpots(by).lamp.z], [roadSpots(by).lamp.x, roadSpots(by).lamp.z]])
    expect(roadThingLights([{ by, kind: 'bench', ink: 1, day: 0 }])).toEqual([])
  })
})
function areaOver(p: { readonly x: number; readonly z: number }): boolean { return isle.areas.some((a) => { const s = areaSpec(a.id); return p.x >= s.x && p.x < s.x + 720 && p.z >= s.z && p.z < s.z + 480 }) }

describe('the evening after', () => {
  const page = (x: number, z: number, y: number) => ({ x: (x - mid.x) * 10 + 500, y: (z - mid.z) * 10 + 500 - y * 8 })
  const shown = (kind: CampOut['kind'], more: Partial<CampOut>) => { const c = createCamps(() => 2); c.frame([{ kind, by, at: mid, nth: 0, after: false, has: ['bench'], ...more }], 0.1, 0.1, 60, false); return c }
  it('somebody sits on the bench, wherever that stands, and the rest are where they were', () => {
    const near = (p: { readonly x: number; readonly z: number }): boolean => Math.hypot(p.x - seatOn(by, 0).x, p.z - seatOn(by, 0).z) < ROAD_DRAWN.bench.half
    const on = (kind: CampOut['kind'], more: Partial<CampOut> = {}): string[] => shown(kind, more).where().filter(near).map((w) => w.who)
    expect(on('kettle')).toEqual(['him'])
    expect(on('kite')).toEqual(['coat'])
    expect(on('gramophone', { told: 'bench' })).toEqual(['leads', 'follows'])
    expect(on('gramophone')).toEqual([])
    expect(on('easel', { nth: 2 })).toEqual(['painter'])
    expect(on('kettle', { has: ['lamp'] })).toEqual([])
  })
  it('one of them says what is new, and the other his own line', () => {
    const c = shown('kettle', { told: 'bench' }), press = (who: string): string => { const w = c.where().find((x) => x.who === who)!; c.press(page(w.x, w.z, 1.7), page); return c.says()!.text }
    expect(press('her')).toBe(`“${CAMP_TOLD.kettle.bench}”`)
    expect(press('him')).toBe(`“${CAMP_SAYS.kettle[1]![0]}”`)
  })
})

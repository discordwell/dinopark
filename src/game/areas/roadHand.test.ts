/** R432, point 4: he may build for the people by the road, from the card that opens as he presses one of them or with a thing of the garden's in the hand; and they use it. */
import { describe, expect, it } from 'vitest'
import { assetSpec } from '../../contract/asset-names.ts'
import type { CampOut } from '../../core/areas/campsOut.ts'
import { campsAt } from '../../core/areas/campsOut.ts'
import { playIsle } from '../../core/areas/play.ts'
import { ROAD_DRAWN, ROAD_KINDS, roadAfter, roadSpots } from '../../core/areas/roadThings.ts'
import type { Isle } from '../../core/areas/state.ts'
import { landingZoo } from '../../core/areas/zoo.ts'
import { areaSpec } from '../../core/data/areas.ts'
import { sitsAt } from '../../core/data/landmarks.ts'
import { SCENERY } from '../../core/data/scenery.ts'
import { ROAD_SAYS } from '../../core/view/campWords.ts'
import { createCamps } from './camps.ts'
import { cardAct, placeUnder, roadCard, roadHand, roadThingLights, roadThingView, seatOn } from './roadHand.ts'

const isle: Isle = playIsle(5, landingZoo(5), 'sensible', 10, { breeds: 'none' }).isle, { by } = campsAt(isle)[0]!, mid = { x: sitsAt(by)[0], z: sitsAt(by)[1] }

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

describe('their card', () => {
  const buttons = (i: Isle): string[] => [...roadCard(i, by, '').matchAll(/<button [^>]*>(.*?)<\/button>/g)].map((m) => m[1]!.replace(/<[^>]+>/g, ''))
  it('has the four things with their prices, each from its own button; and one that stands there with what it brings back', () => {
    expect(buttons(isle)).toEqual(['A bench $50K', 'A lamp $80K', 'A small roof $300K', 'Flowers $30K'])
    const set = roadAfter(isle, cardAct(isle, by, 'bench'))!.isle
    expect(set.byRoad).toMatchObject([{ by, kind: 'bench' }])
    expect(buttons(set)[0]).toBe('Take up the bench +$50K')
    expect(roadAfter(set, cardAct(set, by, 'bench'))!.isle.byRoad).toBeUndefined()
  })
  it('does not sell him what he cannot pay', () => {
    expect(roadCard({ ...isle, cashM: 0.06 }, by, '').match(/ disabled/g)).toHaveLength(2)
  })
})

describe('the bench he sets for them', () => {
  const near = (p: { readonly x: number; readonly z: number }): boolean => Math.hypot(p.x - seatOn(by, 0).x, p.z - seatOn(by, 0).z) < ROAD_DRAWN.bench.half
  /** One of the camps for so many seconds, and who sits on the bench after them; the bench is there from the first second on, or from `set`. */
  const play = (kind: CampOut['kind'], seconds: number, set = 0) => {
    const c = createCamps(() => 2), on: string[][] = [], paths = new Map<string, { x: number; z: number }[]>()
    for (let s = 0; s < seconds; s += 0.1) {
      c.frame([{ kind, by, at: mid, nth: 1, after: false, ...(s >= set ? { has: ['bench'] as const } : {}) }], 0.1, 0.1, 60, false)
      on.push(c.where().filter(near).map((w) => w.who))
      for (const w of c.where()) paths.set(w.who, [...(paths.get(w.who) ?? []), w])
    }
    return { on, paths, c }
  }
  it('has somebody on it, and the rest are where they were', () => {
    expect(play('kettle', 0.2).on.at(-1)).toEqual(['him'])
    expect(play('kite', 0.2).on.at(-1)).toEqual(['coat'])
    expect(play('gramophone', 0.2).on.at(-1)).toEqual([])
  })
  it('is gone to on foot as it is set, by no jump, and those who dance or paint go back after a while', () => {
    for (const [kind, who] of [['kettle', 'him'], ['kite', 'coat'], ['gramophone', 'leads'], ['easel', 'painter']] as const) {
      const { on, paths } = play(kind, 26, 2), path = paths.get(who)!
      expect(on[15], kind).toEqual([])
      expect(on[90], `${kind}, seven seconds later`).toContain(who)
      if (kind === 'gramophone' || kind === 'easel') expect(on[190], `${kind}, back`).toEqual([])
      expect(Math.max(...path.slice(1).map((p, i) => Math.hypot(p.x - path[i]!.x, p.z - path[i]!.z))), `${kind}: the longest step of a tenth of a second`).toBeLessThan(2.2)
    }
  })
  it('is spoken of by nobody', () => {
    const page = (x: number, z: number, y: number) => ({ x: (x - mid.x) * 10 + 500, y: (z - mid.z) * 10 + 500 - y * 8 }), { c } = play('kettle', 8, 1)
    for (const w of c.where()) { expect(c.press(page(w.x, w.z, 1.7), page)).toBe(by); expect(c.says()).toBeNull() }
  })
})

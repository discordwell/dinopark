import { describe, expect, it } from 'vitest'
import { penPlaque, plaqueResident } from '../../assets/looks/brochure/exhibits.ts'
import type { EntityView, GuestView, PenPlan } from '../../contract/view.ts'
import { penId } from '../../core/ids.ts'
import { dressPens, onDecks } from './dayPens.ts'

const M = 24
const entity = (key: string, asset: EntityView['asset'], x: number, z: number, facing = 0): EntityView => ({ key, asset, variant: 0, at: { x, y: 0, z }, length: null, facing, clip: null, clipTime: 0, scale: 1, tint: 'none' })
const pen = (id: number, species: PenPlan['species'], x: number, z: number, span: number, unseen = false): PenPlan => ({ pen: penId(id), species, x, z, span, tier: 1, hungry: false, watched: false, defectFound: false, unseen, animal: `pen:${id}:animal`, feeding: null, weekChance: 0, breakoutCostM: 0 })

describe('the day pens on the plan (art/day-pens)', () => {
  // A stegosaurus west of a dilophosaurus, each 4 cells square, a deck in the cell south of each looking into it.
  const pens = [pen(1, 'stegosaurus', 0, 0, 96, true), pen(2, 'dilophosaurus', 144, 0, 96)]
  const entities = [
    entity('pen:1:gate', 'gate.pen', 48, 96),
    entity('pen:2:gate', 'gate.pen', 192, 96),
    entity('view:1', 'platform.deck', 60, 108, Math.atan2(48 - 60, 48 - 108)),
    entity('view:2', 'platform.deck', 204, 108, Math.atan2(192 - 204, 48 - 108)),
  ]

  it('paints each gate with its animal and number, and hangs the closed eye only on an unseen pen where pennants are shown', () => {
    const shown = dressPens(entities, pens, true)
    expect(shown[0]!.variant).toBe(penPlaque('stegosaurus', 2, true))
    expect(shown[1]!.variant).toBe(penPlaque('dilophosaurus', 3, false))
    expect(plaqueResident(shown[1]!.variant ?? 0)).toBe('dilophosaurus')
    // Demo day and paper: no pennant.
    expect(dressPens(entities, pens, false)[0]!.variant).toBe(penPlaque('stegosaurus', 2, false))
  })

  it('loads a deck with browse for a plant-eater and a haunch for a hunter, and keeps every key and place', () => {
    const shown = dressPens(entities, pens, true)
    expect(shown.map((e) => e.variant).slice(2)).toEqual([1, 0])
    expect(shown.map((e) => [e.key, e.at])).toEqual(entities.map((e) => [e.key, e.at]))
  })

  it('stands up to four guests stopped by a deck at its rail, and leaves walkers and the fifth as they were', () => {
    // Stopped in the walk cell (2, 5) south of deck 1's cell (2, 4), facing north (-z) at it.
    const stopped = (i: number): GuestView => ({ x: 60 + i, z: 132, facing: Math.PI, variant: i, clip: 'idle' })
    const guests = [stopped(0), { x: 10, z: 200, facing: 0, variant: 9 }, stopped(1), stopped(2), stopped(3), stopped(4)]
    const out = onDecks(guests, entities, M)
    const onDeck = out.filter((g) => g.y !== undefined)
    expect(onDeck.map((g) => g.variant)).toEqual([0, 1, 2, 3])
    for (const g of onDeck) expect(Math.hypot(g.x - 60, g.z - 108)).toBeLessThan(M / 2)
    expect(out[1]).toEqual(guests[1])
    expect(out[5]).toEqual(guests[5])
  })
})

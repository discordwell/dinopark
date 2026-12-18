import { describe, expect, it } from 'vitest'
import type { EntityView, PenPlan } from '../../contract/view.ts'
import { penId } from '../../core/ids.ts'
import { penExhibits } from './exhibits.ts'

const entity = (key: string, asset: EntityView['asset'], x: number, z: number): EntityView => ({ key, asset, variant: 0, at: { x, y: 0, z }, length: null, facing: 0, clip: null, clipTime: 0, scale: 1, tint: 'none' })
const pen = (id: number, species: PenPlan['species'], x: number, z: number, span: number): PenPlan => ({ pen: penId(id), species, x, z, span, tier: 1, hungry: false, watched: false, defectFound: false, unseen: false, animal: `pen:${id}:animal`, feeding: null, weekChance: 0, breakoutCostM: 0 })

describe('a pen on the plan is its animal\'s exhibit', () => {
  const still = [
    entity('pen:1:ground', 'ground.pen', 96, 96),
    entity('pen:2:ground', 'ground.pen', 240, 96),
    entity('terrain:5:tree:0', 'plant.sea-almond', 100, 100),
    entity('terrain:9:tree:0', 'plant.sea-almond', 400, 400),
    entity('walk:3', 'ground.path', 60, 60),
  ]
  const pens = [pen(1, 'velociraptor', 72, 72, 48), pen(2, 'velociraptor', 216, 72, 48)]

  it('replaces the plain floor and the meadow trees inside the fence, and nothing else', () => {
    const out = penExhibits()(still, pens, still)
    expect(out.filter((e) => e.asset === 'ground.pen')).toEqual([])
    expect(out.filter((e) => e.asset === 'ground.exhibit').map((e) => [e.at.x, e.at.z, e.scale])).toEqual([[96, 96, 2], [240, 96, 2]])
    expect(out.some((e) => e.key === 'terrain:5:tree:0')).toBe(false)
    expect(out.some((e) => e.key === 'terrain:9:tree:0')).toBe(true)
    expect(out.some((e) => e.key === 'walk:3')).toBe(true)
  })

  it('gives two pens of one animal different layouts, and the same pen the same layout every frame', () => {
    const lay = penExhibits()
    const first = lay(still, pens, still).filter((e) => e.asset === 'ground.exhibit')
    const again = lay(still, pens, still).filter((e) => e.asset === 'ground.exhibit')
    expect(first[0]!.variant).not.toBe(first[1]!.variant)
    expect(again.map((e) => e.key)).toEqual(first.map((e) => e.key))
  })

  it('leaves a plan with no pens as it is', () => {
    expect(penExhibits()(still, [], still)).toBe(still)
  })
})

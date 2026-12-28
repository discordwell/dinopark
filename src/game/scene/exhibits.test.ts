import { describe, expect, it } from 'vitest'
import type { EntityView } from '../../contract/view.ts'
import type { PenId } from '../../contract/ids.ts'
import { exhibitsAtNight, exhibitsOnPaper } from './exhibits.ts'

const e = (key: string, asset: string, x = 0, z = 0): EntityView =>
  ({ key, asset, at: { x, y: 0, z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' }) as unknown as EntityView
const pens = [{ pen: 3 as PenId, species: 'velociraptor' as const, x: 48, z: 48, span: 72 }]

describe('art/exhibits at night (round eight step 4)', () => {
  // The brief: "the pens at night are the exhibits built by day"; the night drew a plain dark floor and seeded bushes.
  it('lays the pen\'s own exhibit where its floor and the dressing\'s pen scatter were, and keeps its fence, gate and the rest', () => {
    const night = exhibitsAtNight([e('pen:3:ground', 'ground.pen', 84, 84), e('pen:400:tree', 'plant.palm', 60, 60), e('pen:401:2', 'plant.fern', 70, 70), e('pen:3:gate', 'gate.pen', 84, 48), e('pen:3:fence:north:0', 'fence.chain', 84, 48), e('lamp:9', 'prop.lamp')], pens)
    const keys = night.map((x) => x.key)
    expect(night.some((x) => x.asset === 'ground.pen')).toBe(false)
    expect(keys).not.toContain('pen:400:tree')
    expect(keys).not.toContain('pen:401:2')
    expect(keys).toEqual(expect.arrayContaining(['pen:3:gate', 'pen:3:fence:north:0', 'lamp:9']))
    const exhibit = night.find((x) => x.asset === 'ground.exhibit')!
    expect(exhibit.key.startsWith('pen:3:exhibit:')).toBe(true)
    expect(exhibit.at).toMatchObject({ x: 84, z: 84 })
    expect(exhibit.scale).toBe(3)
  })

  it('keeps the squares his glass goes through free of what stands in the pen, as by day (R438)', () => {
    const rib = (x: number) => ({ at: { x, z: 84 }, right: { x: 0, z: 1 } }), own = { glass: [{ of: { pen: 3 }, ribs: [50, 53, 56, 59, 62, 65, 68, 71, 74, 77].map(rib) }] } as unknown as Parameters<typeof exhibitsAtNight>[2]
    const variant = (o?: typeof own, more: EntityView[] = []): number => exhibitsAtNight([e('pen:3:ground', 'ground.pen', 84, 84), ...more], pens, o).find((x) => x.asset === 'ground.exhibit')!.variant!
    expect(variant(own)).toBe(variant(undefined, [e('t:0', 'tunnel.glass', 60, 84), e('t:1', 'tunnel.glass', 76, 84)]))
    expect(variant(own)).not.toBe(variant())
  })

  it('puts each building on its service court in place of its walk square', () => {
    const night = exhibitsAtNight([e('pave:square:44', 'ground.path', 12 + 24 * 14, 12 + 24), e('pave:9', 'ground.path')], pens)
    expect(night.find((x) => x.key === 'pave:square:44:pad')).toMatchObject({ asset: 'ground.service-road', variant: 16 })
    expect(night.some((x) => x.key === 'pave:9')).toBe(true)
  })

  it('takes the day\'s exhibits onto the map in your hands, the meadow trees inside the fence giving way', () => {
    const paper = exhibitsOnPaper([e('pen:3:ground', 'ground.pen', 84, 84), e('terrain:77:tree:0', 'plant.palm', 60, 60), e('terrain:78:tree:0', 'plant.palm', 10, 10)], pens)
    expect(paper.map((x) => x.asset)).toEqual(['plant.palm', 'ground.exhibit'])
    expect(paper[0]!.key).toBe('terrain:78:tree:0')
  })

  it('leaves a scenery with no pen records as it is', () => {
    const list = [e('pen:3:ground', 'ground.pen')]
    expect(exhibitsAtNight(list, undefined)).toBe(list)
    expect(exhibitsOnPaper(list, [])).toBe(list)
  })
})

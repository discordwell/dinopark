import { describe, expect, it } from 'vitest'
import type { SiteCell } from '../../contract/ids.ts'
import type { EntityView } from '../../contract/view.ts'
import { leftScenery, walkStretches } from './left.ts'

const cell = (x: number, y: number) => (x + y * 30) as SiteCell
const still = (key: string, asset: EntityView['asset'], x: number, z: number): EntityView => ({ key, asset, at: { x, y: 0, z }, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none' })

describe('what the day left behind, at night (art/left)', () => {
  it('lays the walk as runs of joined cells, split where it jumps', () => {
    const runs = walkStretches([cell(2, 5), cell(3, 5), cell(4, 5), cell(9, 9), cell(9, 10)], 24)
    expect(runs.map((r) => r.length)).toEqual([3, 2])
    expect(runs[0]![0]).toMatchObject({ x: 60, z: 132 })
  })

  it('lays six belongings on a clear 192 m of walk, and none on a lamp in the way', () => {
    const walk = Array.from({ length: 9 }, (_, i) => cell(i + 1, 5))
    const left = (standing: EntityView[]) => leftScenery(walk, 24, standing).filter((e) => e.asset === 'prop.left')
    expect(left([]).length).toBe(6)
    const first = left([])[0]!
    const blocked = left([still('lamp', 'prop.lamp', first.at.x, first.at.z)])
    expect(blocked.every((e) => Math.hypot(e.at.x - first.at.x, e.at.z - first.at.z) > 1)).toBe(true)
  })
})

import { portrait } from './wildlife.ts'
import { expect, it } from 'vitest'
import { Mesh } from 'three'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'
import { banner, tile } from './index.ts'

it('turns the banner over around its own sheet centre in either look', () => {
  for (const look of ['builder', 'breach'] as const) {
    const lamp = getAsset('prop.lamp', assetSpec('prop.lamp').size, 0, look)
    const g = (lamp.root as Mesh).geometry
    const ink = g.getAttribute('paint'), uv = g.getAttribute('uv')
    const rect = look === 'breach' ? portrait(0) : banner
    const left = rect[0] / 1024, right = (rect[0] + rect[2]) / 1024
    let printed = 0
    for (let i = 0; i < ink.count; i++) {
      if (ink.getW(i) !== (look === 'breach' ? tile.ad : tile.print)) continue
      printed++
      expect(-ink.getX(i) - uv.getX(i)).toBe(uv.getX(i) === left ? right : left)
    }
    expect(printed).toBe(6)
    lamp.dispose()
  }
})

it('marks the existing outer row on masked walks and keeps a full strip at two triangles', () => {
  const name = 'ground.path'
  for (let mask = 0; mask < 16; mask++) {
    const kinds = (['builder', 'breach'] as const).map(look => {
      const a = getAsset(name, assetSpec(name).size, mask, look)
      const ink = (a.root as Mesh).geometry.getAttribute('paint')
      const row = Array.from({ length: ink.count }, (_, i) => ink.getW(i))
      a.dispose()
      return row
    })
    const day = kinds[0]!, night = kinds[1]!
    expect(day.length).toBe(night.length)
    expect(day).not.toContain(tile.kerb)
    if (mask) {
      expect(night).toContain(tile.walk)
      expect(night).toContain(tile.kerb)
    } else expect(night).toEqual(Array(6).fill(tile.paving))
  }
})

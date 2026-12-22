import { Mesh, Raycaster, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { assetSpec } from '../../../contract/asset-names.ts'
import { getAsset } from '../../registry.ts'

// Look r27 step 4: a take on E is seen as the open rack emptying (gameplay round twenty: the locker's variant is the
// rounds it holds). Each slot's brass tip is shot at from the front.
function slotsShown(variant: number) {
  const asset = getAsset('station.ammo', assetSpec('station.ammo').size, variant, 'breach')
  asset.setPose('open', 0)
  asset.root.updateMatrixWorld(true)
  const parts: Mesh[] = []
  asset.root.traverseVisible(o => { if (o instanceof Mesh) parts.push(o) })
  const shown: number[] = []
  for (const [row, y] of [0.177, 0.498].entries()) {
    for (let i = 0; i < 7; i++) {
      const ray = new Raycaster(new Vector3((i - 3) * 0.125, y + 0.215, 1), new Vector3(0, 0, -1), 0, 0.7)
      if (ray.intersectObjects(parts, false).length > 0) shown.push(row * 7 + i)
    }
  }
  asset.dispose()
  return shown
}

it('an open rack shows the rounds it holds, from the bottom row up, and full when the view gives no count', () => {
  const all = Array.from({ length: 14 }, (_, k) => k)
  expect(slotsShown(14)).toEqual(all)
  expect(slotsShown(0)).toEqual(all)
  expect(slotsShown(9)).toEqual(all.slice(0, 9))
  expect(slotsShown(1)).toEqual([0])
  expect(slotsShown(30)).toEqual(all)
  // lane/no-screen, 2026-12-22: open and bare, what an empty one looks like with nothing written over it.
  expect(slotsShown(15)).toEqual([])
})

import { expect, it } from 'vitest'
import { Group, Vector3 } from 'three'
import { getAsset } from '../../assets/registry.ts'
import { assetSpec } from '../../contract/asset-names.ts'
import { createManFlash } from './manFlash.ts'

it("flashes at the man's own muzzle the frame his shot is reported, keeps it for the fire clip, then puts it out", () => {
  const world = new Group()
  const man = getAsset('person.detail', assetSpec('person.detail').size, 12, 'breach')
  man.root.position.set(-4, 0, -3)
  man.root.updateMatrixWorld(true)
  const flashes = createManFlash(world, 'breach')
  expect(flashes.frame([], 0)).toHaveLength(0)
  expect(flashes.frame([man], 1)).toHaveLength(1)
  const flash = world.children[0]!
  expect(flash.visible).toBe(true)
  // At his rifle, on his side, not at your eye.
  const gun = man.root.getObjectByName('detail rifle')!.getWorldPosition(new Vector3())
  expect(flash.position.distanceTo(gun)).toBeLessThan(1)
  expect(flashes.frame([], 1.05)).toHaveLength(1)
  expect(flashes.frame([], 1.5)).toHaveLength(0)
  expect(flash.visible).toBe(false)
  // A second shot reuses the flash.
  expect(flashes.frame([man], 2)).toHaveLength(1)
  expect(world.children).toHaveLength(1)
  flashes.dispose()
  expect(world.children).toHaveLength(0)
})

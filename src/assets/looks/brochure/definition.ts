import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three'
import { withLights, type Fixtures, type LitDef } from './lights.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetInstance, Look } from '../../../contract/assets.ts'
import type { Look as Traits } from '../../../core/data/genes.ts'
import { instance, tile, type Press } from './ink.ts'
import { distant, distantResident } from './distant.ts'
import { nightCoat } from './living.ts'
import { lookStock } from './press.ts'

/** Retain the catalogue pivot and clip contract in the unused look. */
export function invisiblePivot(press: Press, lengths: Record<string,number> = {}) {
  const point = new BufferGeometry()
  point.setAttribute('position',new Float32BufferAttribute([0,0,0],3))
  const root = new Mesh(point,press.stock)
  root.visible = false
  return instance(root,lengths)
}

export const nightOnly = invisiblePivot

/** The shop a body of an animal of its own is cut in: the look's, knowing whose body it is. */
export const pressOf = (look: Look, traits?: Traits): ReturnType<typeof lookStock> & Press => {
  const shop = lookStock(look)
  return traits ? Object.assign(Object.create(shop) as typeof shop, { traits }) : shop
}

/** Keep the public dimensions in the contract and the ink supply at scene scope. */
export function define(name: AssetName, build: (press: Press, variant: number) => AssetInstance, lights?: Fixtures): LitDef {
  return withLights({
    name,
    size: assetSpec(name).size,
    make(variant = 0, look = 'builder', traits) {
      const asset = build(pressOf(look, traits), variant)
      if (look === 'builder' && variant === distantResident && name.startsWith('animal.')) return distant(asset)
      if (look === 'breach' && asset.root.visible) {
        if (name.startsWith('animal.')) nightCoat(asset.root, tile.pelt)
        if (name === 'person.detail' || name === 'person.keeper')
          nightCoat(asset.root, tile.uniform, name === 'person.detail' && variant >= 12 && variant < 18)
        if (name === 'opening.claw') nightCoat(asset.root, tile.talon)
      }
      return asset
    },
  }, lights)
}

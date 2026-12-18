import { BufferGeometry, Float32BufferAttribute, Mesh } from 'three'
import { withLights, type Fixtures, type LitDef } from './lights.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import { instance, tile, type Press } from './ink.ts'
import { distant, distantResident } from './distant.ts'
import { nightCoat } from './living.ts'
import { lookStock } from './press.ts'

/** No model or draw in the builder. Retain the catalogue pivot and clip contract. */
export function nightOnly(press: Press, lengths: Record<string,number> = {}) {
  const point = new BufferGeometry()
  point.setAttribute('position',new Float32BufferAttribute([0,0,0],3))
  const root = new Mesh(point,press.stock)
  root.visible = false
  return instance(root,lengths)
}

/** Keep the public dimensions in the contract and the ink supply at scene scope. */
export function define(name: AssetName, build: (press: Press, variant: number) => AssetInstance, lights?: Fixtures): LitDef {
  return withLights({
    name,
    size: assetSpec(name).size,
    make(variant = 0, look = 'builder') {
      const asset = build(lookStock(look), variant)
      if (look === 'builder' && variant === distantResident && name.startsWith('animal.')) return distant(asset)
      if (look === 'breach') {
        if (name.startsWith('animal.')) nightCoat(asset.root, tile.pelt)
        if (name === 'person.detail' || name === 'person.keeper')
          nightCoat(asset.root, tile.uniform, name === 'person.detail' && variant >= 12 && variant < 18)
        if (name === 'opening.claw') nightCoat(asset.root, tile.talon)
      }
      return asset
    },
  }, lights)
}

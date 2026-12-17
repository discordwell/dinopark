import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetDef, AssetInstance } from '../../../contract/assets.ts'
import type { Press } from './ink.ts'
import { lookStock } from './press.ts'

/** Keep the public dimensions in the contract and the ink supply at scene scope. */
export function define(name: AssetName, build: (press: Press, variant: number) => AssetInstance): AssetDef {
  return {
    name,
    size: assetSpec(name).size,
    make: (variant = 0, look = 'builder') => build(lookStock(look), variant),
  }
}

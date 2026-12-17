import { withLights, type Fixtures, type LitDef } from './lights.ts'
import { assetSpec, type AssetName } from '../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../contract/assets.ts'
import type { Press } from './ink.ts'
import { lookStock } from './press.ts'

/** Keep the public dimensions in the contract and the ink supply at scene scope. */
export function define(name: AssetName, build: (press: Press, variant: number) => AssetInstance, lights?: Fixtures): LitDef {
  return withLights({
    name,
    size: assetSpec(name).size,
    make: (variant = 0, look = 'builder') => build(lookStock(look), variant),
  }, lights)
}

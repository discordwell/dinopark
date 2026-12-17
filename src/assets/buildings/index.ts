import type { AssetDef } from '../../contract/assets.ts'

import { bunker } from './bunker.ts'
import { interior } from './interior.ts'
/** The assets of this folder, registered by `src/assets/registry.ts`. Add each definition here. */
export const assets: AssetDef[] = [bunker, interior]

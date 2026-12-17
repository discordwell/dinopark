import { flare } from './flare.ts'
import { rifle } from './rifle.ts'
import { hands } from './hands.ts'
import type { AssetDef } from '../../contract/assets.ts'

/** The assets of this folder, registered by `src/assets/registry.ts`. Add each definition here. */
export const assets: AssetDef[] = [hands, rifle, flare]

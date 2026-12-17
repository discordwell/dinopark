import type { AssetDef } from '../../contract/assets.ts'
import { path } from './path.ts'
import { serviceRoad } from './service-road.ts'
import { forest } from './forest.ts'
import { water } from './water.ts'

/** Assets of this folder; the registry spreads this list. */
export const assets: AssetDef[] = [path, serviceRoad, forest, water]

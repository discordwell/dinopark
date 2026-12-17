import type { AssetDef } from '../../contract/assets.ts'
import { path } from './path.ts'
import { serviceRoad } from './service-road.ts'
import { forest } from './forest.ts'
import { water } from './water.ts'
import { ridge } from './ridge.ts'
import { wire } from './wire.ts'

/** Assets of this folder; the registry spreads this list. */
export const assets: AssetDef[] = [path, serviceRoad, forest, water, ridge, wire]

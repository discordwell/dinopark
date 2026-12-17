import type { AssetDef } from '../../contract/assets.ts'
import { path } from './path.ts'
import { serviceRoad } from './service-road.ts'
import { forest } from './forest.ts'
import { water } from './water.ts'
import { ridge } from './ridge.ts'
import { wire } from './wire.ts'
import { electric } from './electric.ts'
import { broken } from './broken.ts'
import { moat } from './moat.ts'
import { feedingDeck } from './deck.ts'

/** Assets of this folder; the registry spreads this list. */
export const assets: AssetDef[] = [path, serviceRoad, forest, water, ridge, wire, electric, broken, moat, feedingDeck]

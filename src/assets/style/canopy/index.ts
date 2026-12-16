import type { AssetDef } from '../../../contract/assets.ts'
import { apex } from './apex.ts'
import { almond, banana, fern, palm } from './botany.ts'
import { deck, gate, heavy, light, station } from './structures.ts'
import { grounds } from './terrain.ts'

export const assets: AssetDef[] = [apex, heavy, light, gate, deck, station, almond, palm, banana, fern, ...grounds]

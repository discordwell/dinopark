import type { AssetDef } from '../../../contract/assets.ts'
import { apex } from './apex.ts'
import { banana, fern, palm } from './botany.ts'
import { heavy, light, gate, deck, station } from './structures.ts'
import { grounds } from './terrain.ts'

export const assets:AssetDef[]=[apex,heavy,light,gate,deck,station,palm,banana,fern,...grounds]

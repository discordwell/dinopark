import { crate } from './crate.ts'
import { bench } from './bench.ts'
import { debris } from './debris.ts'
import { jeep } from './jeep.ts'
import { exhibitSign } from './exhibit.ts'
import { regulationSign } from './regulation.ts'
import { lamp } from './lamp.ts'
import { radio } from './radio.ts'
import { flare } from './flare.ts'
import { carcass } from './carcass.ts'
import type { AssetDef } from '../../contract/assets.ts'

/** The assets of this folder, registered by `src/assets/registry.ts`. Add each definition here. */
export const assets: AssetDef[] = [carcass, flare, radio, lamp, regulationSign, exhibitSign, jeep, debris, bench, crate]

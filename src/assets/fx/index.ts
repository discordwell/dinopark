import { stun } from './stun.ts'
import { dust } from './dust.ts'
import { blood } from './blood.ts'
import { spark } from './spark.ts'
import { flareGlow } from './flareGlow.ts'
import { tracer } from './tracer.ts'
import { muzzle } from './muzzle.ts'
import type { AssetDef } from '../../contract/assets.ts'

/** The assets of this folder, registered by `src/assets/registry.ts`. Add each definition here. */
export const assets: AssetDef[] = [muzzle, tracer, flareGlow, spark, blood, dust, stun]

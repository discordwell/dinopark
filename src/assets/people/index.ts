import { founder } from './founder.ts'
import { keeper } from './keeper.ts'
import { guest } from './guest.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { detail } from './detail.ts'
export { makeDetail } from './detail.ts'

export const assets: AssetDef[] = [detail, guest, keeper, founder]
export { makeGuest } from './guest.ts'

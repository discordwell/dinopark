import { keeper } from './keeper.ts'
import { guest } from './guest.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { detail } from './detail.ts'
export { makeDetail } from './detail.ts'

export const assets: AssetDef[] = [detail, guest, keeper]
export { makeGuest } from './guest.ts'

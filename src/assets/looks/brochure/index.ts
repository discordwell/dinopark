/// <reference types="vite/client" />
import type { AssetDef } from '../../../contract/assets.ts'

export const brochure = Object.values(
  import.meta.glob<AssetDef>('./assets/*.ts', {
    eager: true,
    import: 'default',
  }),
)
export { lookStock, type Light } from './press.ts'
export { shadowPass } from './shadows.ts'
export { batchCopies } from './batches.ts'

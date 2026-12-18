/// <reference types="vite/client" />
import type { AssetDef } from '../../../contract/assets.ts'

export const brochure = Object.values(
  import.meta.glob<AssetDef>('./assets/*.ts', {
    eager: true,
    import: 'default',
  }),
)
export { lookStock, type Light, type Lighting } from './press.ts'
export { shadowPass } from './shadows.ts'
export * from './kit.ts'
export { batchCopies, batchPack } from './batches.ts'
export { lampSlots, nightDefaults, lightGLSL, fogGLSL, type LightControls } from './illumination.ts'
export { arrivalPieces, arrivals, siteGateZ } from './arrival.ts'
export { leftPieces } from './left.ts'
export { guestOutfits, guestScale } from './guests.ts'
export { walkPieces, walkRadius } from './walk.ts'
export * from './land.ts'
export { exhibitPieces } from './exhibits.ts'

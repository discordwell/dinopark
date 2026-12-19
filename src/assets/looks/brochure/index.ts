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
export { groundFields } from './fields.ts'
export { penDisplay, deckPlace } from './day-pen.ts'
export { exhibitPieces, penPlaque } from './exhibits.ts'
export { serviceApproaches, servicePad } from './approach.ts'
export { penEnds, lanePiece, lanePieces, yardPieces } from './front-back.ts'
export { commandGlow, commandReach, stationReach } from './command.ts'
export * from './gaze.ts'
export * from './opening.ts'
export { breachChart } from './assets/opening.dome.ts'
export { spoorPieces } from './spoor.ts'
export { escapeWalks, scatterGuests, type SirenGuest } from './scatter.ts'
export { escapeBay, loosePieces, type DayLoose, type DayOrder } from './day-loose.ts'
export { gateSign, brokenSign, wreathName, signName, type Stars } from './signs.ts'
export { handPreview, type Placement } from './hand.ts'
export { sceneBanner, sceneTags, type SceneTag } from './scene.ts'
export { spaceSigns } from './sign-spacing.ts'
export { repairPieces, brokenRun, wreathPieces, memorialPieces, fallenPieces, spoorLamp } from './morning.ts'
export { stageSave, saveFlash, saveBeats, saveClearance, windUp, riseSeconds, isSave, type SaveClip, type SaveHunter } from './save.ts'
export { batchWays } from './plan-ways.ts'
export { leverGrip } from './lever.ts'
export { rifleRound, heavyShell } from './brass.ts'
export { jobShapes, jobInk, socket, socketVariant, type JobShape } from './jobs.ts'
export { mammothDisplay, steppePieces, steppeFence, steppeHerd } from './mammoth.ts'
export { flinchHeld, flinchSeconds, hurtVariant } from './hurt.ts'
export { towerMarks, towerVariant, type TowerMark } from './tower.ts'

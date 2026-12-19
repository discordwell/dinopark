/**
 * R140, the owner's ruling of 2026-12-19 (docs/owner-notes.md, "The guard who saves you"; 05 rule 3): "if a dinosaur is
 * about to claw you to death or eat you there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on
 * him instead. Both die". The owner's Addendum 15 (R141): "Larger threats are stunned and damaged but not killed."
 * One scene in front of the player, through their own eyes, the view never turned.
 *
 * Astra draws both (docs/art/looks/brochure.md, "The guard who saves you" and the large animals' stun after it): for a
 * pack hunter three shared clips for the man and the raptor or dilophosaurus (`saveSide`, `saveShoulder`, `saveAhead`,
 * each also mirrored to come in from the right), placed by `stageSave`; for the triceratops, stegosaurus, diplodocus and
 * the apex its blow, the man thrown or trampled, and the animal's fall, held breathing for the stun and its rise, placed
 * by `stageStun`. Both from the ground under your eye and your view's yaw when the scene began (`Save`). A save is kept
 * for the night, so the bodies lie where it put them.
 */
import { Object3D } from 'three'
import { saveBeats, saveClearance, stageSave, windUp, type SaveClip, type SaveHunter } from '../../assets/looks/brochure/save.ts'
import { stageStun, stunBeats, stunTracks, type LargeAnimal } from '../../assets/looks/brochure/stun.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { Vec3 } from '../../contract/view.ts'
import { SAVE_STUN } from '../../core/data/look.ts'

const PACK_SAVES = ['saveSide', 'saveShoulder', 'saveAhead'] as const satisfies readonly SaveClip[]
type PackHunter = Exclude<SaveHunter, 'animal.apex'>

/** How Astra draws the man's scene against an animal. */
export type SaveArt =
  | { readonly kind: 'pack'; readonly hunter: PackHunter; readonly clip: SaveClip }
  | { readonly kind: 'stun'; readonly species: LargeAnimal }

/**
 * The scene for the man `member` against `asset`, or null for an animal she has no scene for (he falls in his death
 * clip). Until the rules choose by the ground (saveClearance, stunTracks' clearance; gameplay's save event), each man
 * his own of the three pack scenes by his roster place, and from the right every other three; against a large animal,
 * from the right every other man.
 */
export function saveArtOf(member: string, asset: string): { readonly art: SaveArt; readonly mirror: boolean } | null {
  const id = Number(member.slice(member.lastIndexOf(':') + 1)) || 0
  if (Object.hasOwn(stunTracks, asset)) return { art: { kind: 'stun', species: asset as LargeAnimal }, mirror: id % 2 === 1 }
  if (!Object.hasOwn(saveClearance, asset)) return null
  return { art: { kind: 'pack', hunter: asset as PackHunter, clip: PACK_SAVES[id % PACK_SAVES.length]! }, mirror: Math.floor(id / PACK_SAVES.length) % 2 === 1 }
}

/** One man's scene, kept for the night: who, what, where it began, and the instances it poses. */
export interface Save {
  readonly member: string
  readonly by: string
  readonly art: SaveArt
  readonly mirror: boolean
  /** The ground under your eye and your view's yaw as the scene began. */
  readonly mark: Vec3
  readonly yaw: number
  /** The frame clock's second at which the scene began (the hit; the art's wind-up). */
  readonly start: number
  guard?: AssetInstance
  animal?: AssetInstance
  stain?: AssetInstance
  /** A large animal risen from its stun: its own again, left to the rules. */
  free?: boolean
}

/** Seconds from the hit at which the man is down and his mark lies with him. */
export const saveDown = (save: Save): number => windUp + (save.art.kind === 'pack' ? saveBeats[save.art.clip].down : stunBeats.down)

/** Seconds from the hit at which he fires: as the scene begins (the art's shot, after its wind-up) and again where the art fires twice. */
export const shotsOf = (save: Save): readonly number[] => {
  const again = save.art.kind === 'pack' ? saveBeats[save.art.clip].again : stunBeats.again
  return again === null ? [windUp] : [windUp, windUp + again]
}

/** Poses all that `save` has of its own `seconds` after the hit; a large animal, once risen, is left to the rules. */
export function playSave(save: Save, seconds: number): void {
  const { art, guard, stain, mark, yaw, mirror } = save
  if (!guard) return
  // Without its animal (not drawn, or risen and its own again) the scene poses a stand-in, so he lies as it left him.
  const animal = save.animal && !save.free ? save.animal : ghost
  const t = seconds - windUp
  if (art.kind === 'pack') return stageSave(guard, animal, art.hunter, art.clip, mark, yaw, t, mirror, stain)
  if (stageStun(guard, animal, art.species, mark, yaw, t, mirror, stain, SAVE_STUN.holdSeconds) && animal !== ghost) save.free = true
}

const ghost: AssetInstance = { root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} }

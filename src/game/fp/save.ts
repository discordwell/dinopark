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
 * by `stageStun`. Both from the ground under your eye and your view's yaw when the scene began (`Save`). Which of them
 * plays is the rules' event's (the view's `guardSave`, src/core/guardScene.ts). A save is kept for the night, so the
 * bodies lie where it put them.
 */
import { Object3D } from 'three'
import { stageSave } from '../../assets/looks/brochure/save.ts'
import { stageStun } from '../../assets/looks/brochure/stun.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { GuardScene, Vec3 } from '../../contract/view.ts'
import { GUARD_SCENE } from '../../core/data/look.ts'
import { guardDown, guardShots } from '../../core/guardScene.ts'

/** One man's scene, kept for the night: who, which, where it began, and the instances it poses. */
export interface Save {
  readonly member: string
  readonly by: string
  readonly scene: GuardScene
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
export const saveDown = (save: Save): number => guardDown(save.scene)

/** Seconds from the hit at which he fires. */
export const shotsOf = (save: Save): readonly number[] => guardShots(save.scene)

/**
 * Look's row (hud.ts inScene) only, until it keeps the scene the view's `guardSave` hands it (asks/look.md, round eleven):
 * the scene by his roster place, as round ten played it, without the rules' side or ground; the screen no longer plays it.
 */
export function saveArtOf(member: string, asset: string): { readonly scene: GuardScene } | null {
  const id = Number(member.slice(member.lastIndexOf(':') + 1)) || 0
  if (Object.hasOwn(GUARD_SCENE.stunClearance, asset)) return { scene: { kind: 'stun', species: asset as Extract<GuardScene, { kind: 'stun' }>['species'], mirror: id % 2 === 1, fits: true, holdSeconds: 0 } }
  if (asset !== 'animal.velociraptor' && asset !== 'animal.dilophosaurus') return null
  return { scene: { kind: 'pack', hunter: asset, clip: (['saveSide', 'saveShoulder', 'saveAhead'] as const)[id % 3]!, mirror: Math.floor(id / 3) % 2 === 1, fits: true } }
}

/** Poses all that `save` has of its own `seconds` after the hit; a large animal, once risen, is left to the rules. */
export function playSave(save: Save, seconds: number): void {
  const { scene, guard, stain, mark, yaw } = save
  if (!guard) return
  // Without its animal (not drawn, or risen and its own again) the scene poses a stand-in, so he lies as it left him.
  const animal = save.animal && !save.free ? save.animal : ghost
  const t = seconds - GUARD_SCENE.windUp
  if (scene.kind === 'pack') {
    stageSave(guard, animal, scene.hunter, scene.clip, mark, yaw, t, scene.mirror, stain)
    // A stunned raptor big one is the rules' again once they stand it up (it is not drawn lying where it fell when it strikes again).
    if (scene.risesAt !== undefined && seconds >= scene.risesAt && animal !== ghost) save.free = true
    return
  }
  if (stageStun(guard, animal, scene.species, mark, yaw, t, scene.mirror, stain, scene.holdSeconds) && animal !== ghost) save.free = true
}

const ghost: AssetInstance = { root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} }

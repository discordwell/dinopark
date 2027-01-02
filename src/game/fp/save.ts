/**
 * R140, the owner's ruling of 2026-12-19 (notes/owner-notes.md, "The guard who saves you"; 05 rule 3): "if a dinosaur is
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
import { Matrix4, Object3D, Vector3, type Mesh } from 'three'
import { clearSaveSide, stageSave } from '../../assets/looks/brochure/save.ts'
import { ease } from '../../assets/looks/brochure/motion.ts'
import { stageStun } from '../../assets/looks/brochure/stun.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { GuardScene, Vec3 } from '../../contract/view.ts'
import { GUARD_SCENE, STRUGGLE } from '../../core/data/look.ts'
import { guardDown, guardMeets, guardShots, sceneMark, markOfLaid } from '../../core/guardScene.ts'

/** One man's scene, kept for the night: who, which, where it began, and the instances it poses. */
export interface Save {
  readonly member: string
  readonly by: string
  readonly scene: GuardScene
  /** Where the scene stands (placeOf): from the ground under your eye and your view's yaw, kept to them until GUARD_SCENE.followSeconds. */
  mark: Vec3
  yaw: number
  /** The frame clock's second at which the scene began (the hit; the art's wind-up). */
  readonly start: number
  guard?: AssetInstance
  animal?: AssetInstance
  stain?: AssetInstance
  /** A large animal risen from its stun: its own again, left to the rules. */
  free?: boolean
  /**
   * Round thirteen (R154): where its animal was drawn the frame before the scene took it (Three's position and yaw), or
   * null when it was not drawn; it begins there (GUARD_SCENE.struck). Unset until the scene has its animal.
   */
  struck?: Struck | null
  /** Round fifteen: where the rules say its animal stood on the hit's tick, facing you (the view's guardSave.striker). */
  readonly stood?: Struck
  /** Round nineteen (GUARD_SCENE.struck.standMetres): your eye when the scene began; the animal on you stands back from it. */
  readonly eye?: Vec3
  /** How high the ground is at a place; none where the scene stands on a bridge or a floor. */
  readonly ground?: (x: number, z: number) => number
  /** Round twenty-one (STRUGGLE): the seconds he has been held fighting, unseen, latched as he is first seen; unset otherwise. */
  struggle?: number
}

/** An animal's drawn place: Three's root position and its yaw about +Y. */
export interface Struck {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly yaw: number
}

/** Where `scene` stands for an eye at `at` looking along `yaw` (core's sceneMark), on its ground's height `ground`. */
export function placeOf(scene: GuardScene, at: { readonly x: number; readonly z: number }, ground: number, yaw: number): { readonly mark: Vec3; readonly yaw: number } {
  const placed = sceneMark(scene, at, yaw)
  return { mark: { x: placed.at.x, y: ground, z: placed.at.z }, yaw: placed.yaw }
}

/**
 * Where a pack hunter's scene stands by what the rules say of it: they follow your eye for its first half second (hits.ts `followScene`) and have the man, his rounds and the dead
 * animal lie where that left them. The screen followed your eye by its own clock, and on a page that draws fewer frames than the rules take steps he fell eight metres from where
 * he lay: the rounds he left lay there alone (by hand, 2026-12-24). `man`: his body as the view has it; `ground` as `Save.ground`.
 */
export function placeOfLaid(scene: Extract<GuardScene, { kind: 'pack' }>, man: { readonly at: Vec3; readonly facing: number }, ground: (x: number, z: number) => number): { readonly mark: Vec3; readonly yaw: number } {
  const { at, yaw } = markOfLaid(scene, { at: man.at, facing: man.facing - Math.PI })
  return { mark: { x: at.x, y: ground(at.x, at.z), z: at.z }, yaw }
}

/** Seconds from the hit at which the man is down and his mark lies with him. */
export const saveDown = (save: Save): number => guardDown(save.scene)

/**
 * Round twenty-one, step 2 (STRUGGLE; art/post-scene): what `save.struggle` is at frame clock `now`, the view holding his scene
 * at `held` seconds from the hit (FirstPersonView.falls; undefined when it does not hold it). Held at the meet (unseen), the
 * seconds since the meet on his scene's own clock; played on from there (seen), the seconds latched as he was first seen,
 * until STRUGGLE.latchSeconds past the meet; otherwise none.
 */
export function struggleOf(save: Save, held: number | undefined, now: number): number | undefined {
  if (held === undefined || save.scene.kind !== 'pack') return undefined
  const meet = guardMeets(save.scene)
  if (held <= meet) return Math.max(0, now - save.start - meet)
  return held - meet < STRUGGLE.latchSeconds ? save.struggle : undefined
}

/** Seconds from the hit at which he fires. */
export const shotsOf = (save: Save): readonly number[] => guardShots(save.scene)

/**
 * Poses all that `save` has of its own `seconds` after the hit, seen from `eye` (the scene's first eye unless given); a
 * large animal, once risen, is left to the rules.
 */
export function playSave(save: Save, seconds: number, eye: Vec3 | undefined = save.eye): void {
  const { scene, guard, stain, mark, yaw } = save
  if (!guard) return
  // Without its animal (not drawn, or risen and its own again) the scene poses a stand-in, so he lies as it left him.
  const animal = save.animal && !save.free ? save.animal : ghost
  const t = seconds - GUARD_SCENE.windUp
  // Round twenty-one (art/post-scene): both rigs read the held seconds off their roots (the kit's struggle loop), or none.
  for (const r of [guard.root, animal.root]) {
    if (save.struggle === undefined) delete r.userData.struggleSeconds
    else r.userData.struggleSeconds = save.struggle
  }
  if (scene.kind === 'pack') {
    stageSave(guard, animal, scene.hunter, scene.clip, mark, yaw, t, scene.mirror, stain)
    // A stunned raptor big one is the rules' again once they stand it up (it is not drawn lying where it fell when it strikes again).
    if (scene.risesAt !== undefined && seconds >= scene.risesAt && animal !== ghost) save.free = true
  } else if (stageStun(guard, animal, scene.species, mark, yaw, t, scene.mirror, stain, scene.holdSeconds) && animal !== ghost) save.free = true
  // Each on the ground under him, not on the scene's one level: on a hillside he ran through the air over your head (by hand, 2026-12-23).
  if (save.ground !== undefined) for (const r of [guard.root, animal.root]) r.position.y += save.ground(r.position.x, r.position.z) - mark.y
  // A large animal's own track begins 8 to 10 m off (Astra's stun); brought from where it struck, it would back away faster
  // than it charges, so it keeps her start until its stun is measured on a save of the rules' (round thirteen's not_done).
  // Round twenty-one, step 3: whether it struck from behind the eye the scene began from, along the look it began on (fixed
  // for the scene, wherever you turn after).
  const first = save.eye ?? eye
  const behind = save.struck != null && first !== undefined && -Math.sin(yaw) * (save.struck.x - first.x) - Math.cos(yaw) * (save.struck.z - first.z) < 0
  const left = save.struck && animal !== ghost && scene.kind === 'pack' ? fromStruck(animal, save.struck, t, behind ? GUARD_SCENE.beats[scene.clip].meet : leapOf(scene), save.eye, guard.root.position, behind) : 0
  // Round twenty (art/night-reads, "Side rescue": "call clearSaveSide(animal, save.eye, save.yaw) last ... from the very first
  // sample through takeoff"): the side rescue's animal, as placed, stands its nearest point 2.05 m ahead of your eye until it
  // leaves the ground for him, so its turn and the folding frill never cross the lens.
  // Round twenty-one, step 3 (.audit/r21 exposed-0, frames 012 to 017: a dilophosaurus that struck from behind you stood side-on
  // 2 m in front of you from the hit's frame, filling it, the man small at its edge): the push is the kit's for an animal on her
  // track or in front of you; one still where it struck behind you (out of the frame) is not thrown through your eye to stand
  // ahead. It takes the push as it comes onto her track, all of it by the leap.
  if (scene.kind === 'pack' && scene.clip === 'saveSide' && animal !== ghost && eye && (t <= leapOf(scene) || left > 0)) {
    const was = animal.root.position.clone()
    clearSaveSide(animal, eye, yaw)
    if (behind && left > 0) animal.root.position.lerp(was, left)
  }
}

/** Seconds from his shot at which the animal of a pack hunter's `scene` leaves the ground for him (GUARD_SCENE.beats). */
const leapOf = (scene: Extract<GuardScene, { kind: 'pack' }>): number => GUARD_SCENE.beats[scene.clip].leap

/**
 * Returns the share of the way still to come onto her track (1 where it struck, 0 on it).
 * Round thirteen (R154; GUARD_SCENE.struck): until his shot the animal stands where it struck, in Astra's pose, then comes
 * onto her track by `leap`, eased (it turns from you and goes for him).
 * Round nineteen, step 5 (round eighteen's kill frames: "the striker fills the frame, mouth open, a metre from the eye, for
 * several frames before it turns on him"; "it reads as the next hit before it reads as the rescue"): from the scene's first
 * frame it steps back off you until its head is `standMetres` from your eye, over `backSeconds`, and its head comes round to him (as far as
 * `headDegrees` off its body) over `turnSeconds`, its body following on her track; so its open mouth points at him, not you.
 */
function fromStruck(animal: AssetInstance, struck: Struck, t: number, leap: number, eye: Vec3 | undefined, him: Vec3, behind: boolean): number {
  const S = GUARD_SCENE.struck
  const from = behind ? S.fromShotBehind : S.fromShot
  const u = Math.min(1, Math.max(0, (t - from) / (leap - from)))
  const steady = behind ? S.steadyBehind : S.steady
  const left = 1 - (steady * u + (1 - steady) * ease(u))
  if (left <= 0) return 0
  const r = animal.root
  const since = t + GUARD_SCENE.windUp
  const turn = Math.atan2(Math.sin(struck.yaw - r.rotation.y), Math.cos(struck.yaw - r.rotation.y))
  if (behind && eye !== undefined) {
    // Round twenty-one, step 3 (.audit/r21/ex0-after.png, frames 013 to 018: straight from behind you onto her track it came
    // through your eye, its body filling the frame): round by your side, the side he is on, `asideBehind` metres out
    // (a curve through that point beside your eye), so it comes into the frame from its edge, not through the lens.
    const look = { x: struck.x - eye.x, z: struck.z - eye.z }
    const span = Math.hypot(look.x, look.z) || 1
    // Across your look (struck lies behind you along it): the side of him.
    const across = { x: -look.z / span, z: look.x / span }
    const side = Math.sign((him.x - eye.x) * across.x + (him.z - eye.z) * across.z) || 1
    const p1 = { x: eye.x + across.x * side * S.asideBehind, z: eye.z + across.z * side * S.asideBehind }
    const s = 1 - left
    const [a, b, c] = [(1 - s) * (1 - s), 2 * (1 - s) * s, s * s]
    r.position.set(a * struck.x + b * p1.x + c * r.position.x, r.position.y + (struck.y - r.position.y) * left, a * struck.z + b * p1.z + c * r.position.z)
  } else r.position.set(r.position.x + (struck.x - r.position.x) * left, r.position.y + (struck.y - r.position.y) * left, r.position.z + (struck.z - r.position.z) * left)
  r.rotation.y += turn * left
  const head = r.getObjectByName('skull') ?? r.getObjectByName('head')
  if (!head?.parent) return left
  // Back off your eye along its line until every drawn point of its head, turned whichever way, stands `standMetres` off:
  // its skull bone a head's reach farther (a dilophosaurus' frill, turned side-on to you, reaches two metres from the bone).
  r.updateMatrixWorld(true)
  const gap = eye === undefined ? Infinity : Math.hypot(struck.x - eye.x, struck.z - eye.z)
  // Round twenty-one: not one behind you, out of the frame; stepping back would only lengthen its way round to him.
  if (eye !== undefined && gap > 1e-6 && !behind) {
    const mouth = new Vector3().setFromMatrixPosition(head.matrixWorld)
    // Along its line from your eye, signed: a long neck can reach past the eye.
    const along = ((mouth.x - eye.x) * (struck.x - eye.x) + (mouth.z - eye.z) * (struck.z - eye.z)) / gap
    const back = Math.max(0, S.standMetres + reachOf(head) - along) * ease(since / S.backSeconds) * left
    r.position.x += ((struck.x - eye.x) / gap) * back
    r.position.z += ((struck.z - eye.z) / gap) * back
  }
  // Turned about the world's upright, whatever its clip has done to its neck (her lunge pitches and rolls it).
  r.updateMatrixWorld(true)
  const world = head.matrixWorld
  const ahead = new Vector3().setFromMatrixColumn(world, 2)
  const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
  const most = (S.headDegrees * Math.PI) / 180
  const want = r.rotation.y + Math.max(-most, Math.min(most, wrap(Math.atan2(him.x - r.position.x, him.z - r.position.z) - r.rotation.y)))
  // Round twenty-one (Addendum 33 item 4: "I saw a staff member with a rifle standing there, the raptor gone or turning on him";
  // the owner's order: "a sudden gunshot and the guard runs in. The dinosaur turns and jumps on him"): it turns at his shot,
  // `turnAfterShot` seconds on, not from the hit before anyone has fired.
  const angle = wrap(want - Math.atan2(ahead.x, ahead.z)) * ease((t - S.turnAfterShot) / S.turnSeconds) * left
  // In matrices, about the head's own place, so a mirrored scene (her right-hand runs, scaled -1) turns it the same way.
  const at2 = new Vector3().setFromMatrixPosition(world)
  const turned = new Matrix4().makeTranslation(at2.x, at2.y, at2.z).multiply(new Matrix4().makeRotationY(angle)).multiply(new Matrix4().makeTranslation(-at2.x, -at2.y, -at2.z)).multiply(world)
  new Matrix4().copy(head.parent.matrixWorld).invert().multiply(turned).decompose(head.position, head.quaternion, head.scale)
  return left
}

/** The farthest a head's drawn points reach from its bone, in world metres (measured once, on its rest pose). */
function reachOf(head: Object3D): number {
  const known = head.userData.reach as number | undefined
  if (known !== undefined) return known
  const bone = new Vector3().setFromMatrixPosition(head.matrixWorld)
  const v = new Vector3()
  let reach = 0
  head.traverse((o) => {
    const at = (o as Mesh).isMesh ? (o as Mesh).geometry.getAttribute('position') : undefined
    if (at === undefined) return
    for (let i = 0; i < at.count; i++) reach = Math.max(reach, v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld).distanceTo(bone))
  })
  head.userData.reach = reach
  return reach
}

const ghost: AssetInstance = { root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} }

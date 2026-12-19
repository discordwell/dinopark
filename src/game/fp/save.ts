/**
 * R140, the owner's ruling of 2026-12-19 (docs/owner-notes.md, "The guard who saves you"; 05 rule 3): "if a dinosaur is
 * about to claw you to death or eat you there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps on
 * him instead. Both die". One scene in front of the player, through their own eyes, the view never turned.
 *
 * Astra's art/guard (docs/art/looks/brochure.md, "The guard who saves you") draws it for the pack hunters and the apex:
 * three shared clips for the man and the raptor or dilophosaurus (`saveSide`, `saveShoulder`, `saveAhead`, each also
 * mirrored to come in from the right) and `saveApex`, all placed by `stageSave` from the ground under your eye and your
 * view's yaw when the scene began (`Save`). A save is kept for the night, so both bodies lie where it put them.
 *
 * For the large plant-eaters (the owner's Addendum 15, R141: stunned, not killed) the kit has no scene yet: lane/actors
 * round ten's blocking with the clips that exist plays there (`savePlaces`, `stageMan`, `stageLarge`, SAVE_SCENE).
 */
import { Object3D } from 'three'
import { saveBeats, saveClearance, stageSave, windUp, type SaveClip, type SaveHunter } from '../../assets/looks/brochure/save.ts'
import type { AssetInstance } from '../../contract/assets.ts'
import type { Vec3 } from '../../contract/view.ts'
import { SAVE_SCENE } from '../../core/data/look.ts'

/** Where the man comes from: in from the frame's left, its right, or from behind you past your shoulder. */
export type SaveFrom = 'left' | 'right' | 'behind'
export const SAVE_FROMS: readonly SaveFrom[] = ['left', 'right', 'behind']

/** The scene's places, fixed when it begins: you, the raptor on you, where both go down, where the man sets off and fires from. */
export interface SavePlaces {
  readonly from: SaveFrom
  /** A large animal's length (Addendum 15), or null for a pack hunter. */
  readonly large: number | null
  /** Where you stood, on the ground. */
  readonly you: Vec3
  /** The raptor on you: in the frame, about to kill. */
  readonly onYou: Vec3
  /** Where the man goes down (the rules' Hit.fell). */
  readonly down: Vec3
  /** Where he fires from, out of the frame, and sets off. */
  readonly start: Vec3
  /** Behind: the point beside your shoulder he passes, in the frame's lower corner. */
  readonly pass: Vec3 | null
}

type V2 = { readonly x: number; readonly z: number }
const at = (o: V2, d: V2, k: number, side: V2 = { x: 0, z: 0 }, s = 0, y = 0): Vec3 => ({ x: o.x + d.x * k + side.x * s, y, z: o.z + d.z * k + side.z * s })

/**
 * The places of a scene: the line runs from you to where the rules lay him; left and right are as you look along it.
 * `large`: the length of a large animal on you (Addendum 15), whose body stands beyond its head and who meets him to the
 * side, where he goes down instead of on the line.
 */
export function savePlaces(you: Vec3, fell: Vec3, from: SaveFrom, large: number | null = null): SavePlaces {
  const S = SAVE_SCENE
  const gap = Math.hypot(fell.x - you.x, fell.z - you.z) || 1
  const ahead = { x: (fell.x - you.x) / gap, z: (fell.z - you.z) / gap }
  // Three's camera: yaw 0 looks along -Z with +X on the right; right of `ahead` is (−ahead.z, ahead.x).
  const right = { x: -ahead.z, z: ahead.x }
  const side = from === 'left' ? -1 : from === 'right' ? 1 : -S.behind.side
  const ground = { x: you.x, z: you.z }
  const down = large === null ? { ...fell } : at(ground, ahead, S.large.downAhead, right, (from === 'right' ? 1 : -1) * S.large.downAside, fell.y)
  return {
    from,
    large,
    you: { x: you.x, y: down.y, z: you.z },
    onYou: at(ground, ahead, large === null ? S.onYouMetres : S.large.headMetres + large / 2, right, 0, down.y),
    down,
    start: from === 'behind' ? at(ground, ahead, -S.behind.back, right, side, down.y) : at(down, ahead, -S.enterBackMetres, right, side * S.enterMetres, down.y),
    pass: from === 'behind' ? at(ground, ahead, S.behind.pass, right, side, down.y) : null,
  }
}

/** Until the rules say which (gameplay's save event), each man his own of the three, by his roster place. */
export const saveFromOf = (member: string): SaveFrom => SAVE_FROMS[(Number(member.slice(member.lastIndexOf(':') + 1)) || 0) % SAVE_FROMS.length]!

const smooth = (t: number): number => {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}
const lerp = (a: Vec3, b: Vec3, k: number): Vec3 => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
/** The yaw that turns +Z (an asset's front) from `a` toward `b`. */
const yawTo = (a: Vec3, b: Vec3): number => Math.atan2(b.x - a.x, b.z - a.z)

/** Seconds into the scene at which the raptor meets him. */
export const contactSeconds = (from: SaveFrom): number => SAVE_SCENE.leapAt[from] + SAVE_SCENE.leapSeconds

/** Seconds into the scene at which his fall has played out (`death`: the kit's death clip's length). */
export const downSeconds = (from: SaveFrom, death: number): number => contactSeconds(from) + death * (1 - SAVE_SCENE.deathFrom)

/**
 * The man, `seconds` into the scene: out of the frame he fires (the shot), runs in (behind: past your shoulder), turns to
 * the raptor and meets it: from the left he takes it standing, from the right he dives into it (tackle), from behind he
 * fires once more as it comes; then he goes down where the rules lay him, facing it.
 */
export function stageMan(man: AssetInstance, p: SavePlaces, seconds: number): void {
  const S = SAVE_SCENE
  const { root } = man
  const run0 = S.shotSeconds
  const run1 = run0 + S.runSeconds
  const contact = contactSeconds(p.from)
  const put = (where: Vec3, yaw: number, clip: string, t: number) => {
    root.position.set(where.x, where.y, where.z)
    root.rotation.set(0, yaw, 0)
    if (man.clips.includes(clip)) man.setPose(clip, t)
  }
  const facingIt = yawTo(p.down, p.onYou)
  if (seconds < run0) return put(p.start, yawTo(p.start, p.onYou), 'fire', seconds + S.fireLead)
  if (seconds < run1) {
    const k = smooth((seconds - run0) / S.runSeconds)
    const where = p.pass === null ? lerp(p.start, p.down, k) : k < S.behind.passShare ? lerp(p.start, p.pass, k / S.behind.passShare) : lerp(p.pass, p.down, (k - S.behind.passShare) / (1 - S.behind.passShare))
    const toward = p.pass !== null && k < S.behind.passShare ? p.pass : p.down
    return put(where, Math.hypot(toward.x - where.x, toward.z - where.z) > 1e-3 ? yawTo(where, toward) : facingIt, 'run', seconds - run0)
  }
  if (seconds < contact) {
    // Stopped, he turns to it and meets it each his own way.
    if (p.from === 'right') return put(p.down, facingIt, 'tackle', ((seconds - run1) / (contact - run1)) * S.tackleShare * man.clipLength('tackle'))
    return put(p.down, facingIt, p.from === 'behind' ? 'fire' : 'aim', seconds - run1)
  }
  const length = man.clipLength('death')
  put(p.down, facingIt - S.deathTurn, 'death', Math.min(length, length * S.deathFrom + seconds - contact))
}

/**
 * Addendum 15 (R141): a large animal, `seconds` into the scene: on you, its head lowered at you (its warning); at the shot
 * it turns, slowly, to him; it charges him at the pack's leap (its charge clip, or its run), its head carried just past
 * him; his second shot as it meets him stuns it, and it stands sunk and swaying where it stopped (the kit's stunned clip:
 * a stun's fall to the ground and its getting up again are not in the kit yet). The rules keep it down from there.
 */
export function stageLarge(animal: AssetInstance, p: SavePlaces, seconds: number): void {
  const S = SAVE_SCENE
  const L = S.large
  const { root } = animal
  const charge0 = S.leapAt[p.from]
  const contact = contactSeconds(p.from)
  const toYou = yawTo(p.onYou, p.you)
  const toHim = yawTo(p.onYou, p.down)
  const reach = Math.hypot(p.down.x - p.onYou.x, p.down.z - p.onYou.z)
  // Where it stops: its middle so far short of him that its head is `headPast` beyond.
  const stop = lerp(p.onYou, p.down, Math.max(0, reach - (p.large ?? 0) / 2 + L.headPast) / (reach || 1))
  const put = (where: Vec3, yaw: number, clip: string, t: number) => {
    root.position.set(where.x, where.y, where.z)
    root.rotation.set(0, yaw, 0)
    if (animal.clips.includes(clip)) animal.setPose(clip, t)
  }
  const run = animal.clips.includes('charge') ? 'charge' : 'run'
  if (seconds < charge0) {
    const k = smooth((seconds - S.shotSeconds) / L.turnSeconds)
    return put(p.onYou, toYou + Math.atan2(Math.sin(toHim - toYou), Math.cos(toHim - toYou)) * k, 'warn', seconds)
  }
  if (seconds < contact) {
    const k = (seconds - charge0) / S.leapSeconds
    return put(lerp(p.onYou, stop, smooth(k)), toHim, run, animal.clipLength(run) * (1 - k))
  }
  put(stop, toHim, 'stunned', seconds - contact)
}

const PACK_SAVES: readonly SaveClip[] = ['saveSide', 'saveShoulder', 'saveAhead']
/** An animal Astra's scenes are drawn for. */
export const savedFrom = (asset: string): asset is SaveHunter => Object.hasOwn(saveClearance, asset)

/**
 * Until the rules choose by the ground (saveClearance, gameplay's save event), each man his own of the three by his
 * roster place, and from the right every other three; the apex has its one.
 */
export function saveClipOf(member: string, hunter: SaveHunter): { clip: SaveClip; mirror: boolean } {
  if (hunter === 'animal.apex') return { clip: 'saveApex', mirror: false }
  const id = Number(member.slice(member.lastIndexOf(':') + 1)) || 0
  return { clip: PACK_SAVES[id % PACK_SAVES.length]!, mirror: Math.floor(id / PACK_SAVES.length) % 2 === 1 }
}

/** One man's scene, kept for the night: who, what, where it began, and the instances it poses. */
export interface Save {
  readonly member: string
  readonly by: string | null
  /** Astra's scene, from the ground under your eye (`mark`) and your view's yaw when it began; null: round ten's blocking. */
  readonly art: { readonly hunter: SaveHunter; readonly clip: SaveClip; readonly mirror: boolean; readonly mark: Vec3; readonly yaw: number } | null
  readonly places: SavePlaces
  /** The frame clock's second at which the scene began (the hit; the art's wind-up). */
  readonly start: number
  /** Where the rules lay him (Hit.fell): his rifle's place is given from there. */
  readonly fell: Vec3
  guard?: AssetInstance
  animal?: AssetInstance
  stain?: AssetInstance
  /** The apex, alive: the frame second it left the rules' stun and began to rise, and whether it has risen and is its own again. */
  riseFrom?: number
  free?: boolean
}

/** Seconds from the hit at which both are down and his marks lie with him. */
export function saveDown(save: Save, death: number): number {
  return save.art ? windUp + saveBeats[save.art.clip].down : downSeconds(save.places.from, death)
}

/** Poses all that `save` has of its own `seconds` after the hit; the apex, once free, is left to the rules. */
export function playSave(save: Save, seconds: number): void {
  const { art, guard, animal, stain } = save
  if (art) {
    if (!guard) return
    if (animal && !save.free) return stageSave(guard, animal, art.hunter, art.clip, art.mark, art.yaw, seconds - windUp, art.mirror, stain)
    // Without its animal (not drawn, or the apex its own again) he lies as the scene left him.
    stageSave(guard, ghost, art.hunter, art.clip, art.mark, art.yaw, seconds - windUp, art.mirror, stain)
    return
  }
  if (guard) stageMan(guard, save.places, seconds)
  if (animal && save.places.large !== null) stageLarge(animal, save.places, seconds)
  if (stain) {
    stain.root.visible = seconds >= saveDown(save, guard?.clipLength('death') ?? 0)
    stain.root.position.set(save.places.down.x, save.places.down.y + 0.021, save.places.down.z)
  }
}

/** A stand-in the scene poses in the animal's place, so the man is placed alone. */
const ghost: AssetInstance = { root: new Object3D(), clips: [], setPose: () => {}, clipLength: () => 0, dispose: () => {} }

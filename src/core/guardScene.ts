/**
 * 05 rule 3, R140, R141 (the owner, 2026-12-19: "there's a sudden gunshot and the guard runs in. The dinosaur turns and jumps
 * on him instead. Both die, we'll need a few different sequences for how this plays out"; "Larger threats are stunned and
 * damaged but not killed"): which of Astra's sequences the rules' `guardSaves` plays, decided by the event alone, so the eye,
 * the ear and the row agree (sound's ask, asks/actors.md 03:40Z (1)).
 *
 * The side is the event's (`from`): he comes from your right in the mirrored sequences, and from behind only in her
 * `saveShoulder` (past your left shoulder). Of the sequences that come from that side, those whose swept ground
 * (GUARD_SCENE.clearance) the event's `clear` holds are played, the man's roster place choosing among them; when none fits,
 * the one that falls least short plays: the scene is drawn every time.
 */
import type { BreachEvent } from '../contract/breach.ts'
import type { GuardScene } from '../contract/view.ts'
import type { Actor } from '../contract/breach.ts'
import type { AssetName } from '../contract/asset-names.ts'
import type { BreachLevel } from '../contract/level.ts'
import { PACKS, SPECIES } from './data/species.ts'
import { GUARD_SCENE, WITNESS } from './data/look.ts'
import { forward, right, type Vec2 } from './geom/vec2.ts'
import * as exact from './geom/exactMath.ts'

type GuardSaves = Extract<BreachEvent, { kind: 'guardSaves' }>
type PackClip = Extract<GuardScene, { kind: 'pack' }>['clip']
type Species = Extract<GuardScene, { kind: 'stun' }>['species']

/**
 * Round twelve (stranger P: "only once did I see the guard arrive before he died"): he runs in from a side of the frame
 * toward its middle, whatever side the rules heard his shot from. The two sequences that enter from a side, first; past
 * your shoulder only when neither side holds one.
 */
const FROM_A_SIDE: readonly PackClip[] = ['saveSide', 'saveAhead']
type Side = 'left' | 'right'

/**
 * Metres the ground falls short of a swept box [entry, opposite, ahead, behind] entering from `side`, at most; 0 or less:
 * it fits. The scene stands GUARD_SCENE.frame's `ahead` further off (`ahead`), so it needs that much more ground ahead.
 */
function short(clear: GuardSaves['clear'], side: Side, box: readonly number[], ahead: number): number {
  const [entry, opposite] = side === 'right' ? [clear.right, clear.left] : [clear.left, clear.right]
  return Math.max(box[0]! - entry, box[1]! - opposite, box[2]! + ahead - clear.ahead, Math.max(0, box[3]! - ahead) - clear.behind)
}

/** A large animal's sides to try: the rules' first (the ear places his shot there), then the other. */
const sidesOf = (from: GuardSaves['from'], member: number): readonly Side[] =>
  from === 'right' ? ['right', 'left'] : from === 'left' ? ['left', 'right'] : member % 2 === 0 ? ['left', 'right'] : ['right', 'left']

/**
 * A pack hunter's: from your left first, whatever the rules heard. Round fifteen (stranger T: "did my round hit him?"): he
 * stays on his side of your look (GUARD_SCENE.frame), so from your left he and the raptor fall left of your rifle, held on
 * the right; from your right they fall under it. Round twelve had your right first, the scene turned in.
 */
const PACK_SIDES: readonly Side[] = ['left', 'right']

/** The scene the rules' `guardSaves` began against `asset` (the striker's), or null for an animal Astra draws none for. */
export function guardSceneOf(save: Pick<GuardSaves, 'member' | 'from' | 'clear' | 'stunSeconds'>, asset: string): GuardScene | null {
  if (Object.hasOwn(GUARD_SCENE.stunClearance, asset)) {
    const sides = sidesOf(save.from, Number(save.member))
    const species = asset as Species
    const fall = GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down
    const ways = sides.map((side) => ({ side, by: short(save.clear, side, GUARD_SCENE.stunClearance[species], GUARD_SCENE.frame.stun.ahead) }))
    const way = ways.find((w) => w.by <= 0) ?? ways.reduce((a, b) => (b.by < a.by ? b : a))
    // The stun runs from the hit and the rise after it (GUARD_SCENE.stunSeconds, riseSeconds): she lies the rest of it.
    return { kind: 'stun', species, mirror: way.side === 'right', fits: way.by <= 0, holdSeconds: Math.max(0, (save.stunSeconds ?? fall) - fall) }
  }
  if (asset !== 'animal.velociraptor' && asset !== 'animal.dilophosaurus') return null
  const boxes = GUARD_SCENE.clearance[asset]
  const by = (clip: PackClip, side: Side) => ({ clip, side, by: short(save.clear, side, boxes[clip], GUARD_SCENE.frame[clip].ahead) })
  // Of the side sequences, those the ground holds on the first side that holds any, the man's roster place choosing; then
  // past your shoulder; then the one that falls least short.
  const fitting = PACK_SIDES.map((side) => FROM_A_SIDE.map((clip) => by(clip, side)).filter((w) => w.by <= 0)).find((ws) => ws.length > 0)
  const shoulder = by('saveShoulder', 'left')
  const all = [...PACK_SIDES.flatMap((side) => FROM_A_SIDE.map((clip) => by(clip, side))), shoulder]
  const way = fitting ? fitting[Number(save.member) % fitting.length]! : shoulder.by <= 0 ? shoulder : all.reduce((a, b) => (b.by < a.by ? b : a))
  // The raptor big one (an alpha headline) is stunned by the rules, not killed: theirs again when they stand it up.
  const risesAt = save.stunSeconds === undefined ? {} : { risesAt: save.stunSeconds + GUARD_SCENE.riseSeconds }
  return { kind: 'pack', hunter: asset, clip: way.clip, mirror: way.side === 'right', fits: way.by <= 0, ...risesAt }
}

/** Seconds from the hit at which he fires: as the scene begins and, in a sequence that has it, again. */
export function guardShots(scene: GuardScene): readonly number[] {
  const again = GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex'].again
  return again === null ? [GUARD_SCENE.windUp] : [GUARD_SCENE.windUp, GUARD_SCENE.windUp + again]
}

/** Seconds from the hit until he and the animal are down. */
export const guardDown = (scene: GuardScene): number => GUARD_SCENE.windUp + GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex'].down
/** Actors round twenty (R160): the seconds from the hit at which the scene's animal meets him, where his going down begins. */
export const guardMeets = (scene: GuardScene): number => GUARD_SCENE.windUp + GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex'].meet

/**
 * Round twelve, step 3 (one clock): the seconds a scene holds from the hit, both down and the screen's hold after
 * (WITNESS.outSeconds); with no scene (an animal Astra drew none for), the longest. Nothing else lands on you meanwhile.
 */
export const GUARD_SCENE_LONGEST = GUARD_SCENE.windUp + Math.max(...Object.values(GUARD_SCENE.beats).map((b) => b.down)) + WITNESS.outSeconds
export const guardSceneSeconds = (scene: GuardScene | null): number => (scene === null ? GUARD_SCENE_LONGEST : guardDown(scene) + WITNESS.outSeconds)

/**
 * Round thirteen (the brief: "after the hits that stun it plays the stun you already route"): a stunned animal's pose by the
 * rules' clock, `remaining` seconds of its stun left (GUARD_SCENE.stunSeconds and riseSeconds from its start): Astra's fall
 * (its clip runs the scene's wind-up and blow, GUARD_SCENE.windUp + saveApex.down), her breathing hold, and her rise as the
 * rules stand it up. A man's scene poses it itself (save.ts); this is the stun drawn without one (a page opened during it).
 */
export function stunPose(remaining: number): { readonly clip: 'stunFall' | 'stunHold' | 'stunRise'; readonly clipTime: number } {
  const fall = GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down
  const since = GUARD_SCENE.stunSeconds + GUARD_SCENE.riseSeconds - remaining
  if (remaining <= GUARD_SCENE.riseSeconds) return { clip: 'stunRise', clipTime: GUARD_SCENE.riseSeconds - Math.max(0, remaining) }
  return since < fall ? { clip: 'stunFall', clipTime: Math.max(0, since) } : { clip: 'stunHold', clipTime: since - fall }
}

/** The asset an actor of the night is drawn as: a pack's or a compy's, else its species'. */
export const actorAsset = (a: Pick<Actor, 'pack' | 'kind'>): AssetName =>
  a.pack !== null || a.kind === 'compy' ? PACKS[a.kind as keyof typeof PACKS].asset : SPECIES[a.kind as keyof typeof SPECIES].asset

/**
 * Round nineteen (lane/core's 21:37Z on the island's leaders): the rules' headline state is the big one (`level.bigOne`,
 * 05 rule 8), the strongest large animal out when the headline is not one; it moves at the big one's pace (step.ts) and
 * is drawn, heard and saved from in the big one's body, not the headline's (a moss triceratops leader was drawn as a raptor).
 */
export const headlineAsset = (level: Pick<BreachLevel, 'bigOne' | 'headline'>): AssetName => SPECIES[level.bigOne?.species ?? level.headline.species].asset

/**
 * Round twelve: where `scene` stands for an eye at `you` looking along `yaw` (PlayerState's and Three's camera's: 0 faces -Z):
 * Astra's mark under the eye, moved GUARD_SCENE.frame's `ahead` along your look and turned its `lean` toward the side he
 * comes from (unmirrored, your left: the scene turns right), so his run begins inside the frame's edge.
 */
export function sceneMark(scene: Pick<GuardScene, 'kind' | 'mirror'> & { readonly clip?: PackClip }, you: Vec2, yaw: number): { readonly at: Vec2; readonly yaw: number } {
  const { lean, ahead } = GUARD_SCENE.frame[scene.kind === 'pack' && scene.clip !== undefined ? scene.clip : 'stun']
  const f = forward(yaw)
  const turn = scene.mirror ? lean.right : -lean.left
  return { at: { x: you.x + f.x * ahead, z: you.z + f.z * ahead }, yaw: yaw + (turn * Math.PI) / 180 }
}

/**
 * Where a stunned large animal lies at the end of its fall, as Astra lays it (GUARD_SCENE.stunDown) in its scene placed from
 * where you stood and looked at the hit (`you`, `yaw` as PlayerState's; sceneMark): its place, and its heading in the rules'
 * yaw (0 faces -Z). The rules lay it there, so it rises where it fell.
 */
export function stunDownAt(you: Vec2, yaw: number, species: Species, mirror: boolean): { readonly at: Vec2; readonly facing: number } {
  const [across, ahead, turn] = GUARD_SCENE.stunDown[species]
  const mark = sceneMark({ kind: 'stun', mirror }, you, yaw)
  const sign = mirror ? -1 : 1
  const r = right(mark.yaw)
  const f = forward(mark.yaw)
  const facing = mark.yaw + sign * turn + Math.PI
  return { at: { x: mark.at.x + r.x * sign * across + f.x * ahead, z: mark.at.z + r.z * sign * across + f.z * ahead }, facing: exact.atan2(exact.sin(facing), exact.cos(facing)) }
}

/**
 * Round fifteen, step 5 (the bodies at the cut): where a pack hunter's `scene` lays the man and the animal once both are
 * down (GUARD_SCENE.saveDown, Astra's last keys), for an eye that stood at `you` looking along `yaw` (PlayerState's) when
 * the scene stopped following it (GUARD_SCENE.followSeconds after the hit): each place, and its heading in the rules' yaw
 * (0 faces -Z). The rules can lay Hit.fell and the dead striker there, so a page drawing the night without the scene (a
 * reload, the page opened again) draws them where the scene left them.
 */
export function saveDownAt(scene: Extract<GuardScene, { kind: 'pack' }>, you: Vec2, yaw: number): { readonly man: Laid; readonly animal: Laid } {
  const keys = GUARD_SCENE.saveDown[scene.clip]
  const mark = sceneMark(scene, you, yaw)
  const sign = scene.mirror ? -1 : 1
  const r = right(mark.yaw)
  const f = forward(mark.yaw)
  const lay = ([across, ahead, turn]: readonly number[]): Laid => {
    const facing = mark.yaw + sign * turn! + Math.PI
    return { at: { x: mark.at.x + r.x * sign * across! + f.x * ahead!, z: mark.at.z + r.z * sign * across! + f.z * ahead! }, facing: exact.atan2(exact.sin(facing), exact.cos(facing)) }
  }
  return { man: lay(keys.guard), animal: lay(scene.hunter === 'animal.dilophosaurus' ? keys.sail : keys.runner) }
}
/** The other way round: the mark (sceneMark) of a pack hunter's `scene` that leaves the man where the rules have laid him, `facing` his heading in the rules' yaw. */
export function markOfLaid(scene: Extract<GuardScene, { kind: 'pack' }>, man: Laid): { readonly at: Vec2; readonly yaw: number } {
  const [across, ahead, turn] = GUARD_SCENE.saveDown[scene.clip].guard
  const sign = scene.mirror ? -1 : 1, yaw = man.facing - Math.PI - sign * turn!
  const r = right(yaw), f = forward(yaw)
  return { at: { x: man.at.x - r.x * sign * across! - f.x * ahead!, z: man.at.z - r.z * sign * across! - f.z * ahead! }, yaw }
}
type Laid = { readonly at: Vec2; readonly facing: number }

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
import { SAVE } from './data/breach.ts'
import { GUARD_SCENE } from './data/look.ts'
import { forward, right, type Vec2 } from './geom/vec2.ts'

type GuardSaves = Extract<BreachEvent, { kind: 'guardSaves' }>
type PackClip = Extract<GuardScene, { kind: 'pack' }>['clip']
type Species = Extract<GuardScene, { kind: 'stun' }>['species']

/** Astra's sequences by the side he comes from. */
const FROM: Readonly<Record<GuardSaves['from'], readonly PackClip[]>> = { left: ['saveSide', 'saveAhead'], right: ['saveSide', 'saveAhead'], behind: ['saveShoulder'] }

/** Metres the ground falls short of a swept box [entry, opposite, ahead, behind] entering from `from`, at most; 0 or less: it fits. */
function short(clear: GuardSaves['clear'], from: GuardSaves['from'], box: readonly number[]): number {
  const [entry, opposite] = from === 'right' ? [clear.right, clear.left] : [clear.left, clear.right]
  return Math.max(box[0]! - entry, box[1]! - opposite, box[2]! - clear.ahead, box[3]! - clear.behind)
}

/** The scene the rules' `guardSaves` began against `asset` (the striker's), or null for an animal Astra draws none for. */
export function guardSceneOf(save: Pick<GuardSaves, 'member' | 'from' | 'clear' | 'stunSeconds'>, asset: string): GuardScene | null {
  const mirror = save.from === 'right'
  if (Object.hasOwn(GUARD_SCENE.stunClearance, asset)) {
    const species = asset as Species
    const fall = GUARD_SCENE.windUp + GUARD_SCENE.beats.saveApex.down
    // The rules' stun runs from the hit and the rise after it (SAVE.stunSeconds, SAVE.riseSeconds): she lies the rest of it.
    return { kind: 'stun', species, mirror, fits: short(save.clear, save.from, GUARD_SCENE.stunClearance[species]) <= 0, holdSeconds: Math.max(0, (save.stunSeconds ?? fall) - fall) }
  }
  if (asset !== 'animal.velociraptor' && asset !== 'animal.dilophosaurus') return null
  const boxes = GUARD_SCENE.clearance[asset]
  const ways = FROM[save.from].map((clip) => ({ clip, by: short(save.clear, save.from, boxes[clip]) }))
  const fit = ways.filter((w) => w.by <= 0)
  const clip = fit.length > 0 ? fit[Number(save.member) % fit.length]!.clip : ways.reduce((a, b) => (b.by < a.by ? b : a)).clip
  // The raptor big one (an alpha headline) is stunned by the rules, not killed: theirs again when they stand it up.
  const risesAt = save.stunSeconds === undefined ? {} : { risesAt: save.stunSeconds + SAVE.riseSeconds }
  return { kind: 'pack', hunter: asset, clip, mirror, fits: fit.length > 0, ...risesAt }
}

/** Seconds from the hit at which he fires: as the scene begins and, in a sequence that has it, again. */
export function guardShots(scene: GuardScene): readonly number[] {
  const again = GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex'].again
  return again === null ? [GUARD_SCENE.windUp] : [GUARD_SCENE.windUp, GUARD_SCENE.windUp + again]
}

/** Seconds from the hit until he and the animal are down. */
export const guardDown = (scene: GuardScene): number => GUARD_SCENE.windUp + GUARD_SCENE.beats[scene.kind === 'pack' ? scene.clip : 'saveApex'].down

/**
 * Where a stunned large animal lies at the end of its fall, as Astra lays it (GUARD_SCENE.stunDown) from where you stood and
 * looked at the hit (`you`, `yaw` as PlayerState's): its place, and its heading in the rules' yaw (0 faces -Z). The rules
 * lay it there, so it rises where it fell.
 */
export function stunDownAt(you: Vec2, yaw: number, species: Species, mirror: boolean): { readonly at: Vec2; readonly facing: number } {
  const [across, ahead, turn] = GUARD_SCENE.stunDown[species]
  const sign = mirror ? -1 : 1
  const r = right(yaw)
  const f = forward(yaw)
  const facing = yaw + sign * turn + Math.PI
  return { at: { x: you.x + r.x * sign * across + f.x * ahead, z: you.z + r.z * sign * across + f.z * ahead }, facing: Math.atan2(Math.sin(facing), Math.cos(facing)) }
}

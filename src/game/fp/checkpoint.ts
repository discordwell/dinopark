/**
 * Actors round twenty (R179 (2), R175 (1), 08 section 3.2; the owner, 2026-12-19: "You get a pistol along with a map
 * because there's a little guard post outside and in the cutscene you pick both of them up."): the checkpoint's scene in
 * first person with the player's own hands, as art/checkpoint c50660c6 stages it (docs/art/looks/brochure.md, "One eye
 * through both pickups"). Until the scene the pistol lies on the booth's shelf and the map hangs on its pinboard, each in
 * the world at the kit's first eye of its clip. The scene eases your eye to the counter's crouch, then plays `takePistol`
 * and `takeMap` in one go on the rules' clock (WayView.scene): the hands, the pistol and the paper together, the eye
 * following the kit's checkpointEye; the pistol leaves the shelf on its grip frame (pistolGrip) and the map the board on
 * its own (paperGrip), not before. Once control is back the eye goes on to the rules' eye. Nothing cuts and the view
 * never leaves the eye: every frame is one camera moved, never placed.
 */
import { checkpointEye, issue, paperGrip, pistolGrip } from '../../assets/looks/brochure/index.ts'
import type { CheckpointView, WayView } from '../../contract/way.ts'
import type { CameraView, EntityView, FirstPersonView } from '../../contract/view.ts'
import type { ClipName } from '../../contract/asset-names.ts'
import type { OwnHandsView } from '../../contract/ownHands.ts'
import { REVOLVER, TAKING_UP, takingUpSeconds } from '../../core/data/ownHands.ts'
import { CHECKPOINT_EYE, MAP_FACE, PISTOL_HELD } from '../../core/data/look.ts'

/**
 * The two clips of the scene and the seconds into the one playing, `c` seconds into the pair (negative: not begun). `loads` (R271): the seconds
 * your own hands load the revolver between them (takingUp), over which the eye stays at the counter and then rises as `takePistol` has it.
 */
export function sceneClip(c: number, loads = 0): { readonly clip: 'takePistol' | 'takeMap'; readonly t: number } {
  if (loads > 0 && c >= pistolGrip) {
    const u = c - pistolGrip
    return u < loads ? { clip: 'takePistol', t: pistolGrip + (issue.takePistol - pistolGrip) * smooth((u / loads - 0.62) / 0.38) } : { clip: 'takeMap', t: Math.min(issue.takeMap, u - loads) }
  }
  return c < issue.takePistol ? { clip: 'takePistol', t: Math.max(0, c) } : { clip: 'takeMap', t: Math.min(issue.takeMap, c - issue.takePistol) }
}

/** Seconds into the pair of clips at the scene's `seconds`: the rules' pistol beat is the kit's grip frame. */
export const clipSeconds = (scene: CheckpointView): number => scene.seconds - (scene.pistolAt - pistolGrip)

/** The booth's turn as three sets it from the way its +Z looks (yaw as PlayerState.yaw), as the view stands it. */
const turnOf = (yaw: number): number => Math.atan2(-Math.sin(yaw), -Math.cos(yaw))

/** A point in the booth's frame (metres, base centre, +Z its front) in the world. */
function inWorld(way: WayView, p: readonly [number, number, number]): { x: number; y: number; z: number } {
  const turn = turnOf(way.checkpoint.facing)
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  return { x: way.checkpoint.at.x + p[0] * cos + p[2] * sin, y: p[1], z: way.checkpoint.at.z - p[0] * sin + p[2] * cos }
}

/** A world point in the booth's frame (metres along its +X and its +Z from its base centre). */
function inBooth(way: WayView, p: { readonly x: number; readonly z: number }): { x: number; z: number } {
  const turn = turnOf(way.checkpoint.facing)
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const [dx, dz] = [p.x - way.checkpoint.at.x, p.z - way.checkpoint.at.z]
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos }
}

/** The eye `c` seconds into the clips: at the booth's counter, looking into it (local yaw and pitch zero). */
export function counterEye(way: WayView, c: number, loads = 0): Pick<CameraView, 'at' | 'yaw' | 'pitch'> {
  const { clip, t } = sceneClip(c, loads)
  return { at: inWorld(way, checkpointEye(clip, t)), yaw: turnOf(way.checkpoint.facing), pitch: 0 }
}

const smooth = (k: number): number => {
  const x = Math.max(0, Math.min(1, k))
  return x * x * (3 - 2 * x)
}
const turnToward = (a: number, b: number, k: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

/**
 * `from` moved toward `to` by `k` (0 to 1), round the booth's front: in the booth's frame a curve out to
 * CHECKPOINT_EYE.standOff metres in front of the nearer end, in line with the end off to the side, so the eye never goes
 * through the booth (the bulge shrinks with the way, so two eyes in one place stay put); the turn the short way round.
 * `stoop`: the height changes over the last half (coming down to the counter's crouch), else along the whole way.
 */
function around(way: WayView, from: CameraView, to: Pick<CameraView, 'at' | 'yaw' | 'pitch'>, k: number, rest: CameraView, stoop = false, booth = false): CameraView {
  if (k >= 1) return { ...rest, at: to.at, yaw: to.yaw, pitch: to.pitch }
  const [p0, p2] = [inBooth(way, from.at), inBooth(way, to.at)]
  const reach = Math.min(1, Math.hypot(p2.x - p0.x, p2.z - p0.z) / (2 * CHECKPOINT_EYE.standOff))
  const p1 = { x: Math.abs(p0.x) > Math.abs(p2.x) ? p0.x : p2.x, z: Math.max(p0.z, p2.z) + CHECKPOINT_EYE.standOff * reach }
  const u = 1 - k
  const y = lerp(from.at.y, to.at.y, stoop ? smooth((k - 0.5) * 2) : k)
  const at = inWorld(way, [u * u * p0.x + 2 * u * k * p1.x + k * k * p2.x, y, u * u * p0.z + 2 * u * k * p1.z + k * k * p2.z])
  // Round twenty-one, step 5 (CHECKPOINT_EYE.lookLead, lookSettle): on the walk to the counter the eye turns first to the booth
  // and keeps it in the frame, then comes onto the counter's look as it crouches.
  const facing = booth ? turnToward(turnToward(from.yaw, toward(at, way.checkpoint.at), smooth(k / CHECKPOINT_EYE.lookLead)), to.yaw, smooth((k - CHECKPOINT_EYE.lookSettle) / (1 - CHECKPOINT_EYE.lookSettle))) : turnToward(from.yaw, to.yaw, k)
  return { ...rest, at, yaw: facing, pitch: lerp(from.pitch, to.pitch, k) }
}

/** The yaw (PlayerState's: forward is (-sin, -cos)) that looks from `at` to `p`. */
const toward = (at: { readonly x: number; readonly z: number }, p: { readonly x: number; readonly z: number }): number => Math.atan2(-(p.x - at.x), -(p.z - at.z))

const item = (key: string, asset: EntityView['asset'], at: EntityView['at'], clip: ClipName, clipTime: number, facing = 0, variant = 0): EntityView => ({
  key, asset, at, facing, clip, clipTime, scale: 1, length: null, tint: 'none', ...(variant === 0 ? {} : { variant }),
})

/**
 * What stands on the booth at `c` seconds into the clips (before the scene: below 0): the pistol on its shelf until its
 * grip, the map on its pinboard until its own, each where the kit's first eye of its clip puts its root.
 */
export function onTheBooth(way: WayView, c: number, loads = 0): EntityView[] {
  const turn = turnOf(way.checkpoint.facing)
  const out: EntityView[] = []
  if (c < pistolGrip) out.push(item('shelf:pistol', 'fp.pistol', inWorld(way, checkpointEye('takePistol', 0)), 'takePistol', 0, turn, loads > 0 ? OPEN_ON_THE_COUNTER : 0))
  if (c < (loads > 0 ? pistolGrip + loads : issue.takePistol) + paperGrip) out.push(item('shelf:map', 'fp.map', inWorld(way, checkpointEye('takeMap', 0)), 'takeMap', 0, turn, MAP_FACE.way.variant))
  return out
}

/**
 * What is in your hands `c` seconds into the clips: the hands, the pistol from its grip, the map from its own, one clip.
 * Round twenty-one (art/post-scene): before the clips, on the walk to the counter, the empty hands' `approach`, ending as
 * `takePistol` begins (CHECKPOINT_EYE.handsApproach).
 */
export function inTheHands(c: number, loads = 0): EntityView[] {
  const eye = { x: 0, y: 0, z: 0 }
  if (c < 0) return [item('held:hands', 'fp.hands', eye, 'approach', Math.max(0, CHECKPOINT_EYE.handsApproach + c), 0, PISTOL_HELD.hands)]
  const { clip, t } = sceneClip(c, loads)
  // R271: from the grip until the gun is loaded the hands are your own (takingUp).
  if (loads > 0 && c >= pistolGrip && clip === 'takePistol') return []
  const out = [item('held:hands', 'fp.hands', eye, clip, t, 0, PISTOL_HELD.hands)]
  if (c >= pistolGrip) out.push(item('held:pistol', 'fp.pistol', eye, clip, t))
  if (clip === 'takeMap' && t >= paperGrip) out.push(item('held:map', 'fp.map', eye, clip, t, 0, MAP_FACE.way.variant))
  return out
}

/** fp.revolver's variant with its cylinder out and its rounds beside it. */
const OPEN_ON_THE_COUNTER = 1
/** Where the gun lies on the counter as the hand closes on it, from the eye there (pistol.ts `wield`, fp.revolver's own offset). */
const LAY = { at: { x: 0.058, y: -0.154, z: -0.581 }, turn: [0, 1.42, 0] } as const

/** R271: your own hands `u` seconds after they closed on the revolver: it comes up open, takes its six one by one, is shut, raised to the eye and let down. */
export function takingUp(u: number, loads: number, idle: OwnHandsView): OwnHandsView | null {
  if (u < 0 || u >= loads) return null
  const T = TAKING_UP
  const six = REVOLVER.chambers
  const r = (u - T.liftSeconds) / T.roundSeconds
  const inIt = Math.max(0, Math.min(six, Math.floor(r)))
  const full = T.liftSeconds + six * T.roundSeconds
  const up = full + T.shutSeconds
  const share = (from: number, seconds: number): number => Math.max(0, Math.min(1, (u - from) / seconds))
  // Each goes into the chamber before his thumb, and the cylinder is turned on by one (cylinder.ts).
  const part = r < 0 || r >= six ? null : r - inIt, turns = part !== null && part >= T.home, last = inIt + (turns ? 1 : 0)
  return {
    ...idle,
    gun: 'revolver',
    drawn: 1,
    lies: { ...LAY, share: share(0, T.liftSeconds) },
    raised: share(up, T.raiseSeconds) - share(up + T.raiseSeconds + T.heldSeconds, T.lowerSeconds),
    aim: { yaw: 0, pitch: 0 },
    hammer: 0,
    trigger: 0,
    turned: inIt,
    turn: turns ? (part - T.home) / (1 - T.home) : 0,
    shot: null,
    chambers: Array.from({ length: six }, (_, i) => (i >= six - inIt || (turns && i === 0) ? 'live' : 'empty')),
    open: 1 - share(full, T.shutSeconds),
    ...(u > full && u < full + T.shutSeconds ? { shuts: true as const } : {}),
    loading: part === null || turns ? null : { of: 'round', share: part / T.home },
    palm: six - last,
    magazine: null,
    reach: null,
    took: null,
    walk: { ...idle.walk, pace: 'still' },
  }
}

/**
 * The eye through the scene: from `from` (where the scene found it) to the counter's first eye over the approach, then
 * the kit's eye on the clips. The approach is the walk the rules give before the grip, or CHECKPOINT_EYE.approachSeconds
 * of the clip's reach while that walk is shorter, never past the grip. It does not go through the booth: it curves out in
 * front of the counter (CHECKPOINT_EYE.standOff metres before it, in line with where you stood) and comes in to the
 * crouch from there, turning to the counter as it goes and stooping on its last part.
 */
export function sceneEye(way: WayView, scene: CheckpointView, from: CameraView): CameraView {
  const walk = Math.max(0, scene.pistolAt - pistolGrip)
  const approach = Math.max(walk, Math.min(CHECKPOINT_EYE.approachSeconds, walk + pistolGrip))
  const c = clipSeconds(scene)
  const k = approach <= 0 ? 1 : smooth(scene.seconds / approach)
  return around(way, from, counterEye(way, c, scene.loads), k, from, true, true)
}

/** The frame with the checkpoint's scene staged, and the booth's items to stand in the world (eye assets placed there). */
export interface Staged {
  readonly view: FirstPersonView
  readonly shelf: readonly EntityView[]
  /** R271: your own hands while they load what they have taken up, in place of the scene's. */
  readonly hands?: OwnHandsView
}

/** Far under the eye. */
const UNDER = { x: 0, y: -44, z: 0 } as const
/**
 * R446: the hands and what they take up are in the picture from the night's first one, out of sight: made as they were first seen, they held that picture up for 0.9 s, on a card that had
 * never drawn them, just as the animal outside has gone.
 */
function withHandsReady(entities: readonly EntityView[]): readonly EntityView[] {
  const ready = [item('held:hands', 'fp.hands', UNDER, 'approach', 0, 0, PISTOL_HELD.hands), item('held:pistol', 'fp.pistol', UNDER, 'takePistol', 0), item('held:map', 'fp.map', UNDER, 'takeMap', 0, 0, MAP_FACE.way.variant)]
  return [...entities, ...ready.filter((r) => !entities.some((e) => e.key === r.key))]
}

/** The screen's stage for the scene: it keeps where the scene found your eye and where it left it, on the frame clock. */
export function createCheckpoint(): (view: FirstPersonView, seconds: number) => Staged {
  let from: CameraView | null = null
  let left: { eye: CameraView; ago: number } | null = null
  return (view, seconds) => {
    const way = view.way
    if (way === undefined) {
      from = left = null
      return { view, shelf: [] }
    }
    const scene = way.scene
    if (scene !== null) {
      from ??= view.camera
      const camera = sceneEye(way, scene, from)
      left = { eye: camera, ago: 0 }
      const c = clipSeconds(scene)
      const entities = [...view.entities.filter((e) => !e.key.startsWith('held:')), ...inTheHands(c, scene.loads)]
      const hands = view.hands != null && scene.loads !== undefined ? takingUp(c - pistolGrip, scene.loads, view.hands) : null
      return { view: { ...view, camera, entities }, shelf: onTheBooth(way, c, scene.loads), ...(hands === null ? {} : { hands }) }
    }
    from = null
    // Before the scene both lie on the booth; once it has played they are yours.
    const before = view.opening != null && view.opening.beat !== 'inHand'
    const shelf = before ? onTheBooth(way, -1, view.hands != null && TAKING_UP.on ? takingUpSeconds : 0) : []
    if (left === null) return { view: before ? { ...view, entities: withHandsReady(view.entities) } : view, shelf }
    left.ago += seconds
    const k = CHECKPOINT_EYE.returnSeconds <= 0 ? 1 : smooth(left.ago / CHECKPOINT_EYE.returnSeconds)
    const camera = around(way, left.eye, view.camera, k, view.camera)
    if (k >= 1) left = null
    return { view: { ...view, camera }, shelf }
  }
}

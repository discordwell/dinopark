/**
 * Unit `fp-view`. The opening scene as the player sees it (R41, R51): the command center's dome and
 * tunnel, the claw that takes a member, the raptor behind you, the door, the turn of the view to the
 * large animal taking the small one, and the map at the door. Pure: a frame is a function of the
 * breach state, as the rest of the first-person view is. The rules are in src/core/breach/opening.ts.
 *
 * The set is asked for by name (opening.* in src/contract/asset-names.ts) and placed on the rules'
 * fixed plan (OPENING_PLAN) by `openingPoint`; its fronts face out through the door.
 */
import { COMFORT } from './comfort.ts'
import { assetSpec, type AssetName, type ClipName } from '../../contract/asset-names.ts'
import type { BreachState, OpeningState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { CameraView, EntityView, FirstPersonView, HudView, Keycap, LampView, OpeningMoment, OpeningView, SoundCue, SoundName, Vec3 } from '../../contract/view.ts'
import type { GuardScene } from '../../contract/view.ts'
import { guardSceneSeconds, guardShots } from '../guardScene.ts'
import { GRAB_AT, mapReadyAt, openingPoint, raptorAt, pairAt, planPoint, runsFor, type PlanPoint } from '../breach/opening.ts'
import { SET } from './openingSet.ts'
import { noseOf } from '../data/animals.ts'
import { domeLampBurns, gapLamps, roomEntities, shutterMoments, shuttersShake, sitsLower } from './shuttersView.ts'
import { outAir, outEntities, outLamps, outLeft, outMoments, outSky } from './outThereView.ts'
import { WAKE } from '../data/breach.ts'
import { SHUTTERS, TEARS } from '../data/openingNight.ts'
import { CHOMP, DOGS, DOOR_TRIES, OPENING, OPENING_HUNT, OPENING_PLAN } from '../data/opening.ts'
import { PROWL_LOOK, PROWL_VOICES } from '../data/prowl.ts'
import { TIDE } from '../data/tide.ts'
import { biteStage } from '../breach/biteStage.ts'
import { groundAt } from '../ground/world.ts'
import type { PrintOf } from '../../contract/journey.ts'
import { lampBurns } from './landView.ts'
import { printEntity } from './tideView.ts'
import { cutsOf } from './cuts.ts'
import { BITE_STAGE, CHECKPOINT_EYE, CLAW_WAIT, DOOR_WHEEL, FALLEN, HANDS, KEYCAP_AT, MAP_FACE, TELL } from '../data/look.ts'
import { TICK_HZ } from '../data/scale.ts'
import { PACKS, SPECIES } from '../data/species.ts'
import { add, distance, forward, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { acrossWheel } from './acrossWheel.ts'
import * as exact from '../geom/exactMath.ts'

export { SET }

/** Camera shakes: when (seconds on the cut's clock, or into `outside`), how hard (1 is the tear) and how long. */
const SHAKES = {
  thump: { at: 0.55, strength: 0.35, seconds: 0.4 },
  tear: { at: OPENING.clawSeconds, strength: 1, seconds: 0.9 },
  grab: { at: GRAB_AT, strength: 0.5, seconds: 0.5 },
  slam: { at: 0, strength: 0.9, seconds: 0.6 },
} as const
/** The door's clip time once it has long stopped shaking (opening.door: 0 to 1 swings it shut, then it shakes). */
const DOOR_AT_REST = 3
/** Radians of yaw and pitch, and metres of height, at strength 1. */
const SHAKE = { yaw: 0.035, pitch: 0.028, lift: 0.05 } as const

// ---------------------------------------------------------------- small builders

const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z })
const on = (p: Vec2, y = 0): Vec3 => ({ x: p.x, y, z: p.z })
const facingToward = (dir: Vec2): number => exact.atan2(dir.x, dir.z)
const facingOfYaw = (yaw: number): number => facingToward(forward(yaw))
const entity = (key: string, asset: AssetName, at: Vec3, more: Partial<Omit<EntityView, 'key' | 'asset' | 'at'>> = {}): EntityView => ({
  key, asset, at, facing: 0, clip: null, clipTime: 0, scale: 1, length: null, tint: 'none', ...more,
})
const clamp01 = (x: number): number => Math.max(0, Math.min(1, x))
const smooth01 = (x: number): number => exact.square(clamp01(x)) * (3 - 2 * clamp01(x))
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** The set's facing: every piece's front looks out through the door. */
const setFacing = (level: BreachLevel): number => facingOfYaw(level.opening.outward)
const at = (level: BreachLevel, p: PlanPoint, y = 0): Vec3 => on(openingPoint(level, p), y)

/** The bunker door, where the opening shuts it (look round thirteen: a waking at the door turns the eye to it). */
export const bunkerDoorAt = (level: BreachLevel, y = 0): Vec3 => at(level, { u: 0, v: 0 }, y)

const sceneAsset = (kind: SceneAnimal['kind']): AssetName => (kind in SPECIES ? SPECIES[kind as keyof typeof SPECIES].asset : PACKS[kind as keyof typeof PACKS].asset)

// ---------------------------------------------------------------- the still set and the ground it clears

/** Whether a plan point lies on the set's ground: the tunnel and its door, or the dome, with a margin. */
function onTheSet(p: PlanPoint): boolean {
  const margin = 0.6
  const tunnel = Math.abs(p.u) <= assetSpec('opening.tunnel').size[0] / 2 + margin && p.v >= -margin && p.v <= SET.domeCentre
  const r = assetSpec('opening.dome').size[0] / 2 + margin
  return tunnel || p.u * p.u + exact.square(p.v - SET.domeCentre) <= r * r
}

/** Points over an entity's footprint, every 2 m, in world metres. Flat ground (a tile) has none: the set stands on it. */
function footprint(e: EntityView): Vec2[] {
  // A house is one asset for every plan, sized for the widest: its box says nothing of where its walls stand, and the plans
  // are laid clear of the set (src/core/data/houses/compact.ts).
  if (e.asset === 'built.house') return []
  const spec = assetSpec(e.asset)
  if (spec.size[1] * e.scale <= 0.1) return []
  const across = spec.pivot === 'span' && e.length !== null ? e.length : spec.size[0] * e.scale
  const deep = spec.size[2] * e.scale
  const xs = Math.max(1, Math.ceil(across / 2))
  const zs = Math.max(1, Math.ceil(deep / 2))
  const c = exact.cos(e.facing)
  const s = exact.sin(e.facing)
  const out: Vec2[] = []
  for (let i = 0; i <= xs; i++) {
    for (let j = 0; j <= zs; j++) {
      const lx = (i / xs - 0.5) * across
      const lz = (j / zs - 0.5) * deep
      // three.js's rotation about +Y: local x goes to (cos, -sin), local z to (sin, cos).
      out.push({ x: e.at.x + lx * c + lz * s, z: e.at.z - lx * s + lz * c })
    }
  }
  return out
}

/** Whether an entity of the park stands where the set does, so the set must not show it through its walls. */
export function standsOnTheSet(level: BreachLevel, e: EntityView): boolean {
  return footprint(e).some((p) => onTheSet(planPoint(level, p)))
}

/** The frame's things that never move (lamps, relays, beacons, lockers, fences), by key, memoised per level. */
const STILL_KEYS = /^(lamp|relay|beacon|station|pen):/
const settled = new WeakMap<BreachLevel, Map<string, boolean>>()
function hiddenBySet(level: BreachLevel, e: EntityView): boolean {
  if (!STILL_KEYS.test(e.key)) return false
  let memo = settled.get(level)
  if (!memo) settled.set(level, (memo = new Map()))
  let hidden = memo.get(e.key)
  if (hidden === undefined) memo.set(e.key, (hidden = standsOnTheSet(level, e)))
  return hidden
}

/**
 * The opening's still set for the breach's scenery: the tunnel and the console (the dome and the door
 * change, so they are in each frame). It stands for the whole breach: from outside, the command
 * center is the dome and the tunnel's berm.
 */
export function openingScenery(level: BreachLevel): EntityView[] {
  const facing = setFacing(level)
  return [
    entity('opening:tunnel', 'opening.tunnel', at(level, { u: 0, v: SET.tunnelMiddle }), { facing }),
    entity('opening:console', 'bunker.console', at(level, SET.console), { facing, clip: 'idle' }),
  ]
}

// ---------------------------------------------------------------- the frame

/** Seconds since the map was picked up, while it is still held up; null otherwise. The door's grace (R30) starts at that tick and the door save is made at it. */
export function mapRaisedFor(b: BreachState): number | null {
  if (b.phase !== 'crossing' || b.save.at !== 'door' || b.reloads > 0 || b.doorSince == null || b.doorSince !== b.save.snapshot.tick) return null
  // Actors round twenty (found in .audit/r20/p0: a shot fired with the paper drawn up in both hands): under the map's
  // night the gun is in your hands from the checkpoint's last frame, so a press of fire takes the paper down at once
  // and the frame shows the pistol fire, as the rules fire it; the paper is up for the rules only while you hold M.
  if (b.mapNight !== undefined && (b.player.cooldown > 0 || b.rounds !== b.save.snapshot.rounds)) return null
  const seconds = (b.tick - b.save.snapshot.tick) / TICK_HZ
  // Look round thirty-one, step 2 (mapfix's second not_done): under the map's night the paper is the picture's for the door's
  // own tick only. R206 (ruling M, 2026-12-21): from the next the map is down until a press of M raises it, so the first
  // press after control comes back does what "Press M to bring up the map." says (before it, the scene's paper was the
  // rules' first raise and that press lowered it).
  if (b.mapNight !== undefined) return seconds === 0 ? 0 : null
  return seconds >= 0 && seconds < SET.mapRaisedSeconds ? seconds : null
}

/**
 * R206 (ruling M, the coordinating session's, map night round three): under the map's night, seconds since control came
 * back while the paper the checkpoint's scene put in the hands goes down (its rise played back over
 * CHECKPOINT_EYE.mapIdleFrom), so the map is seen put away before "Press M to bring up the map." asks for it; null once
 * it is down, once the map has been raised, or once a shot is fired (as mapRaisedFor).
 */
export function paperGoingDown(b: BreachState): number | null {
  if (b.mapNight === undefined || b.mapNight.lessonAt !== undefined || (b.map !== null && b.map.raisedSeconds > 0)) return null
  if (b.phase !== 'crossing' || b.save.at !== 'door' || b.reloads > 0 || b.doorSince == null || b.doorSince !== b.save.snapshot.tick) return null
  if (b.player.cooldown > 0 || b.rounds !== b.save.snapshot.rounds) return null
  const seconds = (b.tick - b.save.snapshot.tick) / TICK_HZ
  return seconds > 0 && seconds < CHECKPOINT_EYE.mapIdleFrom ? seconds : null
}

/** The plan point the member in the room is drawn at: the rules' when the cut's view shows it, else `memberStage`. */
function memberPlan(): PlanPoint {
  const p = OPENING_PLAN.inRoom
  const off = exact.atan2(p.u, p.v - OPENING_PLAN.spawn.v)
  return Math.abs(off) <= SET.inViewRadians ? p : SET.memberStage
}

/** How far the claw has reached from the tear toward the member, 0 to 1, by the rules' claw. */
function reachOf(level: BreachLevel, claw: Vec2): number {
  const hole = openingPoint(level, OPENING_PLAN.hole)
  const member = openingPoint(level, OPENING_PLAN.inRoom)
  return clamp01(distance(claw, hole) / Math.max(1e-6, distance(member, hole)))
}

/**
 * The claw's grip as drawn: as far from the tear toward the drawn member as the rules' claw is toward
 * theirs, high at the tear and low at the man. It stays high until it is close, so the man it carries
 * off clears the console.
 */
function gripOf(level: BreachLevel, claw: Vec2): Vec3 {
  const reach = reachOf(level, claw)
  const hole = openingPoint(level, OPENING_PLAN.hole)
  const member = openingPoint(level, memberPlan())
  return on(add(hole, scale(sub(member, hole), reach)), lerp(SET.tearHeight, SET.gripHeight, reach * reach * reach))
}

/** Seconds into the pair's scene: the `outside` beat's own clock, carried on through `map`. */
const pairSeconds = (o: OpeningState): number => (o.beat === 'outside' ? o.beatSeconds : o.beat === 'map' ? OPENING.viewTurnSeconds + o.beatSeconds : 0)

/** How much later than the rules the pair is drawn, so its bite comes once the turning view shows it. */
const PAIR_LAG = Math.max(0, OPENING.viewTurnSeconds * SET.biteShare - CHOMP.biteSeconds)

/**
 * R82, art/night-life: the pair as the renderer stages it (the kit's `stageBite`, docs/art/looks/brochure.md
 * "Opening view and renderer" 3 and 4): both at scale 1 on a ground mark fixed out along the door's axis
 * from where you stand outside, facing back at the door, in the rules' pair's clips `PAIR_LAG` later. The
 * kit lays the two across your view and joins the prey to the jaws; the view only says where and when.
 */
function stagedPair(level: BreachLevel, o: OpeningState): { large: SceneAnimal; small: SceneAnimal; bite: NonNullable<OpeningView['bite']> } | null {
  if (o.pair === null || (o.beat !== 'outside' && o.beat !== 'map')) return null
  const seconds = Math.max(0, pairSeconds(o) - PAIR_LAG)
  const pair = PAIR_LAG > 0 ? pairAt(level, seconds) : o.pair
  const { mark, facing } = biteStage(level)
  const small = pair.small
  const falling = small.clip === 'death' ? small.clipSeconds - SET.strikeSeconds : 0
  const drawnSmall: SceneAnimal = small.clip !== 'death' ? small : falling < 0 ? { ...small, clip: 'idle' } : { ...small, clipSeconds: falling }
  return { large: { ...pair.large, at: mark }, small: { ...drawnSmall, at: mark }, bite: { large: level.opening.pair.large, mark: on(mark, groundAt(level, mark)), facing, seconds } }
}

/** The living raptor's entity: his killer's mate (OpeningState.fallen) is another. */
export const raptorKey = (o: Pick<OpeningState, 'fallen'>): string => (o.fallen === undefined ? 'opening:raptor' : 'opening:mate')

/** The one walk lamp that lights the bite (breach/biteStage.ts), its arm over the mark. */
function bitePost(level: BreachLevel, burns = true): EntityView {
  const { post } = biteStage(level)
  return entity('opening:post', 'prop.lamp', on(post.at, groundAt(level, post.at)), { facing: post.facing, clip: burns ? 'on' : 'dead' })
}

const PRINTS_OF: Partial<Record<SceneAnimal['kind'], PrintOf>> = { velociraptor: 'raptor', gallimimus: 'raptor', dilophosaurus: 'crested', tyrannosaurus: 'king' }
const trodden = new WeakMap<BreachLevel, readonly EntityView[]>()
/** The way each of the two came to the mark, and the large one's from there to the guard post, where it goes by him as he steps out (bigOneNight.ts), printed in the wet ground. */
function bitePrints(level: BreachLevel): readonly EntityView[] {
  let all = trodden.get(level)
  if (all !== undefined) return all
  const { mark, right, toward } = biteStage(level), { large, small } = level.opening.pair
  const by = (r: number, t: number): Vec2 => add(mark, add(scale(right, r), scale(toward, t)))
  const walked = (key: string, kind: SceneAnimal['kind'], from: Vec2, to: Vec2, pace = 1): EntityView[] => {
    const of = PRINTS_OF[kind] ?? 'heavy', { apart } = TIDE.prints[of], stride = TIDE.prints[of].stride * pace, metres = distance(from, to), u = scale(sub(to, from), 1 / metres)
    return Array.from({ length: Math.floor(metres / stride) + 1 }, (_, k) => {
      const side = k % 2 === 0 ? apart : -apart
      return printEntity(level, `opening:print:${key}:${k}`, { at: add(from, add(scale(u, k * stride), { x: -u.z * side, z: u.x * side })), facing: facingToward(u), of })
    })
  }
  const stood = 4.2, came = stood + CHOMP.largeLungeMetres
  all = [
    ...walked('large', large, by(came, 0), by(stood - 1, 0)),
    ...walked('off', large, by(stood, 1.2), openingPoint(level, { u: -0.8, v: -3.4 })),
    // It ran, and a compy's feet leave nothing one would see.
    ...(small === 'compy' ? [] : walked('small', small, by(-CHOMP.smallRunMetres, 0), by(-1, 0), 1.9)),
  ]
  trodden.set(level, all)
  return all
}

/**
 * 446 (2026-12-27, far-10, who cuts films for a living: "THE CUT CHEATED: the lamp and the raptor the triceratops killed under it are not outside the booth when I step out"): what he saw
 * from the tunnel's door stands and lies there when he comes away from the guard post, and for as long as he is in this area: the lamp, creaking on its post in the wind, the small one under it as it fell, and
 * the prints. The lamp is one of the land's (LandLamp.bite), so whoever stands in its light is seen there and nobody walks through it.
 */
function biteLeft(level: BreachLevel, b: BreachState): EntityView[] {
  if (level.way === undefined || level.land === undefined || level.road !== undefined || level.byRoad === true) return []
  const { mark, small } = biteStage(level), i = level.land.lamps.findIndex((l) => l.bite === true), S = BITE_STAGE.left
  const swings = S.swing * exact.sin((2 * Math.PI * b.tick) / (S.seconds * TICK_HZ)) * (0.7 + 0.3 * exact.sin(b.tick / 97))
  const post = { ...bitePost(level, i < 0 || lampBurns(level, b, i)), roll: swings }
  if (b.player.underground !== null || distance(b.player.at, mark) > S.seen) return [post]
  return [post, entity('opening:small', sceneAsset(level.opening.pair.small), on(small.at, groundAt(level, small.at)), { facing: small.facing, clip: 'death', clipTime: 60 }), ...bitePrints(level)]
}

/** His hand at the wheel of the open door while E is not held (DOOR_TRIES): how far shut on its rim, how far slid off it, how hard it strains, how far the leaf has come; and which try it is, with the second it began. */
export interface DoorTry { readonly grip: number; readonly slip: number; readonly strain: number; readonly leaf: number; readonly nth: number; readonly from: number }
export function doorTry(o: OpeningState): DoorTry | null {
  const T = DOOR_TRIES
  if (T.every <= 0 || o.beat !== 'door' || o.doorShut > 0 || o.bitten !== undefined || o.doorAt === undefined) return null
  const { fallen } = o, frees = fallen === undefined ? o.doorAt : Math.max(o.doorAt, fallen.at + T.afterHim)
  if (fallen !== undefined && o.sinceCut < frees) {
    // He has the doorway before him: the leaf would shut on the man. His hand is fast on the wheel, and jumps at each shot.
    const scene: GuardScene = { kind: 'pack', clip: fallen.raptor.clip as Extract<GuardScene, { kind: 'pack' }>['clip'], mirror: false, fits: true, hunter: 'animal.velociraptor' }, began = fallen.at - guardSceneSeconds(scene)
    const jumps = guardShots(scene).reduce((most, s) => { const t = o.sinceCut - began - s; return t < 0 ? most : Math.max(most, 1 - t / T.flinch) }, 0)
    return { grip: 1 - 0.7 * jumps, slip: 0.6 * jumps, strain: 0.55 + jumps, leaf: 0, nth: -1, from: began }
  }
  const nth = Math.floor((o.sinceCut - frees) / T.every), from = frees + nth * T.every, t = o.sinceCut - from
  const holds = smooth01(t / T.grips) * (1 - smooth01((t - T.heaves) / (T.slips - T.heaves))), pulls = smooth01((t - T.grips) / (T.heaves - T.grips))
  const back = smooth01((t - T.heaves) / 0.3), slip = smooth01((t - T.heaves) / (T.slips - T.heaves)) * (1 - smooth01((t - T.slips) / (T.again - T.slips)))
  return { grip: holds, slip, strain: 0.35 + holds * pulls, leaf: T.leaf * pulls * (1 - back), nth, from }
}
/** Whether the key that shuts it is named to him now: his hand has tried it by itself for a moment, and nobody stands in the doorway for him. */
const asksForTheDoor = (o: OpeningState): boolean => { const t = doorTry(o); return t !== null && (t.nth > 0 || (t.nth === 0 && o.sinceCut - t.from >= DOOR_TRIES.tells)) }
/** How far shut the leaf is drawn: as far as the rules have it, or as far as his own hand has it for the moment. */
const leafOf = (o: OpeningState): number => (o.doorShut > 0 ? o.doorShut : (doorTry(o)?.leaf ?? 0))
/** 531 (DOGS): how far round its wheel has come under his hand, in turns: tried, drawn to by it, wound home. */
export const wheelTurned = (o: OpeningState): number => (o.doorShut > 0 ? DOGS.pull * o.doorShut + DOGS.turns * (o.dogs ?? (o.doorShut >= 1 ? 1 : 0)) : ((0.5 / (2 * Math.PI)) * (doorTry(o)?.leaf ?? 0)) / DOOR_TRIES.leaf)
/** Whether he stands at the shut door yet, winding its wheel. */
export const winds = (o: OpeningState | null): o is OpeningState => o !== null && o.beat === 'outside' && o.dogs !== undefined && o.dogs < 1

/** The eye at the door: stepping out through the doorway and turning to face back in, by `doorTurnSeconds`. */
function doorEye(level: BreachLevel, o: OpeningState, camera: CameraView): Pick<CameraView, 'at' | 'yaw'> {
  const t = smooth01(o.beatSeconds / SET.doorTurnSeconds), tug = leafOf(o) * (o.doorShut > 0 ? 0 : 1)
  // As the leaf swings to he leans to the side it leaves, and looks past it down the tunnel: from the middle, half shut it hid all that came at him (DOOR_WHEEL: a leaf of 2.4 m on a hinge at his right).
  const L = SET.doorLean, lean = smooth01((o.doorShut - L.from) / (L.most - L.from)) * (1 - smooth01((o.doorShut - L.till) / (1 - L.till)))
  // His own weight on the wheel goes the way the leaf is to go (DOOR_TRIES).
  const out = at(level, { u: -L.metres * lean - SET.doorTug * tug, v: -SET.doorEyeMetres })
  return { at: { x: lerp(camera.at.x, out.x, t), y: camera.at.y, z: lerp(camera.at.z, out.z, t) }, yaw: camera.yaw + Math.PI * t - L.turn * lean }
}

/** The door shut, he backs up against it as the look goes round to what is out there: from where he pushed it, and in no jump (446: the next picture stood a metre and a half nearer to the door). */
function offTheDoor(level: BreachLevel, o: OpeningState, camera: CameraView): Pick<CameraView, 'at' | 'yaw'> {
  const t = smooth01(o.beatSeconds / SET.doorBackSeconds), from = at(level, { u: 0, v: -SET.doorEyeMetres })
  return { at: { x: lerp(from.x, camera.at.x, t), y: camera.at.y, z: lerp(from.z, camera.at.z, t) }, yaw: camera.yaw }
}

/**
 * Lane/actors round seventeen, step 2 (CLAW_WAIT; stranger W, f256): the raptor held at bay waits as one about to: its
 * warning, then the tell's coil to the edge of its spring (the windup's seconds left, as the breach sends them), and again.
 * Round eighteen (art/night-bodies): a velociraptor feints in place of the coil, half a lunge and a snap that stops short,
 * its head kept in the frame (the coil's sank below the frame's foot at 2.5 m).
 */
function waiting(r: SceneAnimal): EntityView {
  const feints = sceneAsset(r.kind) === 'animal.velociraptor'
  const p = r.clipSeconds % (CLAW_WAIT.warnSeconds + (feints ? CLAW_WAIT.feintSeconds : CLAW_WAIT.coilSeconds))
  if (p < CLAW_WAIT.warnSeconds) return { ...sceneAnimal('opening:raptor', r, 0, 'warn'), clipTime: p }
  if (feints) return { ...sceneAnimal('opening:raptor', r, 0, 'feint'), clipTime: p - CLAW_WAIT.warnSeconds }
  const sunk = (p - CLAW_WAIT.warnSeconds) / CLAW_WAIT.coilSeconds
  return { ...sceneAnimal('opening:raptor', r, 0, 'attack'), clipTime: TELL.seconds * (1 - sunk) }
}

function sceneAnimal(key: string, a: SceneAnimal, y = 0, clip: ClipName = a.clip, scale = 1): EntityView {
  return entity(key, sceneAsset(a.kind), on(a.at, y), { facing: facingOfYaw(a.facing), clip, clipTime: a.clipSeconds, scale })
}

/** The set's moving parts, the people and animals of the scene, and the map lying at the door. */
/** Where it is drawn as he swings the door to on it: the leaf has its nose back on its own side (far-4, 2026-12-24, 66 to 71: "a raptor's head stands through the closed door": "cheap"). */
function behindLeaf(level: BreachLevel, r: SceneAnimal, doorShut: number): SceneAnimal {
  const across = Math.min(1, Math.max(0, (doorShut - 0.2) / 0.3)), p = planPoint(level, r.at), least = across * (noseOf(r.kind) + 0.15)
  return p.v >= least ? r : { ...r, at: openingPoint(level, { u: p.u, v: least }) }
}

function sceneEntities(level: BreachLevel, b: BreachState, held: boolean): EntityView[] {
  const facing = setFacing(level), o = b.opening
  const out: EntityView[] = []
  const torn = o === null || o.sinceCut >= OPENING.clawSeconds
  // Once the opening is over nobody goes back in: from outside the dome is the command center's own breach form, torn.
  const dome = at(level, { u: 0, v: SET.domeCentre })
  // R446: the room with its shutters, till the door is shut on it.
  const night = o?.shutters !== undefined, indoors = o !== null && o.beat !== 'outside' && o.beat !== 'map'
  if (night && indoors) out.push(...roomEntities(level, b, o, facing))
  else if (night) out.push(entity('opening:dome', 'opening.dome', dome, { facing, clip: 'idle', variant: 1 }))
  else out.push(o === null ? entity('opening:dome', 'building.bunker', dome, { facing, clip: 'breached' }) : entity('opening:dome', 'opening.dome', dome, { facing, clip: torn ? 'breached' : 'idle' }))
  // The door: open until use is held at it, swung shut by how far, then shaking for a while as the raptor hits it.
  const slam = o?.raptor?.clip === 'attack' && o.doorShut >= 1 ? o.raptor.clipSeconds : 0, leaf = o === null ? 1 : leafOf(o)
  out.push(entity('opening:door', 'opening.door', at(level, { u: 0, v: 0 }), { facing, clip: leaf > 0 ? 'closed' : 'open', clipTime: o === null ? DOOR_AT_REST : leaf >= 1 ? 1 + slam : leaf }))
  out.push(entity('opening:wheel', 'opening.wheel', doorWheel(level, leaf, slam), { facing: facing + leafAngle(leaf, slam), roll: 2 * Math.PI * (o === null ? DOGS.pull + DOGS.turns : wheelTurned(o)) }))
  if (o === null) return out

  const hole = openingPoint(level, OPENING_PLAN.hole)
  const standing = openingPoint(level, memberPlan())
  const grip = o.claw ? gripOf(level, o.claw.at) : null
  if (o.claw && grip) {
    out.push(entity('opening:claw', 'opening.claw', grip, { facing: facingToward(sub(standing, hole)), clip: 'attack', clipTime: o.claw.sweep }))
  }
  // R52: the member in the room, at the console, then turning on the claw, then in it; gone with it.
  const t = o.taken
  if (t && (!t.held || grip)) {
    const here = t.held && grip ? { x: grip.x, z: grip.z } : standing
    const y = t.held && grip ? Math.max(0, grip.y - SET.hangBelow) : 0
    const looking = grip && !t.held ? facingToward(sub(grip, standing)) : o.sinceCut >= OPENING.clawSeconds ? facingToward(sub(hole, standing)) : facing + Math.PI
    const clip: ClipName = t.held ? 'run' : o.sinceCut >= OPENING.clawSeconds ? 'aim' : 'idle'
    out.push(entity(`opening:member:${t.member}`, 'person.detail', on(here, y), { facing: looking, clip, clipTime: o.sinceCut, variant: t.member }))
  }
  // The raptor drops through the tear and runs at you. Behind the shut door it is at the little window for as long as he looks that way: its face was in the glass, and in the next picture the
  // corridor was empty (446; far-10, 082 and 083).
  const r = o.raptor === null ? null : o.bitten !== undefined && o.doorShut < 1 ? o.raptor : behindLeaf(level, o.raptor, o.doorShut)
  if (r && o.beat === 'outside') {
    // It throws itself at the leaf, and stands back from it with its head up at the glass.
    const hits = r.clip === 'attack' && r.clipSeconds < CLAW_WAIT.feintSeconds, back = smooth01((r.clipSeconds - CLAW_WAIT.feintSeconds) / 0.4)
    if (r.clip !== 'attack') out.push(sceneAnimal(raptorKey(o), r))
    else out.push({ ...sceneAnimal(raptorKey(o), { ...r, at: openingPoint(level, { u: 0, v: noseOf(r.kind) + 0.15 + (hits ? 0 : 0.5 * back) }), facing: level.opening.outward }, 0, hits ? 'feint' : 'warn'), clipTime: hits ? r.clipSeconds : (r.clipSeconds - CLAW_WAIT.feintSeconds) % CLAW_WAIT.warnSeconds })
  }
  if (r && o.doorShut < 1) {
    const dropping = !night && r.clipSeconds < SET.dropSeconds &&planPoint(level, r.at).v > SET.domeCentre && (o.hunter === undefined || (o.hunter.place < 0 && o.hunter.does === 'sniffs'))
    const y = dropping ? SET.tearHeight * (1 - r.clipSeconds / SET.dropSeconds) : 0
    const key = raptorKey(o)
    // R334: its head comes up once as it listens, and stays (PROWL_LOOK).
    const held = r.clip === 'listen' ? { ...r, clipSeconds: Math.min(PROWL_LOOK.listensToSeconds, r.clipSeconds) } : r
    // Its jaws at him in the gap: the snap of a feint, again and again, and not the leap's own low beginning.
    if (o.bitten !== undefined) out.push({ ...sceneAnimal(key, r, y, 'feint'), clipTime: r.clipSeconds % CLAW_WAIT.feintSeconds })
    else out.push(dropping ? sceneAnimal(key, r, y, 'leap') : r.clip === 'idle' ? { ...waiting(r), key } : sceneAnimal(key, held, y, held.clip))
  }
  // R334: the one a guard's shot brought down with him, his scene's until both lie.
  if (o.fallen !== undefined) out.push({ ...sceneAnimal('opening:raptor', o.fallen.raptor), ...(o.sinceCut < o.fallen.at ? {} : { clip: 'death' as const, clipTime: 2 + o.sinceCut - o.fallen.at }) })
  const pair = stagedPair(level, o)
  if (pair) {
    // The rules' facing goes: the kit turns both across your view about the mark.
    out.push(sceneAnimal('opening:large', { ...pair.large, facing: 0 }), sceneAnimal('opening:small', { ...pair.small, facing: 0 }))
    out.push(bitePost(level))
  }
  if (night) out.push(...outEntities(level, b, o))
  // lane/way (R175 (1)): under the map's night no map lies at your feet; it hangs at the checkpoint (FirstPersonView.way).
  if (!held && level.way === undefined) out.push(entity('opening:map', 'opening.map', at(level, OPENING_PLAN.map), { facing: facing + 0.4 }))
  return out
}

/** `behind`: you are out and on your way, and the tunnel's lights are out: a lit passage behind a shut door asked to be gone back into (playtest one-4, 071). */
function sceneLamps(level: BreachLevel, o: OpeningState | null): LampView[] {
  const behind = o === null, lamp = (key: string, p: Vec2, on_ = true): LampView => ({ key: `lamp:opening:${key}`, at: on(p), colour: 0xffffff, on: on_ })
  const out = [
    ...SET.domeLamps.map((p, i) => lamp(`dome:${i}`, openingPoint(level, p), o === null || domeLampBurns(o, i))),
    ...(o?.shutters === undefined ? [] : o.beat === 'outside' || o.beat === 'map' ? outLamps(level, o) : gapLamps(level, o)),
    ...(behind && level.way !== undefined ? [] : SET.tunnelLamps).map((p, i) => lamp(`tunnel:${i}`, openingPoint(level, p))),
    lamp('door', openingPoint(level, SET.doorLamp)),
  ]
  return out
}

/** How hard the camera shakes now, 0 to about 1. */
function shakeOf(o: OpeningState): number {
  const pulse = (s: { at: number; strength: number; seconds: number }, t: number): number => (t >= s.at && t < s.at + s.seconds ? s.strength * exact.square(1 - (t - s.at) / s.seconds) : 0)
  if (o.beat === 'outside' && o.out === undefined) return pulse(SHAKES.slam, o.beatSeconds)
  if (o.beat === 'outside' || o.beat === 'map') return 0
  if (o.shutters !== undefined && o.thrown === undefined) return shuttersShake(o)
  if (o.thrown !== undefined && o.sinceCut < o.thrown.at + 1) return pulse({ at: o.thrown.at, strength: 1.4, seconds: 1 }, o.sinceCut)
  const restart = o.deaths > 0 ? pulse({ at: GRAB_AT, strength: 1, seconds: SET.caughtSeconds }, o.sinceCut) : 0
  return Math.max(restart, pulse(SHAKES.thump, o.sinceCut), pulse(SHAKES.tear, o.sinceCut), pulse(SHAKES.grab, o.sinceCut))
}

/** The moments of the last `momentWindow` seconds, each with the sound it starts, keyed per occurrence. */
function momentsOf(level: BreachLevel, o: OpeningState): OpeningMoment[] {
  const out: OpeningMoment[] = []
  const hole = at(level, OPENING_PLAN.hole, SET.tearHeight)
  const cue = (sound: SoundName, where: Vec3 | null, volume = 1): SoundCue => ({ sound, at: where, volume })
  const recent = (now: number, then: number): boolean => now >= then && now - then < SET.momentWindow
  // After a death the scene starts again at the grab: what came before it is not heard again.
  const from = o.deaths > 0 ? GRAB_AT : 0
  const push = (name: string, then: number, cues: readonly SoundCue[]) => {
    if (then >= from && recent(o.sinceCut, then)) cues.forEach((c, i) => out.push({ key: `${name}:${o.deaths}:${i}`, cue: c }))
  }
  // The tear, the grab, the raptor's drop and the door's slam are heard from the rules' events
  // (clawTear, grab, raptorDrop, doorSlam in src/core/view/sounds.ts); the bite is heard here, when the drawn jaws close.
  const night = o.shutters !== undefined
  if (night) out.push(...(o.beat === 'outside' || o.beat === 'map' ? outMoments(level, o) : shutterMoments(level, o)))
  else push('thump', SHAKES.thump.at, [cue('animal.charge', hole, 0.8)])
  // R334: its feet as it goes round the room, and as it runs at you; it chitters when it comes and not before.
  if (o.raptor !== null && o.doorShut < 1 && (night || o.hunter !== undefined || o.fallen !== undefined) && (o.raptor.clip === 'walk' || o.raptor.clip === 'run')) {
    const every = o.raptor.clip === 'run' ? PROWL_LOOK.stepMetres.runs / OPENING.raptorSpeed : PROWL_LOOK.stepMetres.walks / OPENING_HUNT.pace
    push(`dome-step${Math.floor(o.sinceCut / every)}`, Math.floor(o.sinceCut / every) * every, [cue('animal.step', on(o.raptor.at), PROWL_VOICES.volume.step[o.raptor.clip === 'run' ? 'runs' : 'goes'])])
  }
  // At the door (OPENING_HUNT.door): the growl every bite comes after, rising over the seconds it leaves him, from where it stands or as it runs the last of the tunnel.
  if (o.raptor !== null && o.beat === 'door' && o.doorShut < 1 && o.bitten === undefined && (night || o.hunter?.does === 'comes' || o.fallen !== undefined)) {
    const least = o.doorAt! + OPENING_HUNT.door.leastSeconds, lead = Math.max(least - o.sinceCut, runsFor(level, o.raptor))
    const then = o.fallen !== undefined && o.sinceCut - o.fallen.at > OPENING_HUNT.mateSeconds + 1 ? 'mate' : 'first'
    if (lead > 0.3 && lead <= OPENING_HUNT.door.leastSeconds) out.push({ key: `door-growl:${then}`, cue: { ...cue('animal.growl', on(o.raptor.at, 1)), lead } })
  }
  if (!night && o.raptor && o.doorShut < 1 && (o.hunter === undefined || o.hunter.does === 'comes')) {
    // Each chitter's moment on the cut's clock; `push` keeps the one just heard.
    for (let k = 0, then = raptorAt(o.deaths); then <= o.sinceCut; k++) {
      then += SET.chitterGaps[k % SET.chitterGaps.length]!
      push(`chitter${k + 1}`, then, [cue('pack.chitter', on(o.raptor.at, 1), 0.7)])
    }
  }
  // Each time his own hand has the wheel and it is not enough, the iron groans and gives back (DOOR_TRIES).
  const tried = doorTry(o)
  if (tried !== null && tried.nth >= 0) push(`door-try${tried.nth}`, tried.from + DOOR_TRIES.grips, [cue('lever.stick', doorWheel(level, tried.leaf), 0.6)])
  // 531: the wheel's ratchet under his hand, a hold at a time, and its bolts going home as the look is taken from it; and what came after him throws itself at the leaf meanwhile.
  if (winds(o)) {
    const hold = Math.floor((o.dogs! * DOGS.turns) / DOGS.pull)
    out.push({ key: `door-dogs${hold}`, cue: { ...cue('hatch.ratchet', doorWheel(level, 1), 0.8), share: o.dogs! } })
    if (o.raptor?.clip === 'attack') push('door-blow', o.sinceCut - o.raptor.clipSeconds, [cue('animal.charge', at(level, { u: 0, v: 0 }, 1))])
  }
  if (o.doorShut > 0 && o.beat === 'door') push('door',o.sinceCut - o.doorShut * OPENING.doorShutSeconds, [cue('door.open', at(level, { u: 0, v: 0 }, 1), 0.7)])
  const outside = pairSeconds(o)
  const pair = stagedPair(level, o)
  const after = (name: string, then: number, cues: readonly SoundCue[]) => {
    if (o.beat !== 'dome' && o.beat !== 'tunnel' && o.beat !== 'door' && recent(outside, then)) cues.forEach((c, i) => out.push({ key: `${name}:${i}`, cue: c }))
  }
  if (o.dogs === 1) after('door-bolts', 0, [cue('hall.bolts', doorWheel(level, 1), 0.7)])
  // What followed him comes to the shut door later than he shut it: its blow on it, as it comes.
  if (o.raptor?.clip === 'attack' && outside - o.raptor.clipSeconds > 0.05) after('door-blow', outside - o.raptor.clipSeconds, [cue('animal.charge', at(level, { u: 0, v: 0 }, 1))])
  if (pair) {
    // Sound fifteen: each in its own voice, the large one's roar and the small one's death (`by`), heard where both stand.
    after('lunge', CHOMP.lungeSeconds + PAIR_LAG, [{ ...cue('animal.roar', { ...pair.bite.mark, y: 3 }), by: pair.large.kind }])
    after('bite', CHOMP.biteSeconds + PAIR_LAG + SET.strikeSeconds, [{ ...cue('animal.die', { ...pair.bite.mark, y: 1 }), by: pair.small.kind }])
  }
  return out
}

/** The scene's clock once the door is shut: the view's turn, then the map beat (the rules' `pairAt` clock). */
const sceneSeconds = (o: OpeningState): number => (o.beat === 'outside' ? o.beatSeconds : OPENING.viewTurnSeconds + o.beatSeconds)

/** Whether the drawn bite, the large one's look at you included, is still playing (BITE_STAGE.lookEndsAfterSeconds). */
export const biting = (o: OpeningState): boolean => o.beat === 'outside' || (o.beat === 'map' && sceneSeconds(o) < mapReadyAt() + BITE_STAGE.lookEndsAfterSeconds)

/**
 * Lane/actors round two: the grab (in the dome until the raptor drops in) and the bite play in the
 * bottom middle of the frame, where the hands hang; the hands sink out of it while they play.
 */
const staged = (o: OpeningState | null): boolean => o !== null && ((o.beat === 'dome' && o.raptor === null) || biting(o))

/** Hands only: the breach starts unarmed (R53). They work the door while it is being shut, and hold the map up once it is picked up. */
function heldParts(base: readonly EntityView[], o: OpeningState | null, raisedFor: number | null, way: boolean): EntityView[] {
  // Look round twenty-nine (art/checkpoint): under the map's night the map held up out of the door is the night sheet
  // where the view holds it raised (MAP_FACE.way), its grips its own, the pistol and its hand put down while it is up.
  // Actors round twenty: there the checkpoint's scene hands it over already up (art/checkpoint: takeMap's last frame is
  // the paper's idle at CHECKPOINT_EYE.mapIdleFrom), so its clock runs on from there and it does not drop to lift again.
  if (way && raisedFor !== null) return [...base.filter((e) => !e.key.startsWith('held:')), entity('held:map', 'fp.map', v3(0, MAP_FACE.way.lift, MAP_FACE.way.toward), { clip: 'idle', clipTime: raisedFor + CHECKPOINT_EYE.mapIdleFrom, variant: MAP_FACE.way.variant })]
  const kept = base.filter((e) => e.key !== 'held:rifle' && (raisedFor === null || e.key !== 'held:map'))
  return kept.flatMap((e) => {
    if (e.key !== 'held:hands') return [e]
    if (raisedFor !== null) return [{ ...e, clip: 'interact' as ClipName, clipTime: 0.6 }, entity('held:map', 'fp.map', v3(0, MAP_FACE.lift, 0), { clip: 'idle', clipTime: raisedFor })]
    if (o?.beat === 'door' && o.doorShut > 0) return [{ ...e, clip: 'interact' as ClipName, clipTime: o.doorShut * OPENING.doorShutSeconds }]
    if (staged(o)) return [{ ...e, at: { ...e.at, y: -HANDS.stagedDrop } }]
    return [e]
  })
}

/**
 * Nothing on the HUD in the opening: the one instruction is the help line's (R35). The detail's rows
 * stay in the view, since the screen shows them once, when the claw takes its man (R80, hud.ts).
 */
function quietHud(hud: HudView): HudView {
  return { ...hud, prompt: null, headlineNear: false, crosshair: false, caption: null }
}

/**
 * The breach frame with the opening drawn into it, while the opening plays and for a moment after the
 * map is picked up; the frame as it is otherwise. `base` is `breachView`'s frame of the same state.
 */
export function openingFrame(act: BreachAct, base: FirstPersonView): FirstPersonView {
  const { breach: b, level } = act
  const o = b.opening
  const raisedFor = mapRaisedFor(b)
  // The set stands through the whole breach: from outside it is the command center.
  const set = sceneEntities(level, b, o === null)
  // R446: while it plays, the one that eats the man is there and not at its own place as well.
  const eats = o === null ? undefined : level.opening.out?.eater.pen, away = new Set(eats === undefined ? [] : b.actors.filter((a) => a.pen === eats).map((a) => `actor:${a.id}`))
  const world = base.entities.filter((e) => (e.key !== 'headline' || o === null) && !away.has(e.key) && !hiddenBySet(level, e))
  const parkLamps = base.lamps.filter((l) => !hiddenBySet(level, entity(l.key, 'prop.lamp', on(l.at))))
  const lamps = [...sceneLamps(level, o), ...parkLamps]
  if (o === null && level.opening.out !== undefined) { const left = outLeft(level, b); set.push(...left.entities); lamps.push(...left.lamps) }
  else if (o === null) set.push(...biteLeft(level, b))
  if (o === null && raisedFor === null) return { ...base, entities: [...world, ...set], lamps }

  const shake = o ? shakeOf(o) * COMFORT.shake : 0
  const tick = b.tick
  const jitter = (hz: number, phase: number) => exact.sin(tick * hz + phase)
  const eye = o?.beat === 'door' ? doorEye(level, o, base.camera) : o?.beat === 'outside' ? offTheDoor(level, o, base.camera) : base.camera
  const camera = {
    ...base.camera,
    yaw: eye.yaw + shake * SHAKE.yaw * jitter(2.3, 0),
    pitch: base.camera.pitch + shake * SHAKE.pitch * jitter(1.7, 1),
    at: { ...eye.at, y: eye.at.y + shake * SHAKE.lift * jitter(2.9, 2) - (o === null ? 0 : sitsLower(o)) },
  }
  // R446: the clock of the scene that begins again stands below nothing by as much as his death takes to be seen.
  const dark = WAKE.holdSeconds + WAKE.darkSeconds, since = o === null ? Infinity : o.shutters === undefined ? (o.deaths > 0 ? o.sinceCut - GRAB_AT : Infinity) : o.out !== undefined ? (o.out.deaths > 0 ? o.out.seconds + dark : Infinity) : o.deaths > 0 ? o.sinceCut - TEARS.blows[0] + dark : Infinity
  const caught = clamp01(1 - since / SET.caughtSeconds), air = o === null ? 0 : outAir(o), sky = o === null ? 0 : outSky(o)
  const pair = o ? stagedPair(level, o) : null
  const opening: OpeningView = {
    beat: o?.beat ?? 'inHand',
    doorShut: o?.beat === 'door' && o.doorShut > 0 ? o.doorShut : null,
    caught,
    ...(o !== null && (o.shutters !== undefined || o.out !== undefined) ? { unsaid: true as const } : {}),
    mapRaised: raisedFor !== null,
    moments: o ? momentsOf(level, o) : [],
    ...(pair ? { bite: pair.bite } : {}),
    ...(o?.hunter === undefined && o?.fallen === undefined ? {} : { perched: o.hunter !== undefined && o.hunter.place < 0 }),
    ...(o !== null && asksForTheDoor(o) ? { asks: true as const } : {}),
  }
  const entities = [...heldParts(world, o, raisedFor, level.way !== undefined), ...set]
  // No rain under the dome or in the tunnel.
  const rain = base.rain && (o === null || o.beat === 'outside' || o.beat === 'map')
  // Look round twenty-four (R157 (1)): the jobs' lights are the night's, out of doors.
  const { jobLights, litAhead, mends, ...rest } = base
  const outdoors = o === null || o.beat === 'outside' || o.beat === 'map'
  const lights = outdoors ? { ...(jobLights ? { jobLights } : {}), ...(litAhead ? { litAhead } : {}), ...(mends ? { mends } : {}) } : {}
  return { ...rest, ...lights, ...(air > 0 ? { over: Math.max(base.over ?? 0, air) } : {}), ...(sky > 0 ? { sky } : {}), camera, entities, lamps, rain, hud: raisedFor !== null ? base.hud : quietHud(base.hud), opening, ...(o?.thrown === undefined || o.sinceCut >= o.thrown.at + SET.thrownSeconds ? {} : { hurt: { seconds: o.sinceCut - o.thrown.at } }), ...(o?.hunter === undefined ? {} : { prowls: { ...base.prowls, 'opening:raptor': o.hunter.does } }) }
}

// ---------------------------------------------------------------- the one instruction

/** What the player plays with: keys and the mouse, or the touch controls. */
type Controls = 'keys' | 'touch'

const WORDS: Readonly<Record<Controls, Readonly<Record<'run' | 'door', string>>>> = {
  keys: { run: 'hold Shift and W to run', door: 'Hold E to shut the door.' },
  touch: { run: 'push the stick under your left thumb all the way to run', door: 'Hold Use to shut the door.' },
}

/** Something is after him and he may not know how to run. R446: the two have run before his eyes and he stands there yet. */
const mustRun = (o: OpeningState): boolean => o.raptor !== null || (o.shutters === undefined ? o.deaths > 0 && o.sinceCut >= GRAB_AT : o.beat === 'dome' && o.shutters.ran !== undefined && o.sinceCut >= o.shutters.ran.at + SHUTTERS.tellsAfter)

/** Where the tunnel's mouth is from where you look, in words. */
function tunnelFrom(level: BreachLevel, b: BreachState): string {
  const mouth = openingPoint(level, { u: 0, v: OPENING_PLAN.tunnel.lengthMetres })
  const d = sub(mouth, b.player.at)
  const look = forward(b.player.yaw)
  const ahead = (d.x * look.x + d.z * look.z) / Math.max(1e-6, exact.hypot2(d.x, d.z))
  if (ahead < -0.5) return 'The tunnel is behind you'
  if (ahead > 0.7) return 'The tunnel is ahead'
  const side = d.x * -look.z + d.z * look.x
  return side > 0 ? 'The tunnel is to your right' : 'The tunnel is to your left'
}

/**
 * Round fifteen (05 section 6, "every key prompt becomes a keycap on what it works"): the opening's instruction as
 * keycaps, where and when openingLine said it in words: Shift and W at the tunnel's mouth while chased and not
 * running, E on the door's wheel at the door, E on the map once it can be taken.
 */
export function openingKeycaps(act: BreachAct): Keycap[] {
  const { breach: b, level } = act
  const o = b.opening
  if (o === null) return []
  switch (o.beat) {
    case 'dome':
    case 'tunnel': {
      if (!mustRun(o) || b.player.stance === 'sprint') return []
      return [{ keys: ['Shift', 'W'], at: at(level, { u: 0, v: OPENING_PLAN.tunnel.lengthMetres }, KEYCAP_AT.tunnel), hold: true }]
    }
    case 'door':
      return [{ keys: ['E'], at: doorWheel(level, leafOf(o)), hold: true }]
    case 'outside':
      return []
    // R151 (gameplay, round sixteen): the rifle and the map come to hand with no key, so no cap at the map.
    case 'map':
      return []
  }
}

/** How far the leaf stands off its frame, radians, as opening.door.ts swings it: shut as far as `shut`, and shaking for `blow` seconds since what is behind it threw itself at it. */
const leafAngle = (shut: number, blow = 0): number => (1 - smooth01(shut)) * ((DOOR_WHEEL.openDegrees * Math.PI) / 180) + (shut >= 1 ? 0.035 * exact.sin(blow * 47) * exact.dies(3 * blow) : 0)
/** The way across the door's wheel, before him. */
export const doorAcross = (level: BreachLevel, o: OpeningState, yaw: number): Vec3 => acrossWheel(setFacing(level) + leafAngle(leafOf(o)), yaw)

/** The door's wheel in the world, on its leaf as far swung shut as `shut` (DOOR_WHEEL; the door's u is its x, its v is -z). */
export function doorWheel(level: BreachLevel, shut: number, blow = 0): Vec3 {
  const angle = leafAngle(shut, blow)
  const { onLeaf: w, hinge } = DOOR_WHEEL
  const x = hinge.x + w.x * exact.cos(angle) + w.z * exact.sin(angle)
  const z = hinge.z - w.x * exact.sin(angle) + w.z * exact.cos(angle)
  return at(level, { u: x, v: -z }, w.y)
}

/**
 * R35: the opening's one instruction, only where the player would otherwise be stuck. None at the cut:
 * the tunnel behind you is the only way out. Once the raptor is in (or after it has caught you) and
 * you are not running, how to run; at the door, how to shut it; at the map, once it is in reach, how to take it.
 */
export function openingLine(act: BreachAct, controls: Controls): string {
  const { breach: b, level } = act
  const o = b.opening
  if (o === null) return ''
  const words = WORDS[controls]
  switch (o.beat) {
    case 'dome':
    case 'tunnel': {
      if (!mustRun(o) || b.player.stance === 'sprint') return ''
      const run = `${words.run[0]!.toUpperCase()}${words.run.slice(1)}`
      return o.beat === 'dome' ? `${tunnelFrom(level, b)}: ${words.run}.` : `${run}.`
    }
    case 'door':
      return words.door
    case 'outside':
      return ''
    // R151 (gameplay, round sixteen): the rifle and the map come to hand with no key, so no words at the map.
    case 'map':
      return ''
  }
}

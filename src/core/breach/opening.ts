/**
 * Unit `breach-core`. The opening scene (R41, R51, R52): the claw, the tunnel, the door, the turn of
 * the view and the map. It runs on the command center's fixed plan (src/core/data/opening.ts), placed
 * in the world by `level.opening`; the park's animals and the headline wait until it ends.
 */
import type { BreachEvent, BreachState, FirstPersonInput, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { CHOMP, OPENING, OPENING_PLAN } from '../data/opening.ts'
import { guardPostTimes } from './ownHands.ts'
import { PLAYER } from '../data/breach.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { BITE_STAGE, NIGHT_PRINT } from '../data/look.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { cellCentreWorld } from '../ids.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { movePlayer, stride, wrapAngle } from './player.ts'
import * as exact from '../geom/exactMath.ts'

/** A point of the plan: `u` metres to the right of a person walking in, `v` metres in from the door. */
export interface PlanPoint {
  readonly u: number
  readonly v: number
}

const MOUTH_V = OPENING_PLAN.tunnel.lengthMetres
const DOME_CENTRE_V = MOUTH_V + OPENING_PLAN.domeRadiusMetres
/** Seconds since the cut at which the claw has the member, and at which the raptor drops in on the first try. */
export const GRAB_AT = OPENING.clawSeconds + OPENING.clawSweepSeconds * OPENING.grabShare
export const RAPTOR_AT = GRAB_AT + OPENING.raptorAfterGrabSeconds

/** R71 (as amended 2026-12-19): when the raptor drops in on the try after `deaths` catches: later for each catch. */
export const raptorAt = (deaths: number): number => RAPTOR_AT + deaths * OPENING.dropLaterPerCatchSeconds
const EPSILON = 1e-9

/** The world point of a plan point. (Builder lane, 2026-12-20: takes any door and yaw, so the builder stands the guard post by day from a room's tunnel exit, core/frontback/checkpoint.ts.) */
export function openingPoint(level: { readonly opening: Pick<BreachLevel['opening'], 'door' | 'outward'> }, p: PlanPoint): Vec2 {
  const inward = scale(forward(level.opening.outward), -1)
  const side = right(level.opening.outward + Math.PI)
  return add(level.opening.door, add(scale(inward, p.v), scale(side, p.u)))
}

/** The plan point of a world point. */
export function planPoint(level: BreachLevel, at: Vec2): PlanPoint {
  const d = sub(at, level.opening.door)
  const inward = scale(forward(level.opening.outward), -1)
  const side = right(level.opening.outward + Math.PI)
  return { u: d.x * side.x + d.z * side.z, v: d.x * inward.x + d.z * inward.z }
}

/** The yaw that looks from `a` to `b`. */
const yawTo = (a: Vec2, b: Vec2): number => exact.atan2(-(b.x - a.x), -(b.z - a.z)) + 0

/** Where you stand at the cut: in the dome, facing the console, with full sprint. */
export function openingPlayer(level: BreachLevel): PlayerState {
  return {
    at: openingPoint(level, OPENING_PLAN.spawn),
    yaw: wrapAngle(level.opening.outward + Math.PI),
    pitch: 0,
    stance: 'walk',
    sprintLeft: PLAYER.sprintSeconds,
    underground: null,
    inside: null,
    walkedMetres: 0,
    cooldown: 0,
  }
}

/** The scene at the cut. */
export function startOpening(level: BreachLevel): OpeningState {
  const member = level.detail.inRoom
  return {
    beat: 'dome',
    beatSeconds: 0,
    sinceCut: 0,
    claw: null,
    taken: member === null ? null : { member, at: openingPoint(level, OPENING_PLAN.inRoom), held: false },
    raptor: null,
    doorShut: 0,
    view: null,
    pair: null,
    deaths: 0,
  }
}

/** R71: after a catch you stand where you stood at the cut, thrown round by the claw's swipe to face the tunnel. */
function restartPlayer(level: BreachLevel): PlayerState {
  return { ...openingPlayer(level), yaw: wrapAngle(level.opening.outward) }
}

/** R51: a death in the opening restarts it at the grab: the claw has the member, you stand where you stood at the cut. */
function restartAtGrab(level: BreachLevel, o: OpeningState): OpeningState {
  const fresh = startOpening(level)
  return { ...fresh, sinceCut: GRAB_AT, beatSeconds: GRAB_AT, claw: clawAt(level, GRAB_AT), taken: takenAt(level, fresh, GRAB_AT), deaths: o.deaths + 1 }
}

function clawAt(level: BreachLevel, sinceCut: number): OpeningState['claw'] {
  const sweep = (sinceCut - OPENING.clawSeconds) / OPENING.clawSweepSeconds
  if (sweep < 0 || sweep >= 1) return null
  const hole = openingPoint(level, OPENING_PLAN.hole)
  const member = openingPoint(level, OPENING_PLAN.inRoom)
  const reach = sweep <= OPENING.grabShare ? sweep / OPENING.grabShare : (1 - sweep) / (1 - OPENING.grabShare)
  return { at: lerp(hole, member, reach), sweep }
}

function takenAt(level: BreachLevel, o: OpeningState, sinceCut: number): OpeningState['taken'] {
  if (o.taken === null) return null
  if (sinceCut < GRAB_AT) return o.taken
  return { ...o.taken, held: true, at: clawAt(level, sinceCut)?.at ?? openingPoint(level, OPENING_PLAN.hole) }
}

// ---------------------------------------------------------------- the plan's floor

function inDome(p: PlanPoint): boolean {
  const r = OPENING_PLAN.domeRadiusMetres - PLAYER.radius
  const c = OPENING_PLAN.console
  // R71: the console stops you.
  const atConsole = Math.abs(p.u - c.u) <= c.halfWidth + PLAYER.radius && Math.abs(p.v - c.v) <= c.halfDepth + PLAYER.radius
  return !atConsole && p.u * p.u + exact.square(p.v - DOME_CENTRE_V) <= r * r
}

function inTunnel(p: PlanPoint): boolean {
  return Math.abs(p.u) <= OPENING_PLAN.tunnel.widthMetres / 2 - PLAYER.radius && p.v >= PLAYER.radius && p.v <= MOUTH_V + 1
}

const walkable = (p: PlanPoint): boolean => inDome(p) || inTunnel(p)

/** One step on the plan's floor: the whole step if it lands on the floor, else the part along one axis that does, else none. */
function stepOnPlan(from: PlanPoint, du: number, dv: number): PlanPoint {
  for (const to of [{ u: from.u + du, v: from.v + dv }, { u: from.u, v: from.v + dv }, { u: from.u + du, v: from.v }]) if (walkable(to)) return to
  return from
}

/** dome, tunnel or door by where you stand; out through the doorway is the door's beat (R64). */
function beatOf(level: BreachLevel, at: Vec2): 'dome' | 'tunnel' | 'door' {
  const p = planPoint(level, at)
  if (p.v > MOUTH_V) return 'dome'
  return p.v < 0 || distance(at, level.opening.door) <= OPENING.doorReachMetres ? 'door' : 'tunnel'
}

/** The doorway's middle, where the raptor must reach to have you once you are through it (R64). */
const doorway = (level: BreachLevel): Vec2 => openingPoint(level, { u: 0, v: 0 })
const through = (level: BreachLevel, at: Vec2): boolean => planPoint(level, at).v < 0

// ---------------------------------------------------------------- the raptor

function stepRaptor(level: BreachLevel, raptor: SceneAnimal, player: Vec2, yaw: number, seen: boolean, graceLeft: number, still: boolean): SceneAnimal {
  const r = planPoint(level, raptor.at)
  const p = planPoint(level, player)
  // In the dome with you in the tunnel, it makes for a point just inside the tunnel's mouth first;
  // with you out through the doorway, for the doorway (R64).
  const toDoor = p.v < 0
  const mouth = r.v > MOUTH_V && p.v <= MOUTH_V ? openingPoint(level, { u: 0, v: MOUTH_V - 1 }) : null
  // R154: come up on you unseen (or standing on you, where you cannot see it), it runs past into your frame and comes from there.
  const onYou = distance(raptor.at, player) < OPENING.raptorReachMetres / 2
  const cutIn = mouth === null && !toDoor && (!seen || onYou) && !still && distance(raptor.at, player) <= OPENING.cutInMetres + OPENING.raptorReachMetres ? aheadOf(level, player, yaw) : null
  const target = mouth ?? cutIn ?? (toDoor ? doorway(level) : player)
  const gap = distance(raptor.at, target)
  // Round ten (OPENING.doorGraceSeconds): you at the door, it reaches the doorway no sooner than the grace allows.
  const toGo = gap + (mouth === null ? 0 : distance(mouth, doorway(level)))
  const speed = toDoor && graceLeft > 0 ? Math.min(OPENING.raptorSpeed, Math.max(0, toGo - OPENING.raptorReachMetres - 0.05) / graceLeft) : OPENING.raptorSpeed
  // R154: seen, it comes to the edge of its reach in front of you, not onto you (where it would leave your frame).
  const room = still && mouth === null && !toDoor ? OPENING.stillHoldMetres : seen && target === player ? OPENING.raptorReachMetres / 2 : 0
  const step = Math.max(0, Math.min(gap - room, speed * TICK_SECONDS))
  const at = gap <= EPSILON ? raptor.at : add(raptor.at, scale(sub(target, raptor.at), step / gap))
  const clip = step > EPSILON ? 'run' : 'idle'
  return { ...raptor, at, facing: gap <= EPSILON ? raptor.facing : yawTo(raptor.at, target), clip, clipSeconds: clip === raptor.clip ? raptor.clipSeconds + TICK_SECONDS : 0 }
}

/** R154: the spot `OPENING.cutInMetres` ahead of you along your look, or the farthest of it the floor holds; you, when none. */
function aheadOf(level: BreachLevel, player: Vec2, yaw: number): Vec2 {
  const look = forward(yaw)
  for (let k = 1; k >= 0.25; k -= 0.25) {
    const spot = add(player, scale(look, OPENING.cutInMetres * k))
    if (walkable(planPoint(level, spot))) return spot
  }
  return player
}

// ---------------------------------------------------------------- the pair (R41 beat 5)

/**
 * The pair at `t` seconds into the `outside` beat. R89: after the bite the large one lifts its head
 * and looks at `watcher` (where you stand; by default outside the door) for a long second, then eats.
 */
export function pairAt(level: BreachLevel, t: number, watcher: Vec2 = openingPoint(level, OPENING_PLAN.outside)): NonNullable<OpeningState['pair']> {
  const bite = openingPoint(level, OPENING_PLAN.bite)
  const out = forward(level.opening.outward)
  const across = right(level.opening.outward)
  const largeFrom = add(bite, scale(out, CHOMP.largeLungeMetres))
  const smallFrom = sub(bite, scale(across, CHOMP.smallRunMetres))
  const lunge = Math.max(0, Math.min(1, (t - CHOMP.lungeSeconds) / (CHOMP.biteSeconds - CHOMP.lungeSeconds)))
  const bitten = t >= CHOMP.biteSeconds
  const lookFrom = CHOMP.biteSeconds + CHOMP.lookAfterSeconds
  const lookTo = lookFrom + CHOMP.lookSeconds
  const largeAt = lerp(largeFrom, bite, lunge)
  const looking = t >= lookFrom && t < lookTo
  const eating = t >= lookTo
  const large: SceneAnimal = {
    kind: level.opening.pair.large,
    at: largeAt,
    facing: looking ? yawTo(largeAt, watcher) : yawTo(largeFrom, bite),
    clip: looking ? 'idle' : eating ? 'eat' : bitten ? 'attack' : t >= CHOMP.lungeSeconds ? 'run' : 'idle',
    clipSeconds: looking ? t - lookFrom : eating ? t - lookTo : bitten ? t - CHOMP.biteSeconds : t >= CHOMP.lungeSeconds ? t - CHOMP.lungeSeconds : t,
  }
  const small: SceneAnimal = {
    kind: level.opening.pair.small,
    at: lerp(smallFrom, bite, Math.min(1, t / CHOMP.biteSeconds)),
    facing: yawTo(smallFrom, bite),
    clip: bitten ? 'death' : 'run',
    clipSeconds: bitten ? t - CHOMP.biteSeconds : t,
  }
  return { large, small }
}

const smooth = (x: number): number => x * x * (3 - 2 * x)

/** Whether a tick's input holds or presses a key: anything but a turn of the head. */
const keyed = (input: FirstPersonInput): boolean =>
  input.moveX !== 0 || input.moveZ !== 0 || input.sprint || input.crouch || input.use || input.fire || input.choose !== null || input.map === true

// ---------------------------------------------------------------- one tick

/**
 * One tick of the opening. Returns the breach with its opening moved on, or, when the map is picked
 * up, `done`: the caller starts the breach proper from it.
 */
export function advanceOpening(level: BreachLevel, b: BreachState, input: FirstPersonInput): { readonly state: BreachState; readonly done: boolean; readonly events: readonly BreachEvent[] } {
  const o = b.opening as OpeningState
  const dt = TICK_SECONDS
  const sinceCut = o.sinceCut + dt
  const events: BreachEvent[] = []

  if (o.beat === 'outside' || o.beat === 'map') return afterTheDoor(level, b, o, input, sinceCut)

  // ---- the claw (beats 1 and 2)
  const claw = clawAt(level, sinceCut)
  const taken = takenAt(level, o, sinceCut)
  const crossed = (t: number): boolean => o.sinceCut < t - EPSILON && sinceCut >= t - EPSILON
  if (crossed(OPENING.clawSeconds)) events.push({ kind: 'clawTear', at: openingPoint(level, OPENING_PLAN.hole) })
  if (crossed(GRAB_AT) && taken !== null) events.push({ kind: 'grab', member: taken.member, at: taken.at })
  // R160: the claw's man is the opening's death only if he stood in your frame as it took him (the frame this tick began with).
  const grabSeen = crossed(GRAB_AT) && taken !== null && b.grabSeen === undefined ? { grabSeen: inTheFrame(level, b.player, o.taken?.at ?? taken.at) } : {}

  // ---- you: you can look from the cut and move from the grab, on the plan's floor
  const s = stride(b.player, input, dt)
  let at = b.player.at
  if (sinceCut >= GRAB_AT - EPSILON && s.metres > 0) {
    const from = planPoint(level, at)
    const move = scale(s.dir, s.metres)
    const inward = scale(forward(level.opening.outward), -1)
    const side = right(level.opening.outward + Math.PI)
    at = openingPoint(level, stepOnPlan(from, move.x * side.x + move.z * side.z, move.x * inward.x + move.z * inward.z))
  }
  const movedAt = o.movedAt ?? (at.x !== b.player.at.x || at.z !== b.player.at.z ? sinceCut : undefined)
  const keyAt = o.keyAt ?? (keyed(input) ? sinceCut : undefined)
  const lookedAt = o.lookedAt ?? (sinceCut >= GRAB_AT - EPSILON && (input.yawDelta !== 0 || input.pitchDelta !== 0) ? sinceCut : undefined)
  const beat = beatOf(level, at)
  // R64, asked by the opening's screens: at the door you step out through the doorway, and shut it on what follows.
  if (beat === 'door' && o.beat !== 'door') at = openingPoint(level, OPENING_PLAN.outside)
  const { winded: _winded, ...body } = b.player
  const player: PlayerState = { ...body, ...(s.winded ? { winded: s.winded } : {}), at, yaw: s.yaw, pitch: s.pitch, stance: s.stance, sprintLeft: s.sprintLeft, walkedMetres: b.player.walkedMetres + distance(b.player.at, at) }

  // ---- the door (beat 4): hold use at it; its prompt first shows as you reach it
  const doorAt = o.doorAt ?? (beat === 'door' ? sinceCut : undefined)
  const doorShut = beat === 'door' && input.use ? Math.min(1, o.doorShut + dt / OPENING.doorShutSeconds) : o.doorShut

  // ---- the raptor (beat 3)
  let raptor = o.raptor
  // Round eighteen (stranger S, the coordinator: "four catches of the same scene before the fifth try lets them out is
  // too many: two at most"): after OPENING.catchesMost catches, the raptor drops only once you are at the door, comes no
  // nearer than stillHoldMetres and does not catch: you shut the door on it, as on the night's best moment (S, 139-140).
  const spared = o.deaths >= OPENING.catchesMost
  if (raptor === null && sinceCut >= raptorAt(o.deaths) - EPSILON && (!spared || doorAt !== undefined)) {
    const hole = openingPoint(level, OPENING_PLAN.hole)
    raptor = { kind: 'velociraptor', at: hole, facing: yawTo(hole, at), clip: 'run', clipSeconds: 0 }
    events.push({ kind: 'raptorDrop', at: hole })
  } else if (raptor !== null && doorShut < 1) {
    // Stranger G (OPENING.stillSeconds): until you first move, or stand still that long, it comes no nearer than stillHoldMetres.
    // The feel lane (strangers local-3, -4: "CAUGHT. BACK AT THE EXIT SIGN" "before I had pressed a key"): that long
    // counts from your first key, not from the grab, so one who clicks in and reads is never caught.
    // Round twenty-one (OPENING.lookHoldSeconds; stranger W looked round for 17 s with it at their face): one who only looks is held for a while, not for ever.
    const held = keyAt !== undefined
      ? sinceCut < Math.max(GRAB_AT, keyAt) + OPENING.stillSeconds - EPSILON
      : lookedAt === undefined || sinceCut < Math.max(raptorAt(o.deaths), lookedAt) + OPENING.lookHoldSeconds - EPSILON
    const still = spared || (movedAt === undefined && held)
    raptor = stepRaptor(level, raptor, at, s.yaw, o.raptorFramed !== undefined, doorAt === undefined ? 0 : doorAt + OPENING.doorGraceSeconds - sinceCut, still)
  }

  if (doorShut >= 1 - EPSILON) {
    // Shut in time: you are outside, the raptor hits the door, and the game takes the view (beat 5).
    const outside = openingPoint(level, OPENING_PLAN.outside)
    const facingDoor = yawTo(outside, level.opening.door)
    const lookAt = openingPoint(level, OPENING_PLAN.bite)
    const next: OpeningState = {
      ...o,
      beat: 'outside',
      beatSeconds: 0,
      sinceCut,
      claw: null,
      taken,
      raptor: raptor === null ? null : { ...raptor, at: openingPoint(level, { u: 0, v: OPENING.raptorReachMetres }), clip: 'attack', clipSeconds: 0 },
      doorShut: 1,
      view: { fromYaw: facingDoor, toYaw: yawTo(outside, lookAt), lookAt, share: 0 },
      pair: pairAt(level, 0),
    }
    events.push({ kind: 'doorSlam', at: doorway(level) })
    return { state: { ...b, ...grabSeen, player: { ...player, at: outside, yaw: facingDoor, pitch: 0, stance: 'walk' }, opening: next }, done: false, events }
  }

  // R64: through the doorway, it has you if it reaches the doorway before the door is shut. Round eight
  // (both strangers of 2026-12-18 let go of W to hold E at the door and woke at the EXIT sign with no
  // word why): while you hold use at the door it is shutting, and what reaches it meets the door.
  const prey = through(level, at) ? doorway(level) : at
  const shutting = beat === 'door' && input.use
  // Round sixteen (R139, the owner's: "if the player doesn't see it it doesn't matter"; the coordinator's (c)): it
  // catches you only once it has stood in your frame for STRIKE_WARNING.framedSeconds; till then it holds at your back.
  // The frame is the one on screen as this tick began (where you and it stood), not the one this tick has yet to draw.
  // Round twenty-two (sound's 17:12Z, stranger W f266: caught facing the tunnel's wall by a raptor beyond it): and seen.
  const shown = o.raptor
  const framedNow = shown !== null && inTheFrame(level, b.player, shown.at)
  const raptorFramed = framedNow ? (o.raptorFramed ?? 0) + dt : undefined
  if (raptor !== null && !shutting && !spared && distance(raptor.at, prey) <= OPENING.raptorReachMetres + EPSILON && (raptorFramed ?? 0) >= STRIKE_WARNING.framedSeconds - EPSILON) {
    // R51: caught. The opening starts again at the grab; no member, no reload, nothing on the card.
    const again = restartAtGrab(level, o)
    return { state: { ...b, ...grabSeen, player: restartPlayer(level), opening: again }, done: false, events }
  }

  const beatSeconds = beat === o.beat ? o.beatSeconds + dt : 0
  const { raptorFramed: _was, ...kept } = o
  return { state: { ...b, ...grabSeen, player, opening: { ...kept, beat, beatSeconds, sinceCut, claw, taken, raptor, doorShut, ...(doorAt === undefined ? {} : { doorAt }), ...(movedAt === undefined ? {} : { movedAt }), ...(keyAt === undefined ? {} : { keyAt }), ...(lookedAt === undefined ? {} : { lookedAt }), ...(raptorFramed === undefined ? {} : { raptorFramed }) } }, done: false, events }
}

/**
 * R160: whether `at` stands within the night's frame (NIGHT_PRINT.fovDegrees across) of where you look. Round
 * twenty-two (sound's 17:12Z): and is drawn there: nearer than NIGHT_PRINT.far, with no wall of the plan between.
 */
function inTheFrame(level: BreachLevel, player: PlayerState, at: Vec2): boolean {
  return Math.abs(wrapAngle(yawTo(player.at, at) - player.yaw)) <= (NIGHT_PRINT.fovDegrees * Math.PI) / 360 &&
    distance(player.at, at) <= NIGHT_PRINT.far && planSees(planPoint(level, player.at), planPoint(level, at))
}

/** Whether the plan's air holds the line from `a` to `b`: the dome, the tunnel and beyond the doorway, its walls whole. */
function planSees(a: PlanPoint, b: PlanPoint): boolean {
  const steps = Math.ceil(exact.hypot2(b.u - a.u, b.v - a.v) / OPENING.sightStepMetres)
  for (let i = 0; i <= steps; i++) {
    const k = steps === 0 ? 0 : i / steps
    if (!planAir({ u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k })) return false
  }
  return true
}

/** The plan's air: out beyond the door, the tunnel wall to wall, the dome to its wall (the console is a desk, seen over). */
function planAir(p: PlanPoint): boolean {
  return p.v < 0 || (Math.abs(p.u) <= OPENING_PLAN.tunnel.widthMetres / 2 && p.v <= MOUTH_V) || p.u * p.u + exact.square(p.v - DOME_CENTRE_V) <= exact.square(OPENING_PLAN.domeRadiusMetres)
}

/** R51 `map`: whether `at` is within reach of the map. */
export function mapInReach(level: BreachLevel, at: Vec2): boolean {
  return distance(at, openingPoint(level, OPENING_PLAN.map)) <= OPENING.mapReachMetres + EPSILON
}

/**
 * R100 (2026-12-18): "the truce's first scene cannot be skipped." The bite and the large one's look (R89) have played
 * `sceneSeconds` into the scene outside the door.
 */
export const mapReadyAt = (): number => CHOMP.biteSeconds + CHOMP.lookAfterSeconds + CHOMP.lookSeconds

/**
 * R151 (2026-12-19): the rifle and the map are in your hands, with no key, once the scene has played as the screen
 * draws it: the look and its turn back to eating (BITE_STAGE.lookEndsAfterSeconds past the rules' look).
 */
export const armedAt = (): number => mapReadyAt() + BITE_STAGE.lookEndsAfterSeconds

/** Beats 5 and 6: the game turns your view to the pair; then you may move, and the opening ends once the scene has played (R151). */
function afterTheDoor(level: BreachLevel, b: BreachState, given: OpeningState, input: FirstPersonInput, sinceCut: number): { state: BreachState; done: boolean; events: readonly BreachEvent[] } {
  let o = given
  const dt = TICK_SECONDS
  const beatSeconds = o.beatSeconds + dt
  const sceneSeconds = o.beat === 'outside' ? beatSeconds : OPENING.viewTurnSeconds + beatSeconds
  const pair = pairAt(level, sceneSeconds, b.player.at)
  const crossed = (at: number): boolean => sceneSeconds - dt < at - EPSILON && sceneSeconds >= at - EPSILON
  const events: BreachEvent[] = crossed(CHOMP.biteSeconds) ? [{ kind: 'chomp', at: pair.large.at }] : []
  // R89: the truce, shown: it looks at you, and goes back to eating.
  if (crossed(CHOMP.biteSeconds + CHOMP.lookAfterSeconds)) events.push({ kind: 'pairLooks', at: pair.large.at, toward: b.player.at, seconds: CHOMP.lookSeconds })
  const raptor = o.raptor === null ? null : { ...o.raptor, clipSeconds: o.raptor.clipSeconds + dt }
  if (o.beat === 'outside') {
    const view = o.view as NonNullable<OpeningState['view']>
    const share = Math.min(1, beatSeconds / OPENING.viewTurnSeconds)
    const yaw = wrapAngle(view.fromYaw + wrapAngle(view.toYaw - view.fromYaw) * smooth(share))
    const player = { ...b.player, yaw, pitch: 0 }
    if (share >= 1 - EPSILON) {
      return { state: { ...b, player, opening: { ...o, beat: 'map', beatSeconds: 0, sinceCut, view: null, pair, raptor } }, done: false, events }
    }
    return { state: { ...b, player, opening: { ...o, beatSeconds, sinceCut, view: { ...view, share }, pair, raptor } }, done: false, events }
  }
  // `map`: you have the park back under your feet, and the map at the door.
  // lane/way (R175 (1), 08 section 3.2): under the map's night you stand at the checkpoint: you may look, not walk, until
  // R100's scene has played; then its own scene holds you for CHECKPOINT.seconds while the hands take the pistol and the
  // map. Nobody leaves the tunnel without them.
  const checkpoint = level.way !== undefined
  const scene = sceneSeconds - armedAt()
  const looked = stride(b.player, input, dt)
  const player = !checkpoint ? movePlayer(level, b.player, input, dt).player : scene < -EPSILON ? { ...b.player, yaw: looked.yaw, pitch: looked.pitch } : b.player
  const opening: OpeningState = { ...o, beatSeconds, sinceCut, pair, raptor }
  const at = guardPostTimes(b)
  if (checkpoint) {
    if (crossed(armedAt())) events.push({ kind: 'checkpoint', beat: 'begins' })
    if (crossed(armedAt() + at.pistolAt)) events.push({ kind: 'checkpoint', beat: 'pistol' })
    if (crossed(armedAt() + at.mapAt)) events.push({ kind: 'checkpoint', beat: 'map' })
  }
  // R151 (2026-12-19, the coordinator's from the owner's "Agreed with giving you the rifle early" and three nights at full
  // speed: one player walked past the dead man and held the rifle at 11:50): the rifle and the map are in your hands as
  // soon as R100's scene has played, wherever you stand; no key is asked. Under the map's night, the pistol and the map at the checkpoint's scene's end.
  if (sceneSeconds >= armedAt() + (checkpoint ? at.seconds : 0) - EPSILON) {
    // Under the map's night control comes back at the booth's counter, where the scene's eye is (actors' ask), facing open
    // ground (WayLevel.checkpoint.back).
    const pose = level.way?.checkpoint.back ?? null
    const back = pose !== null ? { ...player, at: pose.at, yaw: pose.yaw, pitch: 0 } : player
    return { state: { ...b, player: back, opening }, done: true, events }
  }
  return { state: { ...b, player, opening }, done: false, events }
}

/**
 * Unit `breach-core`. The opening scene (R41, R51, R52): the claw, the tunnel, the door, the turn of
 * the view and the map. It runs on the command center's fixed plan (src/core/data/opening.ts), placed
 * in the world by `level.opening`; the park's animals and the headline wait until it ends.
 */
import type { BreachEvent, BreachState, FirstPersonInput, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { CHOMP, DOGS, OPENING, OPENING_HUNT, OPENING_PLAN } from '../data/opening.ts'
import { detailAtDoor } from './party.ts'
import { guardPostTimes } from './ownHands.ts'
import { PLAYER } from '../data/breach.ts'
import { STRIKE_WARNING } from '../data/animals.ts'
import { BITE_STAGE } from '../data/look.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { cellCentreWorld } from '../ids.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { openingPoint, type PlanPoint } from '../geom/planPoint.ts'
import { movePlayer, stride, wrapAngle } from './player.ts'
import * as exact from '../geom/exactMath.ts'
import { MOUTH_V, inTheFrame, planPoint, walkable, yawTo } from './openingPlan.ts'
import { atTheDoorway, doorway, huntsTheDome, runsAtYou, runsFor, stepDome, thrownTo } from './openingHunter.ts'
import { stooped } from './stoop.ts'
import { advanceShutters } from './shutters.ts'
import { advanceOut } from './outThere.ts'
export { openingPoint, type PlanPoint } from '../geom/planPoint.ts'
export { planPoint } from './openingPlan.ts'
export { runsFor } from './openingHunter.ts'

/** Seconds since the cut at which the claw has the member, and at which the raptor drops in on the first try. */
export const GRAB_AT = OPENING.clawSeconds + OPENING.clawSweepSeconds * OPENING.grabShare
export const RAPTOR_AT = GRAB_AT + OPENING.raptorAfterGrabSeconds

/** R71 (as amended 2026-12-19): when the raptor drops in on the try after `deaths` catches: later for each catch. */
export const raptorAt = (deaths: number): number => RAPTOR_AT + deaths * OPENING.dropLaterPerCatchSeconds
const EPSILON = 1e-9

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

const through = (level: BreachLevel, at: Vec2): boolean => planPoint(level, at).v < 0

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
  if (o.shutters !== undefined) return advanceShutters(level, b, o, input, sinceCut)

  // ---- the claw (beats 1 and 2)
  const claw = clawAt(level, sinceCut)
  const taken = takenAt(level, o, sinceCut)
  const crossed = (t: number): boolean => o.sinceCut < t - EPSILON && sinceCut >= t - EPSILON
  // R334: the set on the desk asks for him, in the voice of one of those who will answer you at the guard post; that is what the raptor comes down to.
  const hunts = huntsTheDome(level)
  const asks = hunts && crossed(GRAB_AT + OPENING_HUNT.asksAfterGrab) && taken !== null ? detailAtDoor(level, b.waiting).withYou[0] : undefined
  if (asks !== undefined && taken !== null) events.push({ kind: 'deskAsks', member: taken.member, asks, at: openingPoint(level, OPENING_PLAN.console) })
  if (crossed(OPENING.clawSeconds)) events.push({ kind: 'clawTear', at: openingPoint(level, OPENING_PLAN.hole) })
  if (crossed(GRAB_AT) && taken !== null) events.push({ kind: 'grab', member: taken.member, at: taken.at })
  // R160: the claw's man is the opening's death only if he stood in your frame as it took him (the frame this tick began with).
  const grabSeen = crossed(GRAB_AT) && taken !== null && b.grabSeen === undefined ? { grabSeen: inTheFrame(level, b.player, o.taken?.at ?? taken.at) } : {}

  // ---- you: you can look from the cut and move from the grab, on the plan's floor
  const s = stride(b.player, input, dt)
  const down = thrownTo(o, sinceCut)
  let at = down ?? b.player.at
  if (down === null && sinceCut >= GRAB_AT - EPSILON && s.metres > 0) {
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
  const player: PlayerState = { ...body, ...(s.winded ? { winded: s.winded } : {}), at, yaw: s.yaw, pitch: s.pitch, stance: s.stance, sprintLeft: s.sprintLeft, walkedMetres: b.player.walkedMetres + (down === null ? distance(b.player.at, at) : 0), ...(hunts ? stooped(b.player, down === null ? s.stance : 'crouch') : {}) }
  // R334: your own feet and your own getting down, as everywhere in the night.
  if (hunts && Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(b.player.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
  if (hunts && down === null && (player.stance === 'crouch') !== (b.player.stance === 'crouch')) events.push({ kind: 'stooped', down: player.stance === 'crouch' })

  // ---- the door (beat 4): hold use at it; its prompt first shows as you reach it
  const doorAt = o.doorAt ?? (beat === 'door' ? sinceCut : undefined)
  // R374 (far-6, 111 to 120: "a raptor hung in the air for about ten seconds until I guessed E"): his hand is on the door already. Where nothing can take
  // him any more, his guard having fallen for him or he having been caught often enough, his own arm pulls it to as the animal comes into the doorway; E is quicker.
  // One who has pushed it himself knows how, and what he lets go of is late (OPENING_HUNT.door); bitten, he slams it whatever he holds.
  // 461: E is told him here (view/opening.ts); a click shuts it too, whoever tries that first.
  const tapped = hunts && beat === 'door' && (o.tapped === true || input.fire)
  const pushed = o.pushed === true || (hunts && beat === 'door' && input.use) || tapped
  const bitten = o.bitten !== undefined
  const pulls = beat === 'door' && !input.use && !bitten && o.raptor !== null &&
    (hunts ? o.fallen !== undefined && !pushed && (o.doorShut > 0 || runsFor(level, o.raptor) <= OPENING.ownArmSeconds) : o.deaths >= OPENING.catchesMost && (o.doorShut > 0 || atTheDoorway(level, o.raptor)))
  const slams = bitten && sinceCut >= o.bitten! + OPENING_HUNT.door.biteSeconds
  // What came late has flung the leaf back out of his hand.
  const flung = (bitten && !slams) || (o.fallen?.door === true && sinceCut < o.fallen.at)
  const shuts = beat === 'door' && !bitten && !flung && (input.use || pulls || tapped)
  const doorShut = flung ? Math.max(Math.min(o.doorShut, bitten ? OPENING_HUNT.door.ajar : 0), o.doorShut - dt / OPENING_HUNT.door.flungSeconds) : shuts || slams ? Math.min(1, o.doorShut + dt / (slams ? OPENING_HUNT.door.slamSeconds : pulls ? OPENING.ownArmSeconds : OPENING.doorShutSeconds)) : o.doorShut

  // ---- the raptor (beat 3)
  const dome = hunts ? stepDome(level, b, o, { was: b.player, now: player, shutting: shuts, doorAt, doorShut, sinceCut, dropAt: RAPTOR_AT }, events) : null
  let raptor = dome === null ? o.raptor : dome.o.raptor
  // Round eighteen (stranger S, the coordinator: "four catches of the same scene before the fifth try lets them out is
  // too many: two at most"): after OPENING.catchesMost catches, the raptor drops only once you are at the door, comes no
  // nearer than stillHoldMetres and does not catch: you shut the door on it, as on the night's best moment (S, 139-140).
  const spared = o.deaths >= OPENING.catchesMost
  if (dome !== null) {
    // R334: stepped above.
  } else if (raptor === null && sinceCut >= raptorAt(o.deaths) - EPSILON && (!spared || doorAt !== undefined)) {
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
    raptor = runsAtYou(level, raptor, at, s.yaw, o.raptorFramed !== undefined, doorAt === undefined ? 0 : doorAt + OPENING.doorGraceSeconds - sinceCut, still)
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
      // 446: from where it is, and not at the door in the same moment: through the little window it was fifteen metres off, and in the next picture there.
      raptor: raptor === null ? null : dome !== null ? atTheLeaf(level, raptor, 0) : { ...raptor, at: openingPoint(level, { u: 0, v: OPENING.raptorReachMetres }), clip: 'attack', clipSeconds: 0 },
      doorShut: 1,
      ...(dome === null ? {} : { dogs: 0 }),
      view: { fromYaw: facingDoor, toYaw: yawTo(outside, lookAt), lookAt, share: 0 },
      pair: pairAt(level, 0),
    }
    events.push({ kind: 'doorSlam', at: doorway(level), ...(dome !== null && next.raptor?.clip !== 'attack' ? { alone: true as const } : {}) })
    return { state: { ...b, ...grabSeen, ...dome?.lost, player: { ...player, at: outside, yaw: facingDoor, pitch: 0, stance: 'walk' }, opening: next }, done: false, events }
  }

  // R64: through the doorway, it has you if it reaches the doorway before the door is shut. Round eight
  // (both strangers of 2026-12-18 let go of W to hold E at the door and woke at the EXIT sign with no
  // word why): while you hold use at the door it is shutting, and what reaches it meets the door.
  if (dome !== null) {
    const { raptor: _r, hunter: _h, fallen: _f, raptorFramed: _was, thrown: _t, bitten: _b, tapped: _tap, ...kept } = o
    return { state: { ...b, ...grabSeen, ...dome.lost, player, opening: { ...kept, ...(pushed ? { pushed } : {}), ...(tapped && !flung && dome.o.fallen?.at === o.fallen?.at ? { tapped } : {}), beat, beatSeconds: beat === o.beat ? o.beatSeconds + dt : 0, sinceCut, claw, taken, doorShut, ...dome.o, ...(doorAt === undefined ? {} : { doorAt }) } }, done: false, events }
  }
  const prey = through(level, at) ? doorway(level) : at
  // Round sixteen (R139, the owner's: "if the player doesn't see it it doesn't matter"; the coordinator's (c)): it
  // catches you only once it has stood in your frame for STRIKE_WARNING.framedSeconds; till then it holds at your back.
  // The frame is the one on screen as this tick began (where you and it stood), not the one this tick has yet to draw.
  // Round twenty-two (sound's 17:12Z, stranger W f266: caught facing the tunnel's wall by a raptor beyond it): and seen.
  const shown = o.raptor
  const framedNow = shown !== null && inTheFrame(level, b.player, shown.at)
  const raptorFramed = framedNow ? (o.raptorFramed ?? 0) + dt : undefined
  if (raptor !== null && !shuts && !spared && distance(raptor.at, prey) <= OPENING.raptorReachMetres + EPSILON && (raptorFramed ?? 0) >= STRIKE_WARNING.framedSeconds - EPSILON) {
    // R51: caught. The opening starts again at the grab; no member, no reload, nothing on the card.
    const again = restartAtGrab(level, o)
    return { state: { ...b, ...grabSeen, player: restartPlayer(level), opening: again }, done: false, events }
  }

  const beatSeconds = beat === o.beat ? o.beatSeconds + dt : 0
  const { raptorFramed: _was, ...kept } = o
  return { state: { ...b, ...grabSeen, player, opening: { ...kept, beat, beatSeconds, sinceCut, claw, taken, raptor, doorShut, ...(doorAt === undefined ? {} : { doorAt }), ...(movedAt === undefined ? {} : { movedAt }), ...(keyAt === undefined ? {} : { keyAt }), ...(lookedAt === undefined ? {} : { lookedAt }), ...(raptorFramed === undefined ? {} : { raptorFramed }) } }, done: false, events }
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

/** The raptor behind the shut door: it runs the rest of the tunnel and throws itself at the leaf (`attack`, from that moment on). */
function atTheLeaf(level: BreachLevel, a: SceneAnimal, dt: number): SceneAnimal {
  if (a.clip === 'attack' && dt > 0) return { ...a, clipSeconds: a.clipSeconds + dt }
  const leaf = openingPoint(level, { u: 0, v: OPENING.raptorReachMetres }), left = distance(a.at, leaf), step = OPENING.raptorSpeed * dt
  if (left <= Math.max(step, 0.3) || planPoint(level, a.at).v <= OPENING.raptorReachMetres) return { ...a, at: leaf, facing: yawTo(leaf, level.opening.door), clip: 'attack', clipSeconds: 0 }
  return { ...a, at: lerp(a.at, leaf, step / left), facing: yawTo(a.at, leaf), clip: 'run', clipSeconds: a.clip === 'run' ? a.clipSeconds + dt : 0 }
}

/** Beats 5 and 6: the game turns your view to the pair; then you may move, and the opening ends once the scene has played (R151). */
function afterTheDoor(level: BreachLevel, b: BreachState, given: OpeningState, input: FirstPersonInput, sinceCut: number): { state: BreachState; done: boolean; events: readonly BreachEvent[] } {
  let o = given
  const dt = TICK_SECONDS
  // 531: first its wheel, his face to it.
  if (o.beat === 'outside' && o.dogs !== undefined && o.dogs < 1) {
    const dogs = Math.min(1, o.dogs + dt / (input.use ? DOGS.seconds : DOGS.ownArmSeconds))
    return { state: { ...b, opening: { ...o, sinceCut, dogs: dogs > 1 - EPSILON ? 1 : dogs, raptor: o.raptor === null ? null : atTheLeaf(level, o.raptor, dt) } }, done: false, events: [] }
  }
  if (o.shutters !== undefined || o.out !== undefined) return advanceOut(level, b, o, input, sinceCut)
  const beatSeconds = o.beatSeconds + dt
  const sceneSeconds = o.beat === 'outside' ? beatSeconds : OPENING.viewTurnSeconds + beatSeconds
  const pair = pairAt(level, sceneSeconds, b.player.at)
  const crossed = (at: number): boolean => sceneSeconds - dt < at - EPSILON && sceneSeconds >= at - EPSILON
  const events: BreachEvent[] = crossed(CHOMP.biteSeconds) ? [{ kind: 'chomp', at: pair.large.at }] : []
  // R89: the truce, shown: it looks at you, and goes back to eating.
  if (crossed(CHOMP.biteSeconds + CHOMP.lookAfterSeconds)) events.push({ kind: 'pairLooks', at: pair.large.at, toward: b.player.at, seconds: CHOMP.lookSeconds })
  const raptor = o.raptor === null ? null : huntsTheDome(level) ? atTheLeaf(level, o.raptor, dt) : { ...o.raptor, clipSeconds: o.raptor.clipSeconds + dt }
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

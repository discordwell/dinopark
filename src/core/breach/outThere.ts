/**
 * Unit `breach-core`. R446: what he sees as he comes out of the tunnel's door (data/openingNight.ts has the owner's words): twelve metres off, across open ground, a
 * man with a lamp who has seen him, calls, and comes to him, and one of the player's own large animals that has him on the way. It always plays. Nobody says what it teaches: the man
 * shouted and ran and his radio talks, and he who stands still or walks is not looked at. The scene goes by a clock of its own (`OutNight.seconds`); where it is played is outPlace.ts. When the animal is off into the
 * dark the guard post's own scene follows (CHECKPOINT), as it always did.
 */
import type { BreachEvent, BreachState, FirstPersonInput, OpeningState, PlayerState, SceneAnimal } from '../../contract/breach.ts'
import type { ClipName } from '../../contract/asset-names.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { OpeningOut, OutNight } from '../../contract/openingNight.ts'
import { PLAYER, WAKE } from '../data/breach.ts'
import { DOGS, OPENING_PLAN } from '../data/opening.ts'
import { EATS, OUT_THERE as O } from '../data/openingNight.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { openingPoint } from '../geom/planPoint.ts'
import { add, distance, forward, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { inTheFrame, yawTo } from './openingPlan.ts'
import { guardPostTimes } from './ownHands.ts'
import { detailAtDoor } from './party.ts'
import { movePlayer, stride, wrapAngle } from './player.ts'
import { deathOf, type OpeningStep } from './shutters.ts'
import { stooped } from './stoop.ts'

const EPSILON = 1e-9
const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const smooth = (x: number): number => { const k = clamp(x); return k * k * (3 - 2 * k) }
const unit = (v: Vec2): Vec2 => { const l = exact.hypot2(v.x, v.z); return l < 1e-9 ? { x: 0, z: 1 } : scale(v, 1 / l) }

/** How far before its own middle each has its mouth as it takes him from the ground, metres (as the kit stages a bite, looks/brochure/opening.ts). */
export const REACHES: Readonly<Record<OpeningOut['eater']['species'], number>> = { tyrannosaurus: 4.42, dilophosaurus: 2.29, velociraptor: 1.16, gallimimus: 1.91, stegosaurus: 3.88, triceratops: 4.22, diplodocus: 7.42 }
/** How far past the man one that runs him down comes to stand, and how far off it comes out of the dark, metres. */
const PAST = 3.2, FAR = 26

/** The scene's clock from the moment it has the man. */
export const sinceHad = (n: OutNight): number => n.seconds - n.has

/** The animal as the scene has it; null: it is out in the dark yet. */
export function eaterAt(out: OpeningOut, n: OutNight): SceneAnimal | null {
  const { species: kind } = out.eater, t = sinceHad(n), come = unit(sub(out.from, out.mark)), down = EATS[kind] === 'runsDown'
  if (n.comes !== undefined) return { kind, at: n.comes.at, facing: n.comes.facing, clip: 'run', clipSeconds: n.comes.seconds }
  if (t < -O.comes) return null
  // Where it stands over him: its mouth at the mark, or, of one that ran him down, a length past it.
  const stands = add(out.mark, scale(come, down ? -PAST : REACHES[kind])), first = add(out.mark, scale(come, FAR))
  const along = (k: number): Vec2 => lerp(first, stands, k), had = yawTo(first, out.mark)
  if (t < 0) { const k = 1 + t / O.comes; return { kind, at: down ? lerp(first, add(out.mark, scale(come, REACHES[kind])), k) : along(k * (1.16 - 0.16 * k * k)), facing: had, clip: 'run', clipSeconds: t + O.comes } }
  if (down && t < 1.1) { const k = t / 1.1; return { kind, at: lerp(add(out.mark, scale(come, REACHES[kind])), stands, 1 - (1 - k) * (1 - k)), facing: had, clip: 'run', clipSeconds: O.comes + t } }
  // It turns as it goes: from the way it stood to the way off.
  const goes = t - O.goes
  if (goes < 0) return { kind, at: stands, facing: had, clip: 'idle', clipSeconds: t }
  const to = add(out.off, scale(unit(sub(out.off, out.mark)), 40)), gone = O.pace * Math.max(0, goes - 0.6 * (1 - exact.dies(goes / 0.6))), yaw = had + wrapAngle(yawTo(stands, to) - had) * smooth(goes / 2.4)
  // Along a bend: the first metres the way it stands, and more and more the way it goes.
  const on = add(stands, scale(add(scale(forward(had), 1 - smooth(goes / 3)), scale(unit(sub(to, stands)), smooth(goes / 3))), Math.min(gone, 2.2))), at = gone <= 2.2 ? on : add(on, scale(unit(sub(to, on)), gone - 2.2))
  return { kind, at, facing: yaw, clip: 'walk' as ClipName, clipSeconds: (goes * O.pace) / 2.6 }
}

/** The man till it has him: he has seen who comes out, and lifts his lamp; he comes to him; he stands, and turns to what comes. `runs`: how long he has been on his way; `lamp`: how far up he holds it, 0 to 1. */
export function manAt(out: OpeningOut, n: OutNight): { readonly at: Vec2; readonly yaw: number; readonly runs: number | null; readonly lamp: number } {
  const M = O.man, t = sinceHad(n), way = M.before - M.hears, k = clamp((t + M.before) / way), faces = yawTo(out.stands, out.mark), up = smooth((n.seconds - M.lifts) / 0.45)
  // Till then he stands half away, his lamp on the ground before him.
  if (k <= 0) return { at: out.stands, yaw: faces + 1.1 * (1 - smooth((n.seconds - M.lifts + 0.35) / 0.5)), runs: null, lamp: up }
  if (k < 1) return { at: lerp(out.stands, out.mark, k * (0.82 + 0.18 * k)), yaw: faces, runs: t + M.before, lamp: 1 - smooth((t + M.before) / 0.6) }
  return { at: out.mark, yaw: faces + wrapAngle(yawTo(out.mark, out.from) - faces) * smooth((t + M.hears) / 0.3), runs: null, lamp: 0.6 * smooth((t + M.hears) / 0.3) }
}

/** When it has him, on the scene's clock: where it is the one that was in the room, no sooner than it can have come round the house. `shut`: how long ago it left off there, seconds. */
const hasAt = (out: OpeningOut, shut: number): number => (out.eater.round !== true ? O.has : Math.max(O.has, O.round.metres / O.round.pace - shut))

export const startOut = (level: BreachLevel, o: OpeningState): OutNight => ({ seconds: 0, has: hasAt(level.opening.out!, o.sinceCut - (o.shutters?.through ?? o.sinceCut - DOGS.seconds)), sure: 0, deaths: 0 })

/** Seconds into the guard post's scene; below nothing: it has not begun. */
export const sinceOver = (n: OutNight): number => sinceHad(n) - O.over

/** A night that begins at the door (testing/cut.ts atTheDoor): the shutters, the tunnel and the man are behind him, and the guard post's scene begins. */
export const beginsAtTheDoor = (sinceCut: number): OpeningState => ({
  beat: 'map', beatSeconds: 0, sinceCut, claw: null, taken: null, raptor: null, doorShut: 1, dogs: 1, view: null, pair: null, deaths: 0, out: { seconds: O.has + O.over, has: O.has, sure: 0, deaths: 0 },
})

/** Whether he may move: his look is his own again, the dark is over, and the guard post's scene has not begun. */
const free = (n: OutNight): boolean => n.seconds >= O.turns && sinceOver(n) < 0

export function advanceOut(level: BreachLevel, b: BreachState, o: OpeningState, input: FirstPersonInput, sinceCut: number): OpeningStep {
  const dt = TICK_SECONDS, out = level.opening.out!, was = o.out ?? startOut(level, o), events: BreachEvent[] = [], H = O.hears
  const door = openingPoint(level, OPENING_PLAN.outside), first = yawTo(door, level.opening.door), to = yawTo(door, out.mark)

  // ---- him
  let player: PlayerState = b.player, ran = false
  if (was.seconds < O.turns) player = { ...b.player, yaw: wrapAngle(first + wrapAngle(to - first) * smooth(was.seconds / O.turns)), pitch: 0.07 * smooth(was.seconds / O.turns), ...stooped(b.player, 'walk') }
  else if (free(was)) {
    const next = movePlayer(level, b.player, input, dt).player, off = distance(next.at, door), held = off > distance(b.player.at, door) ? 1 - smooth((off - 0.4 * O.roams) / (0.6 * O.roams)) : 1
    ran = next.stance === 'sprint' && distance(next.at, b.player.at) > 1e-6
    const at = lerp(b.player.at, next.at, held)
    player = { ...next, at, walkedMetres: b.player.walkedMetres + distance(b.player.at, at), ...stooped(b.player, next.stance), ...(next.feet === undefined ? {} : { feet: groundAt(level, at) }) }
    if (Math.floor(player.walkedMetres / PLAYER.strideMetres) > Math.floor(b.player.walkedMetres / PLAYER.strideMetres)) events.push({ kind: 'footstep', stance: player.stance })
    if ((player.stance === 'crouch') !== (b.player.stance === 'crouch')) events.push({ kind: 'stooped', down: player.stance === 'crouch' })
  } else {
    const looked = stride(b.player, input, dt)
    player = { ...b.player, yaw: looked.yaw, pitch: looked.pitch, ...stooped(b.player, 'walk') }
  }

  // ---- what it hears: him, if he runs while it is there and until it is off
  // (Twice it has had him: from then on it minds nothing, and the night goes on.)
  const t0 = sinceHad(was), hears = was.deaths < H.most && free(was) && t0 > -O.comes && t0 < O.goes + 1.5
  let sure = Math.max(0, Math.min(1, was.sure + (hears && ran ? H.runs : -H.fades) * dt)), still = was.still, seconds = was.seconds + dt, comes = was.comes
  if (comes !== undefined) {
    // It comes, and nothing he does helps.
    const gap = distance(comes.at, player.at), reach = REACHES[out.eater.species] * 0.8, step = Math.min(Math.max(0, gap - reach), H.pace * dt)
    seconds = was.seconds
    comes = { at: add(comes.at, scale(unit(sub(player.at, comes.at)), step)), facing: yawTo(comes.at, player.at), seconds: comes.seconds + dt }
    if (gap - step <= reach + 0.05) {
      events.push({ kind: 'openingTakes', at: comes.at, by: out.eater.species, taken: deathOf(level, 'opening:eater', out.eater.species, comes.at, player.at, () => true, groundAt(level, player.at)) })
      const again: OutNight = { seconds: -WAKE.holdSeconds - WAKE.darkSeconds, has: O.has, sure: 0, deaths: was.deaths + 1 }
      return { state: { ...b, player: { ...player, at: door, yaw: first, pitch: 0, stance: 'walk' }, opening: { ...o, beat: 'outside', beatSeconds: 0, sinceCut, out: again } }, done: false, events }
    }
  } else if (still !== undefined) {
    // Its head is up at him, and the scene stands.
    seconds = was.seconds
    still = ran ? 0 : still + dt
    if (sure >= 1 - EPSILON) { const { at } = eaterAt(out, was)!; comes = { at, facing: yawTo(at, player.at), seconds: 0 } }
    else if (still >= H.lets) { still = undefined; sure = 0; seconds = was.has + O.goes - 0.6 }
  } else if (sure >= H.lifts && t0 >= O.sniffs) { still = 0; seconds = was.has + O.listens }

  // ---- the man, and what is said after him
  const crossed = (at: number): boolean => was.seconds < at - EPSILON && seconds >= at - EPSILON
  let grabSeen: Pick<BreachState, 'grabSeen'> = {}
  if (crossed(was.has)) {
    events.push({ kind: 'eaten', member: out.man, at: out.mark })
    if (out.man !== null && b.grabSeen === undefined) grabSeen = { grabSeen: inTheFrame(level, player, out.mark) }
  }
  const asks = crossed(was.has + O.sniffs) ? detailAtDoor(level, b.waiting).withYou[0] : undefined
  if (asks !== undefined && out.man !== null) events.push({ kind: 'deskAsks', member: out.man, asks, at: out.mark })

  // ---- over: the guard post
  const night: OutNight = { seconds, has: was.has, sure, deaths: was.deaths, ...(still === undefined ? {} : { still }), ...(comes === undefined ? {} : { comes }) }
  const post = guardPostTimes(b), over = was.has + O.over
  if (crossed(over)) events.push({ kind: 'checkpoint', beat: 'begins' })
  if (crossed(over + post.pistolAt)) events.push({ kind: 'checkpoint', beat: 'pistol' })
  if (crossed(over + post.mapAt)) events.push({ kind: 'checkpoint', beat: 'map' })
  const beat = seconds < O.turns ? 'outside' as const : 'map' as const, opening: OpeningState = { ...o, beat, beatSeconds: beat === o.beat ? o.beatSeconds + dt : 0, sinceCut, out: night }
  if (seconds >= over + post.seconds - EPSILON) {
    const pose = level.way?.checkpoint.back ?? null
    return { state: { ...b, ...grabSeen, player: pose === null ? player : { ...player, at: pose.at, yaw: pose.yaw, pitch: 0 }, opening }, done: true, events }
  }
  return { state: { ...b, ...grabSeen, player, opening }, done: false, events }
}

/** Where it is as control comes back, for the night to go on from (animals/bigOneNight.ts). */
export const leftAt = (out: OpeningOut): Vec2 => eaterAt(out, { seconds: O.over + 8, has: 0, sure: 0, deaths: 0 })!.at
/** Unit step to his right as he looks at the place. */
export const acrossOf = (level: BreachLevel, out: OpeningOut): Vec2 => right(yawTo(openingPoint(level, OPENING_PLAN.outside), out.mark))

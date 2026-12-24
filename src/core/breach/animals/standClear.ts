/**
 * A hunter's steps are asked for its middle alone (ground/ways.ts), and it is drawn two metres on from there each way: come up to something to look at it, it stood with its head in it, and lying by a
 * hedge with its tail in that. And a jeep of the road, which may be driven off, is no body of the ground's: nothing of an animal was held by one (far-3, 2026-12-23: "raptor half inside the jeep";
 * tools/play/inThings.ts counts it). So after every tick of theirs: none goes into a jeep that stands, and one that stands itself gives back from what it is in, or, asleep, lies round. Who hunts how
 * is not asked here.
 */
import type { Actor, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LONG, STANDS_CLEAR } from '../../data/animals.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { groundAt, moveBody, worldOf } from '../../ground/world.ts'
import { fitOf } from '../../ground/ways.ts'
import { wrapAngle } from '../player.ts'
import { deepIn } from './longBody.ts'
import { roundOf } from './prowlRounds.ts'
import { byJeeps, inAJeep } from '../../journey/jeep.ts'

type Standing = Pick<BreachState, 'jeeps' | 'actors'>
const forward = (facing: number): Vec2 => ({ x: -exact.sin(facing), z: -exact.cos(facing) })
/** How deep its nose (`way` 1) or its tail (-1) lies in what has a body, a jeep too. */
const deep = (level: BreachLevel, jeeps: BreachState['jeeps'], a: Pick<Actor, 'kind' | 'at' | 'feet'>, facing: number, way: 1 | -1): number =>
  deepIn(level, a, facing, way, jeeps === undefined ? undefined : (p) => Math.max(-9, ...jeeps.map((n) => inAJeep(n, p))))

/** The least turn that has it clear at both ends, radians to the one hand or the other; 0 where none does. */
function turnsTo(level: BreachLevel, jeeps: BreachState['jeeps'], a: Actor): number {
  for (let k = 1; k <= 12; k++) for (const by of [k, -k].map((n) => (n * Math.PI) / 12)) if (Math.max(deep(level, jeeps, a, a.facing + by, 1), deep(level, jeeps, a, a.facing + by, -1)) <= STANDS_CLEAR.in) return by
  return 0
}

export function standClear(level: BreachLevel, { jeeps, actors: before }: Standing, player: PlayerState, actors: readonly Actor[]): readonly Actor[] {
  if (level.heights === undefined) return actors
  // One that is driven goes through them, as it always has (journey/jeep.ts struckBy), and he who sits in one is to be got at.
  const stand = jeeps?.filter((n, id) => (n.road?.pace ?? 0) <= 0.3 && player.jeep?.id !== id)
  let changed = false
  const out = actors.map((a): Actor => {
    const was = before[a.id]
    if (was === undefined || a.mode === 'dead' || !(a.kind in LONG) || distance(a.at, player.at) > STANDS_CLEAR.metres) return a
    let now = a
    const by = stand === undefined || stand.length === 0 ? a.at : byJeeps({ jeeps: stand }, a.at, HEIGHTS.fits[fitOf(a.kind)].radius)
    if (by !== a.at && distance(by, a.at) > 1e-6) {
      // Straight at its side it goes along it, toward the nearer end.
      const meant = distance(a.at, was.at), went = sub(by, was.at)
      now = { ...a, at: meant > 0.01 && exact.hypot2(went.x, went.z) < meant * 0.3 ? along(stand!, by, meant) : by }
    }
    if (now.busy === undefined && now.mode !== 'leap' && now.mode !== 'charge' && distance(a.at, was.at) < 0.4 * TICK_SECONDS) now = gaveBack(level, stand, now)
    if (now !== a) changed = true
    return now
  })
  return changed ? out : actors
}

/** From beside a jeep on along it by `metres`, to the nearer of its two ends. */
function along(jeeps: NonNullable<BreachState['jeeps']>, at: Vec2, metres: number): Vec2 {
  const n = jeeps.reduce((x, y) => (distance(x.at, at) <= distance(y.at, at) ? x : y)), dir = forward(n.yaw), off = sub(at, n.at)
  const side = off.x * dir.x + off.z * dir.z >= 0 ? 1 : -1
  return { x: at.x + dir.x * side * metres, z: at.z + dir.z * side * metres }
}

function gaveBack(level: BreachLevel, jeeps: BreachState['jeeps'], a: Actor): Actor {
  const [nose, tail] = [deep(level, jeeps, a, a.facing, 1), deep(level, jeeps, a, a.facing, -1)]
  if (nose <= STANDS_CLEAR.in && tail <= STANDS_CLEAR.in) return a
  if (a.prowl?.does === 'sleeps') {
    const by = turnsTo(level, jeeps, a), most = (STANDS_CLEAR.turns * Math.PI * TICK_SECONDS) / 180
    return by === 0 ? a : { ...a, facing: wrapAngle(a.facing + Math.sign(by) * Math.min(Math.abs(by), most)) }
  }
  // One that feeds at home is set back at its place each tick (prowl.ts homeSpot): giving back from there it would tread to and fro.
  if (a.pack !== null && roundOf(level, a.pack)?.habit !== undefined && (a.prowl?.does === 'eats' || a.prowl?.does === 'listens')) return a
  // Between two things it stands as it is.
  if (nose > STANDS_CLEAR.in && tail > STANDS_CLEAR.in) return a
  const way = nose > tail ? -1 : 1, step = Math.min(STANDS_CLEAR.pace * TICK_SECONDS, Math.max(nose, tail))
  const moved = moveBody(worldOf(level), a.at, a.feet ?? groundAt(level, a.at), scale(forward(a.facing), way * step), HEIGHTS.fits[fitOf(a.kind)].radius, HEIGHTS.fits[fitOf(a.kind)].tall, TICK_SECONDS, true)
  const next = { ...a, at: moved.at, ...(a.feet === undefined ? {} : { feet: moved.feet }) }
  // Not into something with its other end.
  return deep(level, jeeps, next, a.facing, way) <= STANDS_CLEAR.in ? next : a
}

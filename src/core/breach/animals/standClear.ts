/**
 * A hunter's steps are asked for its middle alone (ground/ways.ts), and it is drawn two metres on from there each way: come up to something to look at it, it stood with its head in it, and lying by a
 * hedge with its tail in that; behind a gate it turned from side to side with its head through the steel (far-4, 2026-12-24). And a jeep of the road, which may be driven off, is no body of the
 * ground's (far-3, 2026-12-23: "raptor half inside the jeep"). So after every tick of theirs near him it is worked out here which way each one's body lies (Actor.lies): the way it goes, or as it
 * faces, coming round to that a little a tick, and never through what stands beside it. One that stands or turns gives back for its length; one that goes its way lies aside; none goes into a jeep
 * that stands. tools/play/atFences.ts and inThings.ts count what is left. Who hunts how is not asked here.
 * The wall of a cut it stands in, or walks along, is a wall to it as well (2026-12-27: heads and tails were in the bank, two metres of them, at a cut's every corner). Not to one that goes at it: that takes it in a bound.
 */
import type { Actor, BreachState, PlayerState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { LONG, STANDS_CLEAR } from '../../data/animals.ts'
import { HEIGHTS } from '../../data/ground.ts'
import { TICK_HZ, TICK_SECONDS } from '../../data/scale.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, scale, sub, type Vec2 } from '../../geom/vec2.ts'
import { groundAt, moveBody, worldOf } from '../../ground/world.ts'
import { fitOf } from '../../ground/ways.ts'
import { wantsToLie } from '../nightBody.ts'
import { wrapAngle } from '../player.ts'
import { across, edgeAcross } from './longBody.ts'
import { lies as fallen, restOf } from './lieDown.ts'
import { roundOf } from './prowlRounds.ts'
import { byJeeps, inAJeep } from '../../journey/jeep.ts'

type Standing = Pick<BreachState, 'jeeps' | 'actors'>
type Body = Pick<Actor, 'kind' | 'at' | 'feet'>
const forward = (facing: number): Vec2 => ({ x: -exact.sin(facing), z: -exact.cos(facing) })
/** Slower than this it stands or turns about where it is, metres a second (nightBody.ts wantsToLie). */
const GOES = 0.9

/** How far over its ground one is that is in its bound, metres. */
const BOUNDS = 0.3

/** Whether it takes a cut's wall in a bound now: it is in the air, or its way goes at one or comes from one. */
function bounds(level: BreachLevel, a: Actor, went: Vec2, goes: boolean): boolean {
  if (a.feet !== undefined && Math.abs(a.feet - groundAt(level, a.at)) > BOUNDS) return true
  const course = exact.atan2(-went.x, -went.z)
  return goes && ([1, -1] as const).some((way) => edgeAcross(level, a, course, way) > 0)
}

/** How much of its nose (`way` 1) or its tail (-1) is through what stands beside it, a jeep too, where it lies so. `edges`: a cut's wall too. */
function past(level: BreachLevel, jeeps: BreachState['jeeps'], a: Body, lies: number, way: 1 | -1, edges: boolean): number {
  const wire = across(level, a, lies, way, edges)?.past ?? 0
  if (jeeps === undefined || jeeps.length === 0) return wire
  const { nose, tail } = LONG[a.kind as keyof typeof LONG], long = way > 0 ? nose : tail, dir = scale(forward(lies), way)
  // As of the wire: what is past where the jeep begins, however little deep that lies in it.
  for (let s = 0; s < long - wire; s += 0.1) { const p = { x: a.at.x + dir.x * s, z: a.at.z + dir.z * s }; if (jeeps.some((n) => inAJeep(n, p) > 0)) return long - s }
  return wire
}

export function standClear(level: BreachLevel, { jeeps, actors: before }: Standing, player: PlayerState, actors: readonly Actor[]): readonly Actor[] {
  if (level.heights === undefined) return actors
  // One that is driven goes through them, as it always has (journey/jeep.ts struckBy), and he who sits in one is to be got at.
  const stand = jeeps?.filter((n, id) => (n.road?.pace ?? 0) <= 0.3 && player.jeep?.id !== id)
  let changed = false
  const out = actors.map((a): Actor => {
    const was = before[a.id]
    // One that has died comes to lie where there is room for it. What lies in a zone's rooms below is left where it fell.
    if (a.mode === 'dead' && a.rests === undefined && a.gone === undefined && player.underground === null && fallen(a.kind) && distance(a.at, player.at) <= STANDS_CLEAR.metres) {
      const rests = restOf(level, { jeeps, actors }, a, player.at)
      if (rests !== null) { changed = true; return { ...a, rests } }
    }
    if (was === undefined || a.mode === 'dead' || !(a.kind in LONG) || distance(a.at, player.at) > STANDS_CLEAR.metres) {
      if (a.lies === undefined || a.mode === 'dead') return a
      changed = true
      const { lies: _l, ...rest } = a
      return rest
    }
    let now = a
    const by = stand === undefined || stand.length === 0 ? a.at : byJeeps({ jeeps: stand }, a.at, HEIGHTS.fits[fitOf(a.kind)].radius)
    if (by !== a.at && distance(by, a.at) > 1e-6) {
      // Straight at its side it goes along it, toward the nearer end.
      const meant = distance(a.at, was.at), went = sub(by, was.at)
      now = { ...a, at: meant > 0.01 && exact.hypot2(went.x, went.z) < meant * 0.3 ? along(stand!, by, meant) : by }
    }
    changed = true
    return lain(level, stand, was, now)
  })
  return changed ? out : actors
}

/** From beside a jeep on along it by `metres`, to the nearer of its two ends. */
function along(jeeps: NonNullable<BreachState['jeeps']>, at: Vec2, metres: number): Vec2 {
  const n = jeeps.reduce((x, y) => (distance(x.at, at) <= distance(y.at, at) ? x : y)), dir = forward(n.yaw), off = sub(at, n.at)
  const side = off.x * dir.x + off.z * dir.z >= 0 ? 1 : -1
  return { x: at.x + dir.x * side * metres, z: at.z + dir.z * side * metres }
}

/** The animal with its body lying as it does this tick, and stood back where it has to. */
function lain(level: BreachLevel, jeeps: BreachState['jeeps'], was: Actor, a: Actor): Actor {
  const sleeps = a.mode === 'prowl' && a.prowl?.does === 'sleeps', had = was.lies ?? was.facing, went = scale(sub(a.at, was.at), TICK_HZ), goes = exact.hypot2(went.x, went.z) >= GOES
  const wants = a.mode === 'crouch' || a.mode === 'leap' || sleeps ? a.facing : wrapAngle(wantsToLie(a.facing + Math.PI, went) - Math.PI)
  const left = wrapAngle(wants - had), next = wrapAngle(had + left * STANDS_CLEAR.share)
  const edges = !bounds(level, a, went, goes)
  const over = (at: Body, lies: number): number => Math.max(past(level, jeeps, at, lies, 1, edges), past(level, jeeps, at, lies, -1, edges))
  // In the air, or at a man, it is as it is.
  if (a.mode === 'leap' || a.busy !== undefined || over(a, next) <= STANDS_CLEAR.wire) return { ...a, lies: next }

  if (sleeps) {
    const by = clearNear(over, a, a.facing, 1), most = (STANDS_CLEAR.turns * Math.PI * TICK_SECONDS) / 180
    const facing = by === null ? a.facing : wrapAngle(a.facing + Math.max(-most, Math.min(most, by)))
    return { ...a, facing, lies: facing }
  }
  // One that feeds at home is set back at its place each tick (prowl.ts homeSpot): giving back from there it would tread to and fro. It lies round.
  const stays = a.pack !== null && roundOf(level, a.pack)?.habit !== undefined && (a.prowl?.does === 'eats' || a.prowl?.does === 'listens')
  let at: Actor = a
  if (!goes && !stays) at = gaveBack(level, jeeps, a, wants, over, edges)
  // As far round as there is room for from where it lay; and where it lay itself is not clear any more, the nearest way to what it wants that is.
  for (const share of [1, 0.5, 0]) { const lies = wrapAngle(had + left * STANDS_CLEAR.share * share); if (over(at, lies) <= STANDS_CLEAR.wire) return { ...at, lies } }
  const by = clearNear(over, at, had, wrapAngle(wants - had) >= 0 ? 1 : -1, goes), most = (STANDS_CLEAR.round * Math.PI * TICK_SECONDS) / 180
  return { ...at, lies: by === null ? next : wrapAngle(had + Math.max(-most, Math.min(most, by))) }
}

/** The least turn from `lies` that has it clear at both ends, radians, to the side `first` where both are as near; where none does, null for one that goes, and for one that stands the turn that has the least of it in something. */
function clearNear(over: (a: Body, lies: number) => number, a: Actor, lies: number, first: 1 | -1, goes = false): number | null {
  let [least, best] = [over(a, lies) - 0.1, 0]
  for (let k = 1; k <= 12; k++) for (const by of [k * first, -k * first]) {
    const turn = (by * Math.PI) / 12, left = over(a, lies + turn)
    if (left <= STANDS_CLEAR.wire) return turn
    if (left < least) [least, best] = [left, turn]
  }
  return goes ? null : best
}

/** One that stands, stood back along the way it wants to lie by what of its nose or its tail has no room that way. */
function gaveBack(level: BreachLevel, jeeps: BreachState['jeeps'], a: Actor, wants: number, over: (a: Body, lies: number) => number, edges: boolean): Actor {
  const [nose, tail] = [past(level, jeeps, a, wants, 1, edges), past(level, jeeps, a, wants, -1, edges)]
  // Between two things it stands as it is.
  if (Math.min(nose, tail) > STANDS_CLEAR.wire || Math.max(nose, tail) <= STANDS_CLEAR.wire) return a
  const way = nose > tail ? -1 : 1, step = Math.min(STANDS_CLEAR.pace * TICK_SECONDS, Math.max(nose, tail)), { radius, tall } = HEIGHTS.fits[fitOf(a.kind)]
  const moved = moveBody(worldOf(level), a.at, a.feet ?? groundAt(level, a.at), scale(forward(wants), way * step), radius, tall, TICK_SECONDS, true)
  const next = { ...a, at: moved.at, ...(a.feet === undefined ? {} : { feet: moved.feet }) }
  // Not into something with its other end.
  return past(level, jeeps, next, wants, way, edges) <= STANDS_CLEAR.wire && over(next, wants) <= over(a, wants) ? next : a
}

/**
 * R389: the one thing of an area he can do for an animal that nobody asks of him (data/unasked.ts; unaskedAt.ts has its place): the holding of it, and who goes with him afterwards. What it changes is seen and heard
 * (view/unaskedView.ts) and is in the morning after; nothing is counted, and no hunter is held off by it.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { Unasked, UnaskedNight } from '../../contract/journey.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { UNASKED as U } from '../data/unasked.ts'
import { TICK_HZ, TICK_SECONDS } from '../data/scale.ts'
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { metresOf, offLine, pointAlong } from '../journey/roadLine.ts'
import { nothingAfterHim } from './mapNight.ts'
import { hatchOfPen } from './roomPlace.ts'
import { ahead } from './unaskedAt.ts'
import { usableOf } from './usable.ts'

/** An entity's facing that looks along a step. */
const along = (v: Vec2): number => exact.atan2(v.x, v.z)

/** The young runner of the road, out of its crate: on along the road before him, waiting for him at each of its places; then off the road and away. */
function leads(level: BreachLevel, u: Unasked, n: UnaskedNight, b: BreachState, shot: boolean): UnaskedNight {
  const C = U.crate, t = (b.tick - n.done!) / TICK_HZ
  if (n.small?.gone !== undefined || t < C.goes) return n
  const you = b.player.at
  let it = n.small
  if (it === undefined) {
    const line = level.road!.lines[0]!, from = offLine(line, u.at).along, end = level.road!.fork === null ? metresOf(line) - 20 : offLine(line, level.road!.fork).along - 6
    // The way he goes: from the gate he came out of, on.
    const path = Array.from({ length: C.times }, (_, k) => from + C.ahead * (k + 1)).filter((s) => s < end).map((s) => pointAlong(line, s).at)
    it = { at: u.at, facing: u.facing, path, walks: true }
  }
  const flees = shot || b.player.jeep !== undefined || !nothingAfterHim(b)
  if (it.off !== true && (flees || it.path.length === 0)) {
    const line = level.road!.lines[0]!, q = offLine(line, it.at), side = pointAlong(line, q.along).along, away = Math.sign((you.x - it.at.x) * -side.z + (you.z - it.at.z) * side.x) === 1 ? -1 : 1
    it = { ...it, path: [add(it.at, add(scale({ x: -side.z, z: side.x }, C.aside * away), scale(side, 8)))], walks: true, off: true }
  }
  const to = it.path[0]!, left = distance(it.at, to)
  if (left < 0.3) {
    if (it.off === true) return { ...n, small: { ...it, walks: false, gone: b.tick } }
    // Here it waits for him, its head back to him.
    if (distance(it.at, you) < C.waits) return { ...n, small: { ...it, path: it.path.slice(1), walks: true } }
    const facing = along(sub(you, it.at))
    return !it.walks && Math.abs(facing - it.facing) < 0.02 ? (n.small === it ? n : { ...n, small: it }) : { ...n, small: { ...it, walks: false, facing } }
  }
  const way = sub(to, it.at)
  return { ...n, small: { ...it, at: add(it.at, scale(way, Math.min(left, C.pace * TICK_SECONDS) / left)), facing: along(way), walks: true } }
}

/** One tick of it, `use` held or not; and of who goes with him since. */
export function stepUnasked(level: BreachLevel, b: BreachState, use: boolean, shot: boolean, events: GameEvent[]): BreachState {
  const u = level.unasked
  if (u === undefined) return b
  const n: UnaskedNight = b.unasked ?? { share: 0 }
  if (n.done !== undefined) {
    const now = u.what === 'hollow' ? followed(u, n, b) : u.what === 'crate' ? leads(level, u, n, b, shot) : n
    return now === n ? b : { ...b, unasked: now }
  }
  if (!use || usableOf(level, b)?.kind !== 'unasked') return n.share === 0 ? b : { ...b, unasked: { ...n, share: Math.max(0, n.share - (TICK_SECONDS / U.seconds[u.what]) * U.falls) } }
  const share = n.share + TICK_SECONDS / U.seconds[u.what], over = share >= 1 - 1e-6
  events.push({ kind: 'unasked', what: u.what, at: u.at, share: over ? 1 : share })
  return { ...b, unasked: over ? { share: 1, done: b.tick } : { ...n, share } }

  /** The chick of the woods, out of its hollow: down at the foot of the tree, and then after him by the way he went. It climbs no ladder. */
  function followed(at: Unasked, was: UnaskedNight, now: BreachState): UnaskedNight {
    const C = U.chick
    if ((now.tick - was.done!) / TICK_HZ < U.hollow.goes) return was
    const it = was.small ?? { at: add(at.at, scale(ahead(at.facing), U.hollow.foot)), facing: at.facing, path: [], walks: false }
    // Above ground, on a ladder or under another hall there is nobody to go after.
    if (now.player.underground === null || hatchOfPen(level, now.player.underground)?.zone !== at.zone || now.rooms?.move !== undefined) return it.walks || was.small === undefined ? { ...was, small: { ...it, walks: false } } : was
    const you = now.player.at, last = it.path.at(-1) ?? it.at, gap = distance(it.at, you)
    let path = distance(last, you) >= C.every ? [...it.path, you].slice(-C.most) : it.path
    while (path.length > 0 && distance(path[0]!, it.at) < 0.3) path = path.slice(1)
    const to = path[0]
    if (to === undefined || gap <= C.behind) {
      const facing = gap < 1e-3 ? it.facing : along(sub(you, it.at))
      return !it.walks && path === it.path && Math.abs(facing - it.facing) < 0.02 && was.small !== undefined ? was : { ...was, small: { ...it, path, walks: false, facing } }
    }
    const way = sub(to, it.at), left = Math.max(1e-6, distance(to, it.at)), go = Math.min(left, C.pace * TICK_SECONDS * Math.min(1, 0.45 + (gap - C.behind) * 0.4))
    return { ...was, small: { at: add(it.at, scale(way, go / left)), facing: along(way), path, walks: true } }
  }
}

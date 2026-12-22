/**
 * The animals on the land (src/contract/land.ts): where their feet stand (they take a cut's edge in a bound, up or down, and
 * come up on a footbridge after you), and what a hunter's eyes have of you.
 */
import type { Actor, ActorAttention, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { LAND } from '../data/land.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { distance } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { crossingAt, footingAt, groundOf, onCrossing } from './ground.ts'
import { animalSees, feetOf } from './sight.ts'

/** How fast an animal goes up or down an edge, metres a second. */
const BOUND = 9

/** An animal after its step, its feet with it. */
export function footOnLand(level: BreachLevel, a: Actor, player: PlayerState, state: ActorAttention['state']): Actor {
  const g = groundOf(level.land!)
  const was = feetOf(g, a)
  let to = footingAt(g, a.at, was)
  // You on a footbridge, it below and after you: it comes up.
  const on = player.land === undefined || state === 'ignoring' ? null : crossingAt(g, player.at, player.land.y)
  if (on !== null && on.over && onCrossing(on.crossing, a.at.x, a.at.z) !== null) to = on.crossing.upper
  const step = BOUND * TICK_SECONDS
  // A slope is walked; only an edge takes time.
  const foot = Math.abs(to - was) <= 0.6 ? to : was + Math.max(-step, Math.min(step, to - was))
  return foot === a.foot ? a : { ...a, foot }
}

/**
 * Whether a hunter has you in its eyes: within `reach` of it (farther when you stand upright on a crest over it), nothing
 * between, and, while it has not noticed you, ahead of it or so near that it hears you breathe.
 */
export function nightEye(level: BreachLevel, a: Actor, player: PlayerState, reach: number, state: ActorAttention['state']): boolean {
  const gap = distance(a.at, player.at)
  const over = (player.land?.y ?? 0) - feetOf(groundOf(level.land!), a)
  const far = player.stance !== 'crouch' && over >= LAND.skyline.over && reach < HUNTER_SIGHT.litMetres ? reach * LAND.skyline.share : reach
  if (gap > far + 1e-9) return false
  if (state === 'ignoring' && gap > LAND.view.near) {
    const to = exact.atan2(-(player.at.x - a.at.x), -(player.at.z - a.at.z))
    const off = Math.abs(exact.atan2(exact.sin(to - a.facing), exact.cos(to - a.facing)))
    if (off > (LAND.view.half * Math.PI) / 180) return false
  }
  return animalSees(level, a, player)
}

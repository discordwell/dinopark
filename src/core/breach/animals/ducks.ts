/**
 * Unit `breach-animals`. The one of two that does not come first, once something of theirs has fallen to his gun lately (R375; playtest far-6, eight shots and eight dead: "it has become a drill: huh, turn, wait
 * for the second to stop and face me"). It used to go to the edge of his sight and step from side to side there, square to him, until its turn came. Now it goes on, behind the nearest thing that hides
 * it, and comes from there a little later; and the moment he fires at the other it comes in. Pure.
 */
import type { Actor, PlayerState } from '../../../contract/breach.ts'
import type { BreachLevel } from '../../../contract/level.ts'
import { PROWLERS } from '../../data/prowl.ts'
import * as exact from '../../geom/exactMath.ts'
import { distance, type Spot } from '../../geom/vec2.ts'
import { eyeOver, seenShare, yourEye } from '../../ground/sight.ts'
import { HUNTER, netOf, walksStraight } from '../../ground/ways.ts'
import { groundAt, spotOf } from '../../ground/world.ts'

const D = PROWLERS.learns.ducks

/** The nearest place by where it runs where he has nothing of it, no nearer to him and no farther off than `D.off`. Null: there is none. */
export function duckPlace(level: BreachLevel, a: Actor, you: PlayerState): Spot | null {
  const eye = yourEye(level, you), tall = eyeOver(a.kind), here = spotOf(level, a)
  for (const metres of D.metres) for (let k = 0; k < 12; k++) {
    const yaw = ((k + (a.id as number) * 5) * Math.PI) / 6, p = { x: a.at.x + exact.cos(yaw) * metres, z: a.at.z + exact.sin(yaw) * metres }, gap = distance(p, you.at)
    if (gap < D.off[0]! || gap > D.off[1]!) continue
    const at = { ...p, y: groundAt(level, p) }
    if (seenShare(level, eye, { ...p, y: at.y + tall }, 0.3) === 0 && walksStraight(netOf(level), HUNTER(a.kind), here, at)) return at
  }
  return null
}

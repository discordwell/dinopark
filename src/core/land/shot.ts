/** A round over the land (src/contract/land.ts): how far it flies before the ground or what stands stops it, and how much higher or lower than you an animal stands. */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PLAYER } from '../data/breach.ts'
import { collidersIn } from '../geom/colliders.ts'
import { rayHit } from '../geom/shapes.ts'
import { forward } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { levelColliders } from '../../level/geometry.ts'
import { groundOf, surfaceAt } from './ground.ts'
import { eyeOf, feetOf } from './sight.ts'

/** How far an animal's feet stand over the level a flat night would have them at, seen from the player's eye; 0 without the land. */
export function liftOf(level: BreachLevel, player: PlayerState, a: Pick<Actor, 'at' | 'foot'>): number {
  if (level.land === undefined) return 0
  return feetOf(groundOf(level.land), a) - (eyeOf(level, player).y - PLAYER.eyeHeight)
}

/** The metres along the ground the player's round flies before the ground or a standing thing stops it, `range` at most. */
export function flightOnLand(level: BreachLevel, player: PlayerState, range: number): number {
  const g = groundOf(level.land!)
  const eye = eyeOf(level, player)
  const dir = forward(player.yaw)
  const up = exact.tan(player.pitch)
  let most = range
  const [ex, ez] = [eye.x + dir.x * range, eye.z + dir.z * range]
  const area = { min: { x: Math.min(eye.x, ex), z: Math.min(eye.z, ez) }, max: { x: Math.max(eye.x, ex), z: Math.max(eye.z, ez) } }
  for (const c of collidersIn(levelColliders(level), area, (x) => x.blocksSight && x.soft === undefined)) {
    const t = rayHit(c.shape, eye, dir, most)
    if (t !== null && t < most && (c.band === undefined || eye.y + up * t < c.band.to)) most = t
  }
  for (let s = 0.5; s < most; s += 0.4) if (eye.y + up * s < surfaceAt(g, eye.x + dir.x * s, eye.z + dir.z * s)) return s
  return most
}

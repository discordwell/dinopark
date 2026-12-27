/**
 * What holds him at his chest or his knee, told by his hand (555; day-6, 2026-12-27: twelve times a shoulder against a kitchen's hatch, the hall wide open before him and the sill under his look). Pushed
 * against something no taller than his chest, or getting up on it, his free hand comes up on its edge. What he only walks along, or stands by, it lets be. Read by the view (view/ownHands.ts).
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { Vec3 } from '../../contract/view.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { PROWLERS } from '../data/prowl.ts'
import { collidersIn } from '../geom/colliders.ts'
import { rayHit, type Collider } from '../geom/shapes.ts'
import { add, forward, right, scale, type Vec2 } from '../geom/vec2.ts'
import { sillUnder } from '../ground/sills.ts'
import { feetOf, stopsAt, underFoot, worldOf } from '../ground/world.ts'
import { topOf } from './pastThings.ts'

/** So far before his middle what he pushes against lies, metres: aslant at it, farther than straight. */
const BEFORE = 0.75
/** The hand lies so far to his left, and so far in over the edge. */
const HAND = { left: 0.17, over: 0.07 } as const

/** Where on it his hand is, or null: nothing holds him, or what does is a wall. */
export function leansOn(level: BreachLevel, player: PlayerState): Vec3 | null {
  if (level.heights === undefined || player.underground !== null || player.up !== undefined || player.jeep !== undefined) return null
  if ((player.stoppedMetres ?? 0) < HEIGHTS.past.leans && player.leant === undefined) return null
  const w = worldOf(level), feet = feetOf(level, player), ahead = forward(player.yaw), stops = stopsAt(w, player.at, feet, sillUnder(w, player.at, feet, HEIGHTS.you.stand) ?? HEIGHTS.you.stand)
  const first = (from: Vec2): { readonly c: Collider; readonly t: number } | null => {
    const to = add(from, scale(ahead, BEFORE)), box = { min: { x: Math.min(from.x, to.x), z: Math.min(from.z, to.z) }, max: { x: Math.max(from.x, to.x), z: Math.max(from.z, to.z) } }
    // Of two that meet him at one place the taller is what he leans on.
    return collidersIn(w.set, box, stops).flatMap((c) => { const t = rayHit(c.shape, from, ahead, BEFORE); return t === null ? [] : [{ c, t }] }).sort((a, b) => (Math.abs(a.t - b.t) < 0.05 ? topOf(b.c) - topOf(a.c) : a.t - b.t))[0] ?? null
  }
  const hits = [0, PLAYER.radius * 0.8, -PLAYER.radius * 0.8].map((off) => first(add(player.at, scale(right(player.yaw), off))))
  // A jamb or a post at one shoulder is a wall to him, and no edge to lay a hand on; and to one who crouches behind it, what is over his eyes.
  const chest = player.stance === 'crouch' && feet - underFoot(w, player.at, feet) < 0.03 ? PROWLERS.stoop.eyeHeight : HEIGHTS.past.over + 0.15
  if (hits.some((h) => h !== null && topOf(h.c) > feet + chest)) return null
  const on = first(add(player.at, scale(right(player.yaw), -HAND.left))) ?? hits[0] ?? null
  if (on === null || topOf(on.c) > feet + chest) return null
  const at = add(player.at, add(scale(right(player.yaw), -HAND.left), scale(ahead, on.t + HAND.over)))
  return { x: at.x, y: topOf(on.c), z: at.z }
}

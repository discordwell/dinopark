/** Unit `breach-core`. R57, R59: where the park is lit at night, and how far a hunter sees you. */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import { collidersIn } from '../geom/colliders.ts'
import { lineOfSight } from '../geom/ray.ts'
import { distance, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import { rayHit, raySpan } from '../geom/shapes.ts'
import { cellOfWorld } from '../ids.ts'
import { levelColliders } from '../../level/geometry.ts'
import { WORLD_SIGHT } from '../data/enclosure.ts'

/** R57, R59, 05 section 5: whether `at` stands in a lamp's light: a walk or road cell with lamps, lit all night (a job lights nothing). */
export function litAt(level: BreachLevel, at: Vec2): boolean {
  // home/world-enclosure: inside its region, the light you see is the light you stand in: a burning lamp's own pool, nothing between.
  if (level.world !== undefined) return level.world.lamps.some((l) => distance(l.at, at) <= l.radius && lineOfSight(levelColliders(level), l.at, at))
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell !== null && level.relays.some((r) => r.lamps.includes(cell))
}

/** R59: whether this kind hunts by sight. */
export const huntsBySight = (kind: Actor['kind']): boolean => (HUNTER_SIGHT.hunters as readonly string[]).includes(kind)

/** R59: how far a hunter sees you, world metres: far in a lamp's light or at a sprint, half as far crouched in the dark. */
export function sightMetres(player: PlayerState, lit: boolean): number {
  if (lit || player.stance === 'sprint') return HUNTER_SIGHT.litMetres
  return player.stance === 'crouch' ? HUNTER_SIGHT.darkMetres * HUNTER_SIGHT.crouchShare : HUNTER_SIGHT.darkMetres
}

/** Whether this actor is a held exhibit, which stays in its pen. */
export function heldAt(level: BreachLevel, a: Actor): boolean {
  return level.animals.some((x) => x.pen === a.pen && x.state === 'held')
}

/**
 * home/world-enclosure, 2026-12-22 (10 section 3; the brief: "A crouching player behind something is not seen; one in the
 * open is, from farther when upright"): whether an animal's eye at `from` has you in it, whatever the distance. What blocks
 * sight blocks it; under a world a thing an eye goes over (Collider.height) hides you where it stands taller than the line
 * from the animal's eye to the top of you, so a parapet hides you crouched behind it, not standing, nor crouched in the open
 * far behind it. Leaves hide once the line runs WORLD_SIGHT.leavesMetres through them, from anything not at your elbow.
 */
export function hunterSees(level: BreachLevel, from: Vec2, player: Pick<PlayerState, 'at' | 'stance'>, kind?: Actor['kind']): boolean {
  const set = levelColliders(level)
  if (!lineOfSight(set, from, player.at)) return false
  if (level.world === undefined) return true
  const top = player.stance === 'crouch' ? WORLD_SIGHT.crouchedTop : WORLD_SIGHT.uprightTop
  const d = sub(from, player.at)
  const gap = distance(from, player.at)
  // The line runs from you (0) to its eye (1); its height there.
  const eye = (WORLD_SIGHT.eyes as Readonly<Partial<Record<string, number>>>)[kind ?? ''] ?? WORLD_SIGHT.animalEye
  const lineAt = (t: number): number => top + (eye - top) * t
  let leaves = 0
  for (const c of collidersIn(set, spanOf(from, player.at), (x) => x.height !== undefined && !x.blocksSight)) {
    if (c.soft === true) {
      const span = raySpan(c.shape, player.at, d)
      if (span !== null && lineAt(span[0]) <= c.height!) leaves += (span[1] - span[0]) * gap
    } else {
      const t = rayHit(c.shape, player.at, d, 1)
      if (t !== null && lineAt(t) <= c.height!) return false
    }
  }
  return leaves < WORLD_SIGHT.leavesMetres || gap <= WORLD_SIGHT.elbowMetres
}

const spanOf = (a: Vec2, b: Vec2): Bounds => ({ min: { x: Math.min(a.x, b.x), z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), z: Math.max(a.z, b.z) } })

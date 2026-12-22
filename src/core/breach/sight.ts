/** Unit `breach-core`. R57, R59: where the park is lit at night, and how far a hunter sees you. */
import type { Actor, PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { HUNTER_SIGHT } from '../data/animals.ts'
import type { Vec2 } from '../geom/vec2.ts'
import { cellOfWorld } from '../ids.ts'
import { LEVELS } from '../data/levels/tuning.ts'
import { inArea } from '../../level/built.ts'
import { builtLit } from './builtLamps.ts'

/** R57, R59, 05 section 5: whether `at` stands in a lamp's light: a walk or road cell with lamps, lit all night (a job lights nothing). */
export function litAt(level: BreachLevel, at: Vec2, feet = 0): boolean {
  // Round eleven: in the built world, in the light of a lamp that burns there, with nothing between.
  if (inArea(level, at)) return builtLit(level, at, feet)
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell !== null && level.relays.some((r) => r.lamps.includes(cell))
}

/** R59: whether this kind hunts by sight. */
export const huntsBySight = (kind: Actor['kind']): boolean => (HUNTER_SIGHT.hunters as readonly string[]).includes(kind)

/** R59: how far a hunter sees you, world metres: far in a lamp's light or at a sprint, half as far crouched in the dark. */
export function sightMetres(player: PlayerState, lit: boolean, built = false): number {
  // Round eleven: in the built world a crouching person is seen less far in the light too.
  if (built && lit && player.stance === 'crouch') return HUNTER_SIGHT.litMetres * LEVELS.crouchLitShare
  if (lit || player.stance === 'sprint') return HUNTER_SIGHT.litMetres
  return player.stance === 'crouch' ? HUNTER_SIGHT.darkMetres * HUNTER_SIGHT.crouchShare : HUNTER_SIGHT.darkMetres
}

/** Whether this actor is a held exhibit, which stays in its pen. */
export function heldAt(level: BreachLevel, a: Actor): boolean {
  return level.animals.some((x) => x.pen === a.pen && x.state === 'held')
}

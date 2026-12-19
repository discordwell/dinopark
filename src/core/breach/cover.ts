/**
 * Round twenty (look's 14:57Z, R139 as the owner's: "The problem with smart enemies is that if the player doesn't see it it
 * doesn't matter."): what covers an animal from your eye on the night's ground besides the level's colliders, as the view
 * draws it: the posts. A walk lamp's, a station lamp's and a battery banner's post (all `prop.lamp`) stand where the
 * view's own scenery and frame put them, read from those once a level (they do not move); the lit way's extra lamps are
 * the lead's and move with it, so they are not counted. The posts are no collider (the walk passes them, as the animals'
 * ways always have): they only hide.
 */
import { COVER } from '../data/animals.ts'
import type { Vec2 } from '../geom/vec2.ts'

/** A post stands across the line from `eye` to `at`, within COVER.postMetres of it and between them. */
export function covered(eye: Vec2, at: Vec2, posts: readonly Vec2[]): boolean {
  const dx = at.x - eye.x
  const dz = at.z - eye.z
  const len2 = dx * dx + dz * dz
  if (len2 === 0) return false
  for (const p of posts) {
    const along = ((p.x - eye.x) * dx + (p.z - eye.z) * dz) / len2
    if (along <= 0 || along >= 1) continue
    const ox = eye.x + dx * along - p.x
    const oz = eye.z + dz * along - p.z
    if (ox * ox + oz * oz <= COVER.postMetres * COVER.postMetres) return true
  }
  return false
}

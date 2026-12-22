/**
 * Unit `breach-core`. The one night (`&way=map&night=one`; R260 to R262; docs/design/round-13/night-rules.md): what the night a
 * player sneaks through is, laid at once at its cut or at the door. In this order, each reading what stands before it:
 *
 * 1. the map's night (mapNight.ts) with a keeper room under every zone in place of its sensors (zones.ts);
 * 2. an area's ready-built heart where the park has one (houses.ts), and the land over the rest of it (src/core/land);
 * 3. how high everything stands (heights.ts), after which sight, light, shots and walks go by heights (src/core/ground);
 * 4. the hunters' rounds over all of it (animals/prowlRounds.ts), and every animal where its night begins.
 *
 * Undo: not called; nothing else sets `BreachLevel.heights`, and every rule that reads it is as it was without.
 */
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { flatKept, landColliders, landOf } from '../land/lay.ts'
import { IGNORING } from './animals/step.ts'
import { startMinds } from './animals/prowl.ts'
import { prowlLevelOf } from './animals/prowlRounds.ts'
import { spawnActors, startHeadline } from './animals/spawn.ts'
import { withBodies } from './bodies.ts'
import { withHeights } from './heights.ts'
import { heartOf, housesOf, layHouses } from './houses.ts'
import { withWay } from './mapNight.ts'

/** `heart`: what of a ready-built heart stands (the tools and tests lay a night without). */
export function withOneNight(act: BreachAct, heart = heartOf(act.level, act.park)): BreachAct {
  const begun: BreachAct = { ...act, level: { ...act.level, heights: true, ...(heart === null ? {} : { houses: housesOf(heart) }) } }
  const roomed = withWay(begun, 'map', { rooms: true })
  // The heart's houses, and the walk's bodies laid again round them.
  const housed = heart === null ? roomed.level : withBodies(layHouses(roomed.level, heart), act.park, act.risk)
  const land = landOf(housed, act.park)
  const grounded: BreachLevel = land === null ? housed : { ...housed, land, geometry: { ...housed.geometry, colliders: [...housed.geometry.colliders.filter((c) => flatKept(housed, land, c)), ...landColliders(housed, land)] } }
  const tall = withHeights(grounded, act.park, act.risk)
  const level: BreachLevel = { ...tall, ...prowlLevelOf(tall, act.park) }
  const actors = spawnActors(level)
  const fresh = { actors, attention: actors.map(() => IGNORING), headline: startHeadline(level) }
  const { breach: b } = roomed
  const breach: BreachState = { ...b, ...fresh, prowl: startMinds(level, b.tick)!, save: { ...b.save, snapshot: { ...b.save.snapshot, ...fresh } } }
  return { ...roomed, level, breach }
}

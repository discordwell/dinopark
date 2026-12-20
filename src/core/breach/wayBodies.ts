/**
 * The coordinating session's ruling F (2026-12-20, R199): the map's night's own things stop a walk. Before it you walked
 * through the checkpoint's booth, the wrecked helicopters and the town's gate. Their colliders, laid by `withWay` with
 * the rest of the night's things, from WAY_BODIES (the accepted art's footprints).
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel } from '../../contract/way.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { MAP_LIE, PLACE_SIGNS, WAY_BODIES, type BodyWall } from '../data/mapNight.ts'
import { NIGHT_PRINT } from '../data/look.ts'
import { PLAYER } from '../data/breach.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { raycast } from '../geom/ray.ts'
import * as exact from '../geom/exactMath.ts'
import { levelColliders } from '../../level/geometry.ts'
import { wrapAngle } from './player.ts'

/** A point of a thing standing at `at` with its +Z facing `yaw` (as PlayerState.yaw), from its own `[x, z]`: +X is its left as it faces you (the art's frame). */
export const onThing = (at: Vec2, yaw: number, [x, z]: readonly [number, number]): Vec2 => sub(add(at, scale(forward(yaw), z)), scale(right(yaw), x))

const walls = (id: string, at: Vec2, yaw: number, body: readonly BodyWall[], blocksSight: boolean): Collider[] =>
  body.map((w, i) => ({ id: `${id}:${i}`, shape: { kind: 'wall', a: onThing(at, yaw, w.a), b: onThing(at, yaw, w.b), thickness: w.thickness }, blocksMove: true, blocksSight }))

/**
 * The colliders of the booth, each wreck (by its variant, as the frame draws it: `i % 2`) and the town's gate. Their ids
 * start `way:` (geometry.ts BLOCKERS). A wall that would stand on a place you must reach (`reach`: a job's lever, a rack,
 * the radio) is left out: on one built park in 63 (careful 46) a station stands in the gate's own cell, and its rack is
 * reached through where the leaves would be.
 */
export function wayColliders(way: Pick<WayLevel, 'checkpoint' | 'airfield' | 'town' | 'signs'>, reach: readonly Vec2[] = []): Collider[] {
  const clear = (c: Collider): boolean => reach.every((p) => signedDistance(c.shape, p).distance > PLAYER.radius)
  // R194 (A): the airfield's sign stands on two posts (the town's name is on its gate).
  const posts = (way.signs ?? []).filter((s) => s.place === 'airfield').flatMap((s): Collider[] => [-1, 1].map((side) => ({
    id: `way:sign:${s.place}:${side < 0 ? 'a' : 'b'}`,
    shape: { kind: 'circle', center: onThing(s.at, s.yaw, [(side * PLACE_SIGNS.postsApart) / 2, 0]), radius: PLACE_SIGNS.postRadius },
    blocksMove: true,
    blocksSight: false,
  })))
  return [
    ...posts,
    ...walls('way:booth', way.checkpoint.desk, way.checkpoint.facing, WAY_BODIES.booth, true),
    ...way.airfield.wrecks.flatMap((w, i) => walls(`way:wreck:${i}`, w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? [], true)),
    ...walls('way:gate', way.town.gate.at, way.town.gate.yaw, WAY_BODIES.gate, true),
  ].filter(clear)
}

/** Each thing a person sees by its points: every wall end of its body and its middle, with the start of its own colliders' ids. */
function sightsOf(way: WayLevel, what: 'wreck' | 'gate'): readonly { readonly prefix: string; readonly points: readonly Vec2[] }[] {
  const ends = (at: Vec2, yaw: number, body: readonly BodyWall[]): Vec2[] => [at, ...body.flatMap((w) => [onThing(at, yaw, w.a), onThing(at, yaw, w.b)])]
  if (what === 'gate') return [{ prefix: 'way:gate:', points: ends(way.town.gate.at, way.town.gate.yaw, WAY_BODIES.gate) }]
  return way.airfield.wrecks.map((w, i) => ({ prefix: `way:wreck:${i}:`, points: ends(w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? []) }))
}

/**
 * R195 (ruling B): whether a wreck (or the town's gate) stands in your view this tick: some point of it inside half
 * NIGHT_PRINT.fovDegrees of your look, within MAP_LIE.seen's metres, and nothing that stops sight between but itself.
 * Never from a refuge or underground.
 */
export function inView(level: BreachLevel, way: WayLevel, player: Pick<PlayerState, 'at' | 'yaw' | 'inside' | 'underground'>, what: 'wreck' | 'gate'): boolean {
  const seen = MAP_LIE.seen
  if (seen === null || player.underground !== null || player.inside !== null) return false
  const half = (NIGHT_PRINT.fovDegrees * Math.PI) / 360
  const set = levelColliders(level)
  return sightsOf(way, what).some((t) => t.points.some((p) => {
    const d = distance(player.at, p)
    if (d < 1e-6) return true
    if (d > seen.metres) return false
    if (Math.abs(wrapAngle(exact.atan2(-(p.x - player.at.x), -(p.z - player.at.z)) - player.yaw)) > half) return false
    return raycast(set, player.at, sub(p, player.at), d, (c) => c.blocksSight && !c.id.startsWith(t.prefix)) === null
  }))
}

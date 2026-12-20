/**
 * The coordinating session's ruling F (2026-12-20, R199): the map's night's own things stop a walk. Before it you walked
 * through the checkpoint's booth, the wrecked helicopters and the town's gate. Their colliders, laid by `withWay` with
 * the rest of the night's things, from WAY_BODIES (the accepted art's footprints).
 */
import { signedDistance, type Collider } from '../geom/shapes.ts'
import type { WayLevel } from '../../contract/way.ts'
import { WAY_BODIES, type BodyWall } from '../data/mapNight.ts'
import { PLAYER } from '../data/breach.ts'
import { add, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'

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
export function wayColliders(way: Pick<WayLevel, 'checkpoint' | 'airfield' | 'town'>, reach: readonly Vec2[] = []): Collider[] {
  const clear = (c: Collider): boolean => reach.every((p) => signedDistance(c.shape, p).distance > PLAYER.radius)
  return [
    ...walls('way:booth', way.checkpoint.desk, way.checkpoint.facing, WAY_BODIES.booth, true),
    ...way.airfield.wrecks.flatMap((w, i) => walls(`way:wreck:${i}`, w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? [], true)),
    ...walls('way:gate', way.town.gate.at, way.town.gate.yaw, WAY_BODIES.gate, true),
  ].filter(clear)
}

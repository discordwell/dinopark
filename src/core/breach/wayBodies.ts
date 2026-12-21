/**
 * The coordinating session's ruling F (2026-12-20, R199): the map's night's own things stop a walk. Before it you walked
 * through the checkpoint's booth, the wrecked helicopters and the town's gate. Their colliders, laid by `withWay` with
 * the rest of the night's things, from WAY_BODIES (the accepted art's footprints).
 */
import type { PlayerState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { WayLevel, WaySign } from '../../contract/way.ts'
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
  return [
    ...signPosts(way.signs ?? []),
    ...walls('way:booth', way.checkpoint.desk, way.checkpoint.facing, WAY_BODIES.booth, true),
    ...way.airfield.wrecks.flatMap((w, i) => walls(`way:wreck:${i}`, w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? [], true)),
    ...walls('way:gate', way.town.gate.at, way.town.gate.yaw, WAY_BODIES.gate, true),
  ].filter(clear)
}

/**
 * R194 (A), R202 (I): the two posts of each sign that stands on a board (the airfield's, each sensor's; the town's name is
 * on its gate), PLACE_SIGNS.postsApart apart across its face. Ids `way:sign:airfield:a|b`, `way:sign:sensor:<job>:a|b`.
 */
export function signPosts(signs: readonly WaySign[]): Collider[] {
  return signs.filter((s) => s.place !== 'town').flatMap((s): Collider[] => [-1, 1].map((side) => ({
    id: `way:sign:${s.place}${s.job === undefined ? '' : `:${s.job}`}:${side < 0 ? 'a' : 'b'}`,
    shape: { kind: 'circle', center: onThing(s.at, s.yaw, [(side * PLACE_SIGNS.postsApart) / 2, 0]), radius: PLACE_SIGNS.postRadius },
    blocksMove: true,
    blocksSight: false,
  })))
}

/** Each wreck a person sees by its points: every wall end of its body and its middle, with the start of its own colliders' ids. */
function wreckSights(way: WayLevel): readonly { readonly prefix: string; readonly points: readonly Vec2[] }[] {
  const ends = (at: Vec2, yaw: number, body: readonly BodyWall[]): Vec2[] => [at, ...body.flatMap((w) => [onThing(at, yaw, w.a), onThing(at, yaw, w.b)])]
  return way.airfield.wrecks.map((w, i) => ({ prefix: `way:wreck:${i}:`, points: ends(w.at, w.yaw, WAY_BODIES.wrecks[i % 2] ?? []) }))
}

/** Half the frame's width either side of the look (half NIGHT_PRINT.fovDegrees, the narrowest frame a window shows). */
const HALF_FRAME = (NIGHT_PRINT.fovDegrees * Math.PI) / 360

/** Whether `p` stands inside the frame of a player at `from` looking along `yaw`. */
const inFrame = (from: Vec2, yaw: number, p: Vec2): boolean => Math.abs(wrapAngle(exact.atan2(-(p.x - from.x), -(p.z - from.z)) - yaw)) <= HALF_FRAME

/**
 * R195 (ruling B): whether a wreck stands in your view this tick: some point of it inside the frame, within MAP_LIE.seen's
 * metres, and nothing that stops sight between but itself. Never from a refuge or underground.
 */
export function inView(level: BreachLevel, way: WayLevel, player: Pick<PlayerState, 'at' | 'yaw' | 'inside' | 'underground'>): boolean {
  const seen = MAP_LIE.seen
  if (seen === null || player.underground !== null || player.inside !== null) return false
  const set = levelColliders(level)
  return wreckSights(way).some((t) => t.points.some((p) => {
    const d = distance(player.at, p)
    if (d < 1e-6) return true
    if (d > seen.metres || !inFrame(player.at, player.yaw, p)) return false
    return raycast(set, player.at, sub(p, player.at), d, (c) => c.blocksSight && !c.id.startsWith(t.prefix)) === null
  }))
}

/**
 * The coordinating session's ruling G (2026-12-20, R200): whether the town's gate stands in your view this tick, which is
 * only from its front, where its name reads (PLACE_SIGNS.gateName): you on the side the name faces, no more than
 * `offSquareDegrees` off square-on and within PLACE_SIGNS.readMetres of its middle; both ends of the name inside the
 * frame; nothing that stops sight between you and either end but the gate itself. A view of its side or back never
 * finds it. Never from a refuge or underground.
 */
export function gateNameInView(level: BreachLevel, way: WayLevel, player: Pick<PlayerState, 'at' | 'yaw' | 'inside' | 'underground'>): boolean {
  if (player.underground !== null || player.inside !== null) return false
  const { at, yaw } = way.town.gate
  const name = PLACE_SIGNS.gateName
  const middle = onThing(at, yaw, [0, name.out])
  const d = distance(player.at, middle)
  const out = forward(yaw)
  const square = d < 1e-6 ? 0 : ((player.at.x - middle.x) * out.x + (player.at.z - middle.z) * out.z) / d
  if (d > PLACE_SIGNS.readMetres || square < exact.cos((name.offSquareDegrees * Math.PI) / 180)) return false
  const set = levelColliders(level)
  return [-1, 1].every((side) => {
    const end = onThing(at, yaw, [side * name.halfWide, name.out])
    return inFrame(player.at, player.yaw, end) &&
      raycast(set, player.at, sub(end, player.at), distance(player.at, end), (c) => c.blocksSight && !c.id.startsWith('way:gate:')) === null
  })
}

/** R200 (ruling G): whether you stand at the town's gate: within MAP_LIE.gateReachMetres of where you stand at it, on its park side. */
export function atTheGate(way: WayLevel, p: Vec2): boolean {
  const { at, yaw } = way.town.gate
  const out = forward(yaw)
  return (p.x - at.x) * out.x + (p.z - at.z) * out.z > 0 && distance(p, way.town.at) <= MAP_LIE.gateReachMetres
}

/** Unit `breach-core`. Walking (r74, r80): stances, sprint time, forest, collisions, tunnels, stations. */
import type { Actor, BlockerKind, FirstPersonInput, PlayerState, Stance } from '../../contract/breach.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { blockerKindOf, levelColliders, walkerColliders } from '../../level/geometry.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { BODY } from '../data/animals.ts'
import { BITE } from '../data/opening.ts'
import { SPECIES } from '../data/species.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { moveCircle } from '../geom/move.ts'
import { walkBelow } from './roomPlace.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance, type Collider } from '../geom/shapes.ts'
import { WORLD_WALK } from '../data/enclosure.ts'
import { add, distance, dot, forward, length, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'

/** One tick of movement with `moveCircle` against `levelColliders(level)`. Returns the new player and the cells walked. */
export function movePlayer(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } {
  // r74, R21: at night the ground under you sets your pace; a keeper tunnel's floor is firm.
  const ground = player.underground === null ? groundSpeedAt(level, player.at) : GROUND.firm
  // home/world-enclosure: in a feed chute there is no standing up.
  if (!input.crouch && player.underground === null && inChute(level, player.at)) input = { ...input, crouch: true }
  const { yaw, pitch, dir, stance, sprintLeft, metres: flat } = stride(player, input, dt)
  const metres = flat * ground

  // lane/room (src/contract/room.ts): under the room, below ground is the room and its tunnels; you leave it by a hatch (room.ts).
  const moved = player.underground === null
    ? walkAboveGround(level, player.at, scale(dir, metres), input.use, stance === 'crouch')
    : level.room !== undefined
      ? { at: walkBelow(level.room, player.at, scale(dir, metres)), underground: player.underground }
      : walkTunnel(level, player.underground, player.at, scale(dir, metres))

  const inside = moved.underground === null ? insideOf(level, moved.at) : null
  const step = distance(player.at, moved.at)
  const next: PlayerState = {
    ...player,
    at: moved.at,
    yaw,
    pitch,
    stance,
    sprintLeft,
    underground: moved.underground,
    inside,
    walkedMetres: player.walkedMetres + step,
  }
  // r89: only walking above ground outside stations counts toward the headline's next strike.
  const counts = moved.underground === null && inside === null && player.underground === null
  return { player: next, walkedCells: counts ? step / level.cellWorldMetres : 0 }
}

/**
 * One tick of looking and stepping on firm ground (r80): the new yaw and pitch, the unit direction of
 * the step, the stance, the sprint time left and the metres walked. Sprint spends sprint time, which
 * comes back only while you are not trying to sprint.
 */
export function stride(player: PlayerState, input: FirstPersonInput, dt: number): { readonly yaw: number; readonly pitch: number; readonly dir: Vec2; readonly stance: Stance; readonly sprintLeft: number; readonly metres: number } {
  const yaw = wrapAngle(player.yaw + input.yawDelta)
  const pitch = Math.max(-PLAYER.pitchLimit, Math.min(PLAYER.pitchLimit, player.pitch + input.pitchDelta))
  const wish = add(scale(right(yaw), input.moveX), scale(forward(yaw), input.moveZ))
  const push = Math.min(1, length(wish))
  const dir = push === 0 ? wish : scale(wish, push / length(wish))
  const wantsSprint = input.sprint && !input.crouch && push > 0
  const sprintTime = wantsSprint ? Math.min(dt, player.sprintLeft) : 0
  const sprintLeft = wantsSprint
    ? player.sprintLeft - sprintTime
    : Math.min(PLAYER.sprintSeconds, player.sprintLeft + PLAYER.sprintRecoverPerSecond * dt)
  const stance: Stance = input.crouch ? 'crouch' : sprintTime > 0 ? 'sprint' : 'walk'
  const pace = input.crouch ? PLAYER.crouch : PLAYER.walk
  return { yaw, pitch, dir, stance, sprintLeft, metres: PLAYER.sprint * sprintTime + pace * (dt - sprintTime) }
}

/** The station or strongpoint the point is in, by the cell the rules name it by. */
export function insideOf(level: BreachLevel, at: Vec2): SiteCell | null {
  for (const zone of level.geometry.safeZones) {
    if (zone.kind === 'underground') continue
    const { min, max } = zone.bounds
    if (at.x >= min.x && at.x <= max.x && at.z >= min.z && at.z <= max.z) return zone.kind === 'strongpoint' ? level.strongpoint : zone.cell
  }
  const cell = cellOfWorld(at, level.cellWorldMetres)
  if (cell === null) return null
  const kind = level.grid[cell]
  // The strongpoint is inside its drawn walls, its safe zone; a station is its whole cell.
  if (kind === 'station') return cell
  return null
}

function walkAboveGround(level: BreachLevel, from: Vec2, delta: Vec2, use: boolean, crouched: boolean): { at: Vec2; underground: PenId | null } {
  // r73: holding use at an open tunnel's hatch or lab door takes you underground.
  if (use) {
    const cell = cellOfWorld(from, level.cellWorldMetres)
    const tunnel = level.tunnels.find((t) => t.open && (t.hatch === cell || t.labDoor === cell))
    if (tunnel) return { at: from, underground: tunnel.pen }
  }
  const set = walkerColliders(level, crouched)
  const step = roundPosts(set, from, delta)
  const { position } = moveCircle(set, from, step, PLAYER.radius)
  // The feel lane, round two (step 4): stopped near a wall's end, the step turns along the wall toward it.
  const turned = roundCorner(set, from, step, position) ?? slideAlong(set, from, step, position)
  const round = turned === null ? position : moveCircle(set, from, turned, PLAYER.radius).position
  return { at: clampToBounds(level, distance(from, round) > distance(from, position) ? round : position), underground: null }
}

/**
 * The feel lane, round two (step 4; round one left "a runner pushed past a post can still stop dead against the corner
 * of a box made of walls (a relay case)"): a step stopped short (it made less than half its length) by a wall or a box
 * whose end, along its face the way the step leans (the nearer end for a step straight at it), is within
 * PLAYER.cornerMetres, and past which the wall's line is free (a corner, not the joint with a fence's next span), is
 * turned along that face toward the end at its full length, so a runner held into an outside corner slides round it
 * as round a post. At an inside corner the turned step meets the other wall and stops there:
 * the caller keeps whichever step went farther.
 */
function roundCorner(set: ReturnType<typeof levelColliders>, from: Vec2, step: Vec2, reached: Vec2): Vec2 | null {
  const metres = length(step)
  if (metres === 0 || dot(sub(reached, from), step) / metres >= metres / 2) return null
  const best = faceHit(set, reached, step)
  if (best === null) return null
  const axis = sub(best.b, best.a)
  const span = length(axis)
  if (span === 0) return null
  const u = scale(axis, 1 / span)
  const t = dot(sub(reached, best.a), u)
  const lean = dot(step, u)
  const toB = Math.abs(lean) > 0.1 * metres ? lean > 0 : span - t < t
  const left = Math.max(0, toB ? span - t : t)
  if (left > PLAYER.cornerMetres) return null
  // An end is a corner only where the wall's line goes on free past it: not a joint with the next span of a fence.
  const end = toB ? best.b : best.a
  const r = PLAYER.radius
  const past = add(end, scale(u, (toB ? 1 : -1) * (r + best.half + 0.05)))
  const there = collidersIn(set, { min: { x: past.x - r, z: past.z - r }, max: { x: past.x + r, z: past.z + r } }, (c) => c.blocksMove)
  if (there.some((c) => signedDistance(c.shape, past).distance < r)) return null
  return scale(u, toB ? metres : -metres)
}

/**
 * Round sixteen, Addendum 21 (f) (night-local-6: "I ran into a picnic table, a wall, a building front and a fence, and
 * stopped dead each time"): a step held short by a wall's or a box's face that leans along it by more than
 * PLAYER.slideLeanDegrees from straight at it is turned along that face at its full length, so you slide along what
 * you hit at the pace you ran; only a step nearly straight at a face stops there.
 */
function slideAlong(set: ReturnType<typeof levelColliders>, from: Vec2, step: Vec2, reached: Vec2): Vec2 | null {
  const metres = length(step)
  if (metres === 0 || dot(sub(reached, from), step) / metres >= metres * 0.99) return null
  const best = faceHit(set, reached, step)
  if (best === null) return null
  const axis = sub(best.b, best.a)
  const span = length(axis)
  if (span === 0) return null
  const u = scale(axis, 1 / span)
  const lean = dot(step, u)
  if (Math.abs(lean) < exact.sin((PLAYER.slideLeanDegrees * Math.PI) / 180) * metres) return null
  return scale(u, lean > 0 ? metres : -metres)
}

/** The wall's or box's face the circle stopped at `reached` is pressed against, a step on along `step`. */
function faceHit(set: ReturnType<typeof levelColliders>, reached: Vec2, step: Vec2): { a: Vec2; b: Vec2; half: number } | null {
  const metres = length(step)
  const ahead = add(reached, scale(step, 0.05 / metres))
  const r = PLAYER.radius
  const near = collidersIn(set, { min: { x: ahead.x - r, z: ahead.z - r }, max: { x: ahead.x + r, z: ahead.z + r } }, (c) => c.blocksMove && c.shape.kind !== 'circle')
  let best: { a: Vec2; b: Vec2; half: number; gap: number } | null = null
  for (const { shape } of near) {
    const faces: [Vec2, Vec2, number][] =
      shape.kind === 'wall'
        ? [[shape.a, shape.b, shape.thickness / 2]]
        : shape.kind === 'box'
          ? [
              [shape.min, { x: shape.max.x, z: shape.min.z }, 0],
              [{ x: shape.max.x, z: shape.min.z }, shape.max, 0],
              [shape.max, { x: shape.min.x, z: shape.max.z }, 0],
              [{ x: shape.min.x, z: shape.max.z }, shape.min, 0],
            ]
          : []
    for (const [a, b, half] of faces) {
      const gap = distance(ahead, closestOn(a, b, ahead)) - half
      if (gap < r && (best === null || gap < best.gap)) best = { a, b, half, gap }
    }
  }
  return best
}

/** The point of segment a-b nearest `p`. */
function closestOn(a: Vec2, b: Vec2, p: Vec2): Vec2 {
  const ab = sub(b, a)
  const l2 = dot(ab, ab)
  if (l2 === 0) return a
  return add(a, scale(ab, Math.max(0, Math.min(1, dot(sub(p, a), ab) / l2))))
}

/**
 * The feel lane, round one (PLAYER.postMetres): a step that would take you into a post is turned along the post's
 * edge, keeping its length, so a runner slides round a post as fast as he ran at it; only a step straight at its
 * middle stops there. Walls and boxes slide as moveCircle slides.
 */
function roundPosts(set: ReturnType<typeof levelColliders>, from: Vec2, delta: Vec2): Vec2 {
  const metres = length(delta)
  if (metres === 0) return delta
  const reach = metres + PLAYER.postMetres + PLAYER.radius
  const posts = collidersIn(set, { min: { x: from.x - reach, z: from.z - reach }, max: { x: from.x + reach, z: from.z + reach } }, (c) => c.blocksMove && c.shape.kind === 'circle' && c.shape.radius <= PLAYER.postMetres)
  let step = delta
  for (const { shape } of posts) {
    if (shape.kind !== 'circle' || distance(add(from, step), shape.center) >= shape.radius + PLAYER.radius) continue
    const out = sub(from, shape.center)
    const gap = length(out)
    if (gap === 0) continue
    const normal = scale(out, 1 / gap)
    const along = sub(step, scale(normal, dot(step, normal)))
    const side = length(along)
    if (side > 1e-9) step = scale(along, metres / side)
  }
  return step
}

/**
 * Underground you walk the tunnel from its lab door to its hatch, `lengthCells` long whatever the
 * straight line between them; walking on past either end brings you up there.
 */
function walkTunnel(level: BreachLevel, pen: PenId, from: Vec2, delta: Vec2): { at: Vec2; underground: PenId | null } {
  const tunnel = level.tunnels.find((t) => t.pen === pen)
  if (!tunnel) return { at: from, underground: null }
  const a = cellCentreWorld(tunnel.labDoor, level.cellWorldMetres)
  const b = cellCentreWorld(tunnel.hatch, level.cellWorldMetres)
  const axis = sub(b, a)
  const span = length(axis)
  if (span === 0) return { at: a, underground: null }
  const along = scale(axis, 1 / span)
  const t0 = Math.max(0, Math.min(1, dot(sub(from, a), along) / span))
  const t = t0 + dot(delta, along) / (tunnel.lengthCells * level.cellWorldMetres)
  if (t > 1) return { at: b, underground: null }
  if (t < 0) return { at: a, underground: null }
  return { at: lerp(a, b, t), underground: pen }
}

function clampToBounds(level: BreachLevel, p: Vec2): Vec2 {
  const { min, max } = level.geometry.bounds
  const r = PLAYER.radius
  return { x: Math.max(min.x + r, Math.min(max.x - r, p.x)), z: Math.max(min.z + r, Math.min(max.z - r, p.z)) }
}

/** The share of walking speed on the ground at `at` (r74, R21); firm off the site. */
export function groundSpeedAt(level: BreachLevel, at: Vec2): number {
  const cell = cellOfWorld(at, level.cellWorldMetres)
  const ground = cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
  // home/world-enclosure: a bed's leaves and a bamboo stand hold you back.
  return inLeaves(level, at) ? ground * WORLD_WALK.leaves : ground
}

/** home/world-enclosure: whether `at` lies in a planting bed or a bamboo stand. */
export const inLeaves = (level: BreachLevel, at: Vec2): boolean => level.world !== undefined && standsIn(level, at, (c) => c.soft === true)

/** Whether a body of the world's that `which` names stands over `at`. */
const standsIn = (level: BreachLevel, at: Vec2, which: (c: Collider) => boolean): boolean =>
  collidersIn(levelColliders(level), { min: at, max: at }, which).some((c) => signedDistance(c.shape, at).distance <= 0)

/** home/world-enclosure: whether you are in a feed chute, which only who is crouched gets through (Collider.stops). */
export const inChute = (level: BreachLevel, at: Vec2): boolean =>
  level.world !== undefined && collidersIn(levelColliders(level), { min: { x: at.x - PLAYER.radius, z: at.z - PLAYER.radius }, max: { x: at.x + PLAYER.radius, z: at.z + PLAYER.radius } }, (c) => c.stops === 'upright').some((c) => signedDistance(c.shape, at).distance < PLAYER.radius)

export function wrapAngle(a: number): number {
  const turn = 2 * Math.PI
  const w = ((a % turn) + turn) % turn
  return w > Math.PI ? w - turn : w
}

/** Round eleven (BODY): how far from a living animal's middle its body stops you; 0 for one that does not. */
export function bodyMetres(kind: Actor['kind']): number {
  if (kind === 'velociraptor' || kind === 'dilophosaurus') return BODY[kind]
  return kind !== 'compy' && SPECIES[kind].breach.role.kind === 'large' ? BITE.lengthMetres[kind] * BODY.largeShare : 0
}

/**
 * Round eleven (BODY): a step that would take you into a living animal's body stops at it (you slide
 * round it as round a post); an animal that comes onto you does not push you.
 */
export function stopAtBodies(level: BreachLevel, before: Vec2, after: Vec2, actors: readonly Actor[], crouched = false): Vec2 {
  let at = after
  for (const a of actors) {
    if (a.mode === 'dead') continue
    const r = bodyMetres(a.kind)
    if (r === 0) continue
    const limit = r + PLAYER.radius
    const gap = distance(at, a.at)
    const was = distance(before, a.at)
    if (gap >= limit || gap >= was) continue
    const out = gap > 1e-9 ? scale(sub(at, a.at), 1 / gap) : scale(sub(before, a.at), 1 / Math.max(was, 1e-9))
    const target = add(a.at, scale(out, Math.min(limit, was)))
    at = moveCircle(walkerColliders(level, crouched), before, sub(target, before), PLAYER.radius).position
  }
  return at
}

/**
 * Sound's ask of 2026-12-19T03:40Z: a step the input asked for that went less than half its length above ground (not into
 * or out of a refuge or a tunnel), against the water's edge or anything solid. `stoppedMetres` counts the asked metres
 * stopped in a row, and `bump` is said once per PLAYER.strideMetres of them.
 */
export function stoppedShort(level: BreachLevel, before: PlayerState, after: PlayerState, input: FirstPersonInput, dt: number): { readonly stoppedMetres: number | undefined; readonly bump: 'water' | 'solid' | null; readonly blocker?: BlockerKind } {
  // Sound's 12:30Z line (stranger T's step.bump four times a second standing still): the pace times the push, so no key down asks for no metres.
  const s = stride(before, input, dt)
  const asked = s.metres * length(s.dir)
  const went = distance(before.at, after.at)
  const above = before.underground === null && after.underground === null && before.inside === after.inside
  if (!above || asked <= 0 || went >= asked / 2) return { stoppedMetres: undefined, bump: null }
  const was = before.stoppedMetres ?? 0
  const now = was + asked
  if (Math.floor(now / PLAYER.strideMetres) === Math.floor(was / PLAYER.strideMetres) && was > 0) return { stoppedMetres: now, bump: null }
  const reach = PLAYER.radius + PLAYER.strideMetres / 2
  const near = collidersIn(walkerColliders(level, after.stance === 'crouch'), { min: { x: after.at.x - reach, z: after.at.z - reach }, max: { x: after.at.x + reach, z: after.at.z + reach } }, (c) => c.blocksMove)
  const water = near.some((c) => c.id.startsWith('water:') && signedDistance(c.shape, after.at).distance <= reach)
  // Round twenty-one (sound's 17:39Z ask): the kind of the nearest of them, so a shut pen gate can rattle on its latch.
  const nearest = near.map((c) => ({ c, d: signedDistance(c.shape, after.at).distance })).sort((a, b) => a.d - b.d)[0]
  const blocker = nearest === undefined ? undefined : blockerKindOf(nearest.c)?.kind
  return { stoppedMetres: now, bump: water ? 'water' : 'solid', ...(blocker === undefined ? {} : { blocker }) }
}

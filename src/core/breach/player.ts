/** Unit `breach-core`. Walking (r74, r80): stances, sprint time, forest, collisions, tunnels, stations. */
import type { Actor, FirstPersonInput, PlayerState, Stance } from '../../contract/breach.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders } from '../../level/geometry.ts'
import { GROUND, PLAYER } from '../data/breach.ts'
import { BODY } from '../data/animals.ts'
import { BITE } from '../data/opening.ts'
import { SPECIES } from '../data/species.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { moveCircle } from '../geom/move.ts'
import { collidersIn } from '../geom/colliders.ts'
import { add, distance, dot, forward, length, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'

/** One tick of movement with `moveCircle` against `levelColliders(level)`. Returns the new player and the cells walked. */
export function movePlayer(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } {
  // r74, R21: at night the ground under you sets your pace; a keeper tunnel's floor is firm.
  const ground = player.underground === null ? groundSpeedAt(level, player.at) : GROUND.firm
  const { yaw, pitch, dir, stance, sprintLeft, metres: flat } = stride(player, input, dt)
  const metres = flat * ground

  const moved = player.underground === null
    ? walkAboveGround(level, player.at, scale(dir, metres), input.use)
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

function walkAboveGround(level: BreachLevel, from: Vec2, delta: Vec2, use: boolean): { at: Vec2; underground: PenId | null } {
  // r73: holding use at an open tunnel's hatch or lab door takes you underground.
  if (use) {
    const cell = cellOfWorld(from, level.cellWorldMetres)
    const tunnel = level.tunnels.find((t) => t.open && (t.hatch === cell || t.labDoor === cell))
    if (tunnel) return { at: from, underground: tunnel.pen }
  }
  const { position } = moveCircle(levelColliders(level), from, roundPosts(level, from, delta), PLAYER.radius)
  return { at: clampToBounds(level, position), underground: null }
}

/**
 * The feel lane, round one (PLAYER.postMetres): a step that would take you into a post is turned along the post's
 * edge, keeping its length, so a runner slides round a post as fast as he ran at it; only a step straight at its
 * middle stops there. Walls and boxes slide as moveCircle slides.
 */
function roundPosts(level: BreachLevel, from: Vec2, delta: Vec2): Vec2 {
  const metres = length(delta)
  if (metres === 0) return delta
  const reach = metres + PLAYER.postMetres + PLAYER.radius
  const posts = collidersIn(levelColliders(level), { min: { x: from.x - reach, z: from.z - reach }, max: { x: from.x + reach, z: from.z + reach } }, (c) => c.blocksMove && c.shape.kind === 'circle' && c.shape.radius <= PLAYER.postMetres)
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
  return cell === null ? 1 : (level.geometry.groundSpeed[cell] ?? 1)
}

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
export function stopAtBodies(level: BreachLevel, before: Vec2, after: Vec2, actors: readonly Actor[]): Vec2 {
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
    at = moveCircle(levelColliders(level), before, sub(target, before), PLAYER.radius).position
  }
  return at
}

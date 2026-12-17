/** Unit `breach-core`. Walking (r74, r80): stances, sprint time, forest, collisions, tunnels, stations. */
import type { FirstPersonInput, PlayerState, Stance } from '../../contract/breach.ts'
import type { PenId, SiteCell } from '../../contract/ids.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { levelColliders } from '../../level/geometry.ts'
import { PLAYER } from '../data/breach.ts'
import { cellCentreWorld, cellOfWorld } from '../ids.ts'
import { moveCircle } from '../geom/move.ts'
import { add, distance, dot, forward, length, lerp, right, scale, sub, type Vec2 } from '../geom/vec2.ts'

/** One tick of movement with `moveCircle` against `levelColliders(level)`. Returns the new player and the cells walked. */
export function movePlayer(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } {
  const yaw = wrapAngle(player.yaw + input.yawDelta)
  const pitch = Math.max(-PLAYER.pitchLimit, Math.min(PLAYER.pitchLimit, player.pitch + input.pitchDelta))
  const wish = add(scale(right(yaw), input.moveX), scale(forward(yaw), input.moveZ))
  const push = Math.min(1, length(wish))
  const dir = push === 0 ? wish : scale(wish, push / length(wish))

  // r80: sprint spends sprint time, which comes back only while you are not trying to sprint.
  const wantsSprint = input.sprint && !input.crouch && push > 0
  const sprintTime = wantsSprint ? Math.min(dt, player.sprintLeft) : 0
  const sprintLeft = wantsSprint
    ? player.sprintLeft - sprintTime
    : Math.min(PLAYER.sprintSeconds, player.sprintLeft + PLAYER.sprintRecoverPerSecond * dt)
  const stance: Stance = input.crouch ? 'crouch' : sprintTime > 0 ? 'sprint' : 'walk'
  const pace = input.crouch ? PLAYER.crouch : PLAYER.walk
  // r74: forest halves your speed.
  const ground = isSlow(level, player.at) ? PLAYER.forestSpeedFactor : 1
  const metres = (PLAYER.sprint * sprintTime + pace * (dt - sprintTime)) * ground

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
  if (kind === 'strongpoint') return level.strongpoint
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
  const { position } = moveCircle(levelColliders(level), from, delta, PLAYER.radius)
  return { at: clampToBounds(level, position), underground: null }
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

// A level is immutable, so the memo is invisible (as levelColliders).
const slowMemo = new WeakMap<BreachLevel, ReadonlySet<SiteCell>>()

function isSlow(level: BreachLevel, at: Vec2): boolean {
  let slow = slowMemo.get(level)
  if (!slow) {
    slow = new Set(level.geometry.slowCells)
    slowMemo.set(level, slow)
  }
  const cell = cellOfWorld(at, level.cellWorldMetres)
  return cell !== null && slow.has(cell)
}

function wrapAngle(a: number): number {
  const turn = 2 * Math.PI
  const w = ((a % turn) + turn) % turn
  return w > Math.PI ? w - turn : w
}

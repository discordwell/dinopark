/**
 * Walking on the land (src/contract/land.ts): one tick of the player's step over ground with height. An edge of a cut stops
 * him while his feet are below it and lets him drop while they are above it; a slope and the ground under him set his pace;
 * on a footbridge its rails hold him, in a culvert its walls do and he goes bent double.
 */
import type { FirstPersonInput, Noise, PlayerState } from '../../contract/breach.ts'
import type { GameEvent } from '../../contract/game.ts'
import type { LandFooting } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { LAND } from '../data/land.ts'
import { createColliderSet, type ColliderSet } from '../geom/colliders.ts'
import type { Blocks } from '../geom/move.ts'
import { add, distance, scale, type Vec2 } from '../geom/vec2.ts'
import { clampToBounds, insideOf, slideStep, stride } from '../breach/player.ts'
import { crossingAt, footingAt, groundOf, placedAt, surfaceKind, type Ground } from './ground.ts'

const wallsMemo = new WeakMap<BreachLevel, ColliderSet>()

/** Everything that can stop the player on the land: what stands on it, its edges and the crossings' sides. */
export function landWalls(level: BreachLevel): ColliderSet {
  let set = wallsMemo.get(level)
  if (set === undefined) {
    set = createColliderSet([...level.geometry.colliders, ...groundOf(level.land!).stops])
    wallsMemo.set(level, set)
  }
  return set
}

/** What stops feet at height `y` at `p`: on a footbridge its rails, in a culvert its walls, else what stands on the ground and every edge more than a step over them. */
export function stopsFor(g: Ground, p: Vec2, y: number): Blocks {
  const on = crossingAt(g, p, y)
  if (on !== null) {
    const own = `${on.crossing.kind}:${on.crossing.id}:`
    return (c) => c.id.startsWith(own)
  }
  return (c) => {
    if (c.id.startsWith('edge:')) return g.edges[Number(c.id.slice(5))]!.high > y + LAND.stepUp
    return c.blocksMove && !c.id.startsWith('deck:') && !c.id.startsWith('pipe:')
  }
}

/** The feet and eye of a player who has just been put down where he stands (the night's start, a hatch, a lost night). */
export function standing(level: BreachLevel, p: Pick<PlayerState, 'at'>): LandFooting | undefined {
  return level.land === undefined ? undefined : { y: placedAt(groundOf(level.land), p.at), eye: LAND.eye.stand }
}

export function stepOnLand(level: BreachLevel, player: PlayerState, input: FirstPersonInput, dt: number): { readonly player: PlayerState; readonly walkedCells: number } {
  const g = groundOf(level.land!)
  const was = player.land ?? standing(level, player)!
  const here = crossingAt(g, player.at, was.y)
  const piped = here !== null && !here.over
  // Bent double in a culvert whatever the keys say; in the air nothing is stepped.
  const s = stride(player, piped ? { ...input, crouch: true, sprint: false } : input, dt)
  const falling = was.fell !== undefined
  const pace = LAND.pace[surfaceKind(g, player.at, was.y) as keyof typeof LAND.pace] ?? 1
  // A climb leaves less of the pace: read half a metre up the way you go.
  const rise = footingAt(g, add(player.at, scale(s.dir, 0.5)), was.y) - was.y
  const climb = rise > 0 && rise <= LAND.stepUp ? Math.max(LAND.climb.least, 1 - ((1 - LAND.climb.share) * rise) / 0.5) : 1
  const climbed = scale(s.dir, s.metres * climb * (falling ? 0.5 : pace))

  const at = climbed.x === 0 && climbed.z === 0 ? player.at : clampToBounds(level, slideStep(landWalls(level), player.at, climbed, stopsFor(g, player.at, was.y)))
  const target = footingAt(g, at, was.y)
  const drop = was.y - target
  let y = target
  let fell: number | undefined
  if (drop > LAND.stepUp || (falling && drop > 1e-6)) {
    y = Math.max(target, was.y - LAND.drop.speed * dt)
    fell = (was.fell ?? 0) + (was.y - y)
    if (y === target) fell = undefined
  }
  const now = crossingAt(g, at, y)
  const inPipe = now !== null && !now.over
  const wants = inPipe ? LAND.eye.pipe : s.stance === 'crouch' ? LAND.eye.crouch : LAND.eye.stand
  const eye = was.eye + Math.max(-LAND.eye.ease * dt, Math.min(LAND.eye.ease * dt, wants - was.eye))
  const inside = insideOf(level, at)
  const step = distance(player.at, at)
  const land: LandFooting = { y, eye, ...(fell === undefined ? {} : { fell }), ...(inPipe ? { pipe: true as const } : {}) }
  return {
    player: { ...player, at, yaw: s.yaw, pitch: s.pitch, stance: s.stance, sprintLeft: s.sprintLeft, underground: null, inside, walkedMetres: player.walkedMetres + step, land },
    walkedCells: inside === null ? step / level.cellWorldMetres : 0,
  }
}

/** Metres a player has just dropped, landed this tick; 0 for none. Heard as a run is past LAND.drop.loud. */
export function landed(before: PlayerState, after: PlayerState): number {
  return before.land?.fell !== undefined && after.land?.fell === undefined ? before.land.fell + Math.max(0, before.land.y - (after.land?.y ?? 0)) : 0
}

/**
 * What the keepers' iron is heard as (LAND.clank): a hatch come open under its wheel, at its pen's keepers' gate, where what
 * heard it comes to look in; the lever gone over, at the mast over the room. As a job's horn calls: the nearest pair not yet
 * called comes, warning, and searches there.
 */
export function clanksOf(level: BreachLevel, events: readonly GameEvent[]): Noise[] {
  const room = level.room
  if (room === undefined) return []
  const call = (at: Vec2, metres: number): Noise => ({ kind: 'relay', at, cells: metres / level.cellWorldMetres })
  return events.flatMap((e) => (e.kind === 'wheel' && e.share === 1 ? [call(room.hatches[e.hatch]!.gate.outside, LAND.clank.hatch)] : e.kind === 'leverThrown' ? [call(room.mast.at, LAND.clank.lever)] : []))
}

/** Whether the player's step rings (paving, gravel, planks) or falls on earth, for its sound. */
export function firmOnLand(level: BreachLevel, player: PlayerState): boolean {
  const kind = surfaceKind(groundOf(level.land!), player.at, player.land?.y ?? 0)
  return kind === 'paving' || kind === 'gravel' || kind === 'planks'
}

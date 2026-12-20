/**
 * The guard post at the tunnel's exit (R179, 08 section 3.1; round twenty-five, step 3). The owner: "there's always a
 * checkpoint at the tunnel to the command center, this is enforced when you build! ... Just when you place the command
 * center and you place the tunnel, the exit of that tunnel, it just pops up. You don't control it." So every control
 * room has one from the moment it stands: no price, no button, never sold or moved apart from its room, drawn by day
 * where the map's night stands its booth (src/core/breach/mapNight.ts wayLevelOf: CHECKPOINT.desk from the opening's
 * door), so the booth the player saw by day is where the night begins.
 */
import type { Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { CELL_WORLD_METRES } from '../data/scale.ts'
import { CHECKPOINT } from '../data/mapNight.ts'
import { openingPoint } from '../breach/opening.ts'
import { doorSide } from './night.ts'
import { W, buildingsOf, doorOf, type FbBuilding, type FbPark } from './park.ts'

/**
 * Where a control room's tunnel comes out: the middle of the edge between the footprint's cell by its door (the night's
 * command center, night.ts doorSide) and the door's cell, and the yaw looking out through it (the level's opening door,
 * src/level/generate.ts openingPlace, on that edge).
 */
export function tunnelExit(b: Pick<FbBuilding, 'corner' | 'turn'>): { readonly door: Vec2; readonly outward: number } {
  const inside = doorSide(b)
  const outside = doorOf(b)
  const m = CELL_WORLD_METRES
  const dx = (outside % W) - (inside % W)
  const dy = ((outside / W) | 0) - ((inside / W) | 0)
  return { door: { x: ((inside % W) + 0.5 + dx / 2) * m, z: (((inside / W) | 0) + 0.5 + dy / 2) * m }, outward: exact.atan2(-dx, -dy) + 0 }
}

/** A room's guard post: its booth's base centre and the yaw its open front looks along (the tunnel's way out). */
export interface Checkpoint {
  readonly room: number
  readonly at: Vec2
  readonly outward: number
}

/** The guard post of a control room, where the map's night puts its booth (CHECKPOINT.desk from the tunnel's door). */
export function checkpointOf(b: Pick<FbBuilding, 'id' | 'corner' | 'turn'>): Checkpoint {
  const exit = tunnelExit(b)
  return { room: b.id, at: openingPoint({ opening: exit }, CHECKPOINT.desk), outward: exit.outward }
}

/** Every guard post the park has: one at each control room's tunnel, none without one. */
export const checkpointsOf = (park: FbPark): readonly Checkpoint[] => buildingsOf(park, 'control').map(checkpointOf)

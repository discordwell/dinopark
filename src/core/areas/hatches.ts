/**
 * Where a pen's hatch, its keepers' gate and its animal's bed stand by night, for the day to show (R429). Since 2026-12-30 the night has no hatches: one goes down by the round door of his own tunnel, which the day has itself
 * (frontback/staffWay.ts). There is none to show till the page's own part of it is out (home/one-park, step 2, drawing).
 */
import type { Vec2 } from '../geom/vec2.ts'
import type { GroundOf } from './relief.ts'
import type { Isle } from './state.ts'

/** A pen's places by night, in its area's metres. */
export interface PenWays {
  readonly pen: number
  readonly hatch: Vec2
  /** The middle of the keepers' gate on the fence's line, and the way out through it. */
  readonly gate: Vec2
  readonly out: Vec2
  readonly bed: Vec2
}

/** An area with who of the island is out and gone. */
export interface HatchesOf extends GroundOf { readonly lost?: Isle['lost'] }

export const hatchesIn = (_: HatchesOf): readonly PenWays[] => []

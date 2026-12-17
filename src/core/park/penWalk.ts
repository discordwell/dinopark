/**
 * Unit `park`. The first-person interludes of the first half (r5, r42, r43): the demo walk, an
 * inspection and the test ride, at 30 Hz. Nothing can hurt the player (r6, design only).
 * World metres at CELL_WORLD_METRES per cell; movement uses src/core/geom with the pen's fence.
 */
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { BuilderEvent, PenWalk } from '../../contract/game.ts'
import type { PenId, Seed, ViewId } from '../../contract/ids.ts'
import type { ParkState, RiskRecord } from '../../contract/park.ts'
import { todo } from '../todo.ts'

/** Starts at the pen's gate, facing in. The sweet spot is drawn from the seed; a defect marker only if the pen has one. */
export function startPenWalk(park: ParkState, risk: RiskRecord, pen: PenId, purpose: 'demo' | 'inspect', seed: Seed): PenWalk {
  return todo(`park: startPenWalk(${pen}, ${purpose}, ${seed}) with ${park.pens.length} pens, ${risk.acts.length} acts`)
}

/** Stands the player on the deck, facing its pen, for the day of the test ride. */
export function startTestRide(park: ParkState, deck: ViewId, seed: Seed): PenWalk {
  return todo(`park: startTestRide(${deck}, ${seed}) with ${park.views.length} views`)
}

/**
 * One tick. Walking finds the sweet spot and any defect by coming within PEN_WALK.findRadius;
 * holding use at the gate after the sweet spot ends an inspection or the demo walk (`done`).
 * A test ride ends when its day ends, which the operations act decides.
 */
export function stepPenWalk(walk: PenWalk, park: ParkState, input: FirstPersonInput): { readonly walk: PenWalk; readonly events: readonly BuilderEvent[]; readonly done: boolean } {
  return todo(`park: stepPenWalk(${walk.pen}, tick ${walk.tick}) moveZ ${input.moveZ} with ${park.pens.length} pens`)
}

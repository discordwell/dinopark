/**
 * The land laid on a night (src/contract/land.ts), by rule from what the player placed (branch home/land-by-rule, R263). Until that
 * branch is merged here no night has any: the one night is played on the flat ground with its things' heights.
 */
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { ParkState } from '../../contract/park.ts'
import type { PenId } from '../../contract/ids.ts'
import type { Collider } from '../geom/shapes.ts'

/** The land of a level whose zones are laid; null where none can be. */
export const landOf = (_level: BreachLevel, _park: ParkState): LandLevel | null => null

/** Everything solid that stands on it, each with its band in world metres. */
export const landColliders = (_level: BreachLevel, _land: LandLevel): Collider[] => []

/** Whether one of the flat night's own colliders stays on it. */
export const flatKept = (_level: BreachLevel, _land: LandLevel, _c: Collider): boolean => true

/** How far below the guests' ground a pen's floor lies. */
export const depthOf = (land: LandLevel, pen: PenId): number => Math.max(0, -(land.pits.find((p) => p.pen === pen)?.y ?? 0))

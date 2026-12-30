/** The bodies of what the day has built, by its footprints alone: the land's rule and the zones' ask them before anything of the night is drawn (heights.ts, which reads the view, gives everything drawn its own). */
import type { ParkState } from '../../contract/park.ts'
import { FOOTPRINTS } from '../data/footprints.ts'
import { HEART_PIECES } from '../data/heartPieces.ts'
import type { Collider } from '../geom/shapes.ts'
import { onRectangle } from '../land/bodies.ts'

/**
 * His yards, the halt and the arches (`ParkState.laid`), flat, by the footprints they are drawn with: they get their bodies here with all that is drawn (`seenBodies`), long after the pens' keepers' gates have
 * their places, and one gate opened against a yard's wall (zones.ts; island 71 on squares, 2026-12-28).
 */
export const dayHouseBodies = (park: Pick<ParkState, 'laid'>): Collider[] => (park.laid?.houses ?? []).flatMap((h) =>
  (FOOTPRINTS[h.what === 'yard' ? 'building.yard' : `building.heart#${HEART_PIECES.indexOf(h.what)}`] ?? []).flatMap((r, i) =>
    onRectangle(r, h.at, h.facing, h.scale).map((shape, n): Collider => ({ id: `day:${h.key}:${i}.${n}`, shape, blocksMove: true, blocksSight: false }))))

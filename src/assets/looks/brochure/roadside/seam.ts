/**
 * R370: what stands along an island road, by whose land it goes through, so that whoever walks or drives there knows by it where he is. The rules know the bodies alone (src/core/journey/roadside.ts):
 * where a thing stands, how long, how deep and how high it is. The art stays inside those and draws the rest. Each piece is drawn in its own frame: its foot on Y 0, its long side along X, its front +Z.
 */
import type { LandStand } from '../../../../contract/land.ts'
import type { Cut } from '../ink.ts'

export type RoadLook = NonNullable<LandStand['look']>
export type RoadArea = RoadLook['of']
export type RoadPiece = RoadLook['piece']

/** What a piece fills: half its length along X, half its depth along Z, its height. It is hidden behind, crouching or standing, so it is solid to near its top and to near its ends. */
export const ROAD_BODY: Readonly<Record<Exclude<RoadPiece, 'lamp'>, { readonly x: number; readonly z: number; readonly top: number; readonly triangles: number }>> = {
  long: { x: 2.3, z: 0.45, top: 1.02, triangles: 260 },
  block: { x: 1.9, z: 0.7, top: 1.35, triangles: 300 },
  round: { x: 1.15, z: 1.15, top: 1.75, triangles: 300 },
  wild: { x: 1.15, z: 1.15, top: 1.75, triangles: 140 },
  mark: { x: 3.4, z: 3.4, top: 8, triangles: 900 },
}

export interface RoadsideHand {
  /** One piece. `seed`: small differences between two of a kind (0 to 996). A `lamp` is what an area hangs on a road lamp's post: the post stands at the origin, 0.16 thick; between 2 and 4.4 metres up, no more than 0.9 out, along X; at most 140 triangles. */
  draw(m: Cut, of: RoadArea, piece: RoadPiece, seed: number): void
}

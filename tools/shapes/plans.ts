/**
 * The two parks `pnpm proof:shapes` compares. Both have the same three animals behind the same
 * fences (a stegosaurus behind wire, a dilophosaurus behind the electric fence, a triceratops
 * behind wire), the same five viewing platforms by exhibit, the same errand, and the same seed act
 * (the stegosaurus demo pen and its platform, at the same cells as drawn; on seed 1 the builder
 * lays the linear park two cells east to meet the visitor center the game placed), so both raise
 * the same money. Only the shape differs.
 */
import type { ParkPlan } from '../../src/testing/parks.ts'
import { LINEAR } from '../../src/testing/parks.ts'

/** Section 4's linear park, as the document draws it: one walk up from the gate and back, every exhibit along it. */
export const LINEAR_SHAPE: ParkPlan = LINEAR

/**
 * A sprawling park with section 4's linear animals: the dilophosaurus in the far south-west, the
 * stegosaurus in the north, the triceratops in the far east, and the walk one big loop round the
 * map with a spoke out to each platform. Three stations, as the regulation needs for a loop this
 * long. Laid for seed 1's site; docs/proof/shapes/README.md draws it as built and as a level.
 */
export const SPRAWLING_SHAPE: ParkPlan = {
  name: 'sprawling-shape',
  map: {},
  pens: [
    { species: 'stegosaurus', corner: [10, 7], tier: 1 },
    { species: 'dilophosaurus', corner: [2, 14], tier: 2 },
    { species: 'triceratops', corner: [25, 9], tier: 1 },
  ],
  views: [
    { kind: 'platform', pen: 1, cells: [[5, 15]] },
    { kind: 'platform', pen: 1, cells: [[3, 13]] },
    { kind: 'platform', pen: 0, cells: [[9, 10]] },
    { kind: 'platform', pen: 0, cells: [[14, 9]] },
    { kind: 'platform', pen: 2, cells: [[24, 10]] },
  ],
  // R34: the walk leaves from and comes back to the visitor center the game placed on seed 1, at (10, 18).
  walk: [
    [10, 17], [5, 17], [5, 13], [3, 13], [5, 13], [5, 11], [9, 11], [9, 10], [9, 11], [14, 11], [14, 9], [14, 11],
    [24, 11], [24, 10], [24, 11], [24, 17], [11, 17],
  ],
  visitorCenter: [10, 18],
  lab: [12, 18],
  bunker: [17, 9],
  strongpoint: [27, 17],
  stations: [[6, 14], [20, 10], [20, 16]],
  demoThrill: LINEAR.demoThrill,
  risk: LINEAR.risk,
  operations: [],
  testRideDay: null,
  bridgeRounds: 0,
  ipo: LINEAR.ipo,
}

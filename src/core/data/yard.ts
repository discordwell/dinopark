/**
 * The keepers' yard as one walks on it (assets/looks/brochure/assets/building.yard.ts), in its own frame, +Z its gate: the dock before its store and the five steps up to that. Until 2027-01-01 both were a box in his way ("steps up to a dock one cannot climb", tried five times by five players).
 */
export const YARD = {
  /** It stands twice as large as it is drawn. */
  scale: 2,
  /** The dock's boards, from the store's front to their edge, and how high over the ground. */
  dock: { x: [-8.08, 8.24], z: [-2.505, 0.445], high: 1.12 },
  /** Its steps, from their foot to the dock's edge, and half as wide as they are. */
  steps: { x: 5.16, foot: 2.24, half: 1.055, treads: 5 },
  /**
   * The fence round it, `out` from its middle and farther: a plank to his hip, air over it, and the next planks well over his head (looks/brochure/works.ts worksRail): the top of the one and the foot of the other. As one wall, until 2027-01-02, it
   * held him with nothing before his eyes: he ran against it for half a minute, where the low rail of every other yard is climbed.
   */
  fence: { out: 11.75, plank: 0.54, over: 1.43 },
} as const
/** The ground both take, [x0, x1, z0, z1]. */
export const YARD_STEPPED: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = [[...YARD.dock.x, ...YARD.dock.z], [YARD.steps.x - YARD.steps.half, YARD.steps.x + YARD.steps.half, YARD.dock.z[1], YARD.steps.foot]]

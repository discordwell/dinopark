/**
 * The steel frame before the bunker's door (2027-01-01: while the man is eaten each of four players ran on at nothing he could see, "an invisible edge"): two uprights and what braces them to the wall. He stands in it; his
 * free hand closes on the one at his left, and as long as it holds he goes no farther. It stands there all night. Metres of the opening's plan (data/opening.ts).
 */
import type { Vec3 } from '../../contract/view.ts'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { PORCH } from '../data/openingNight.ts'
import { openingPoint } from '../geom/planPoint.ts'
import type { Collider } from '../geom/shapes.ts'
import { groundAt } from '../ground/world.ts'
import { OUT_THERE as O } from '../data/openingNight.ts'
import { sinceOver } from './outThere.ts'

/** Its uprights, as bodies. */
export const porchColliders = (level: BreachLevel): readonly Collider[] => [1, -1].map((side) => {
  const center = openingPoint(level, { u: side * PORCH.half, v: -PORCH.out })
  return { id: `porch:${side}`, shape: { kind: 'circle', center, radius: PORCH.thick / 2 + 0.02 }, blocksMove: true, blocksSight: false, band: { from: -0.5, to: PORCH.high } }
})

/** Where his hand has hold of it while he may look about and the scene has not let him go; null: it has. He comes out with his back to the door: the upright at his left is on the plan's right. */
export function holdsFrame(level: BreachLevel, { opening }: Pick<BreachState, 'opening'>): Vec3 | null {
  const n = opening?.out
  if (n === undefined || level.opening.out === undefined || n.seconds < O.turns * 0.6 || sinceOver(n) >= -0.4) return null
  const p = openingPoint(level, { u: PORCH.half, v: -PORCH.out })
  return { x: p.x, y: groundAt(level, p) + PORCH.hand, z: p.z }
}

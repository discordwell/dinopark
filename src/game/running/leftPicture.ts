/**
 * The picture of the zoo he has left (R420), which the town sends after him: the place where he planted most, as it stands without him, a few people in it and no animal. It is
 * taken as the gate shuts, for the island has nothing of the zoo to take it from, and lies by until its morning (areas/townPost.ts).
 */
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { lookedAt } from '../../core/frontback/brought.ts'
import { isPath, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { middleOf } from '../../core/frontback/pieces.ts'
import type { Run } from '../../core/running/state.ts'
import { townKeeps } from '../../core/view/broughtWords.ts'
import type { Walker } from '../builder/crowd.ts'

/** Its size in pixels, and how finely it is kept: a tenth of what an island's game takes in the browser on its first day, and no more (day-7's, 238 thousand letters; at 480 and 0.72 the picture was 50 of them, at 400 and 0.6 it was 30). */
export const LEFT_PRINT = { width: 384, height: 240, fine: 0.5 }
/** It is a fine forenoon there, whenever he shut the gate. */
export const LEFT_HOUR = 10

type At = NonNullable<ReturnType<typeof lookedAt>>
/** Two who walk along the way nearest to what is looked at, a parent and a child further on, and somebody at the plants. */
export function strollers(park: FbPark, at: At): Walker[] {
  const mid = (c: number): { readonly x: number; readonly z: number } => ({ x: (xOf(c) + 0.5) * M, z: (yOf(c) + 0.5) * M }), far = (c: number): number => Math.hypot(mid(c).x - at.x, mid(c).z - at.z)
  const ways = [...park.kind.keys()].filter((c) => isPath(park.kind[c]!) && far(c) < at.half * 1.5).sort((a, b) => far(a) - far(b) || a - b)
  const out: Walker[] = [], first = ways[0], then = ways.find((c) => first !== undefined && Math.hypot(xOf(c) - xOf(first), yOf(c) - yOf(first)) >= 2)
  /** Two abreast on a square of a walk, going the way it runs. */
  const pair = (c: number, back: boolean, child: boolean, variant: number): void => {
    const p = mid(c), along = park.kind[c + 1] !== undefined && xOf(c) + 1 < 30 && isPath(park.kind[c + 1]!), [dx, dz] = along ? [1, 0] : [0, 1], s = back ? -1 : 1
    for (const k of [-1, 1]) out.push({ x: p.x + dz * k * 1.5 + dx * k * 0.4, z: p.z + dx * k * 1.5 + dz * k * 0.4, facing: Math.atan2(dx * s, dz * s), variant: variant + (k + 1) / 2, ...(child && k > 0 ? { size: 0.68 } : {}) })
  }
  if (first !== undefined) pair(first, false, false, 1)
  if (then !== undefined) pair(then, true, true, 3)
  // Whoever waters it stands on the side it is looked at from, turned to it.
  const plant = at.plant && (park.decor ?? []).filter((p) => p.kind === at.plant!.kind && p.look === at.plant!.look).map(middleOf).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0]
  if (plant) out.push({ x: plant.x + 3.4, z: plant.z + 3.4, facing: Math.atan2(-1, -1), variant: 5, clip: 'idle' })
  return out
}
/** What stands under it: two people who have the sign of one of his over their door write it, where there are any. */
export function leftSays(run: Pick<Run, 'park' | 'offered'>, at: At): string {
  const sign = run.offered.find((o) => o.kind === 'sign' && o.taken !== undefined)
  return townKeeps(at.plant, sign ? run.park.pens.find((p) => p.id === sign.pen)?.name ?? sign.taken! : null)
}

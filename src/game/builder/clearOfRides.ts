/**
 * Trees that stand in the way of a ride of his are cut back to let it by (R444): from above a cabin through a crown is a cabin over a tree, and whoever sits in it has the leaves in his face.
 * And a keepers' gate he passes over has no roof. What the rules measure them by stays as it is; only what is drawn is lower. A rail to look in at a pen by is left out where a ride goes through it: one
 * stood in the way of a train that leaves its station over the walk there (2026-12-29).
 */
import { assetSpec } from '../../contract/asset-names.ts'
import type { EntityView } from '../../contract/view.ts'
import { LINE } from '../../core/data/gondola.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { pointAt, runFor } from '../../core/frontback/coaster.ts'
import { ropeAt, ropeOf } from '../../core/frontback/line.ts'
import { H, W, linesHere, type FbPark } from '../../core/frontback/park.ts'

/** Metres under the rails and under a cabin's floor that nothing reaches, how far to either side of its middle a ride takes up room, and the least that is left of a tree. */
const CLEAR = { rails: 1, cabin: 0.6, side: 1.9, least: 0.3 } as const
/** A keepers' gate: metres to either side of its middle that are high, and how high its roof is. */
const GATE = { half: 10, high: 9.1 } as const
/** Squares from one place looked at along a ride to the next. */
const STEP = 0.1

type Rides = Pick<FbPark, 'coasters' | 'lines' | 'farLines' | 'terrain'>
const kept = new WeakMap<readonly EntityView[], { readonly of: Rides; readonly out: readonly EntityView[] }>()
/** `views`: as they stand on the ground, the raised lawn's own height under each. The same views over the same rides give the same answer. */
export function clearOfRides(views: readonly EntityView[], site: Rides): readonly EntityView[] {
  if (!site.coasters?.length && !linesHere(site).length) return views
  const was = kept.get(views)
  if (was && was.of.coasters === site.coasters && linesHere(was.of) === linesHere(site)) return was.out
  const out = cutBack(views, site)
  kept.set(views, { of: site, out })
  return out
}
function cutBack(views: readonly EntityView[], site: Rides): readonly EntityView[] {
  const under = new Map<number, { x: number; z: number; y: number }[]>(), at = (x: number, z: number): number => Math.floor(z / M) * 64 + Math.floor(x / M)
  const add = (x: number, z: number, y: number): void => { const k = at(x, z), all = under.get(k); if (all) all.push({ x, z, y }); else under.set(k, [{ x, z, y }]) }
  for (const c of site.coasters ?? []) { const run = runFor(c); if (run) for (let s = 0; s < run.long; s += STEP) { const p = pointAt(run, s); add(p.x * M, p.y * M, p.h - CLEAR.rails) } }
  // Of a line from zone to zone what lies over this ground, or just beside it.
  for (const l of linesHere(site)) { const rope = ropeOf(site, l); for (let s = 0; s < rope.long; s += STEP) { const p = ropeAt(rope, s); if (p.x > -1 && p.y > -1 && p.x < W + 1 && p.y < H + 1) add(p.x * M, p.y * M, p.h - LINE.hangM - CLEAR.cabin) } }
  return views.flatMap((e) => {
    const gate = e.asset === 'gate.keeper', rail = e.asset === 'walk.lookout'
    if (!gate && !rail && !e.asset.startsWith('plant.')) return [e]
    const [w, h, d] = assetSpec(e.asset).size, tall = h * e.scale, wide = (gate ? GATE.half : (Math.max(w, d) / 2) * e.scale) + CLEAR.side
    let room = Infinity
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) for (const p of under.get(at(e.at.x + dx * M, e.at.z + dz * M)) ?? []) if (p.y < room && Math.hypot(p.x - e.at.x, p.z - e.at.z) < wide) room = p.y
    // A keepers' gate has a low cut (gate.keeper.ts).
    if (gate) return [room - e.at.y > GATE.high ? e : { ...e, variant: (e.variant ?? 0) % 2 + 2 }]
    const share = (room - e.at.y) / tall
    if (rail) return share >= 1 ? [e] : []
    return [share >= 1 ? e : { ...e, key: `${e.key}<`, scale: e.scale * Math.max(CLEAR.least, share) }]
  })
}

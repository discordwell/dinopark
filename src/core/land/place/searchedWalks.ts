/**
 * The guests' walk as it was laid till 2026-12-29, for a leg begun before that (`Leg.laidBy`, keep/nightKeep.ts): a line searched for over its squares, round whatever stands there, and rounded. Of a square of four one side was left
 * out. Nothing else asks it, and it goes when no night of those can still be open.
 */
import type { LandWay } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { LAND } from '../../data/land.ts'
import type { Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../../ids.ts'
import { hash } from '../ground.ts'
import type { Cuts } from './cuts.ts'
import { Net, rounded } from './net.ts'
import { anchorIn, lay, type Paths } from './paths.ts'
import { fromSegment, route, smooth, type Tiles } from './route.ts'
import { pairKey, SIDES, type Site } from './site.ts'

const { min } = Math

export function searchedWalks(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[]): Paths {
  const paved = new Set<number>(site.day.walk.filter((c) => site.use[c] === 'walk' || site.use[c] === 'square'))
  const net = new Net(paved, () => true)
  // The guests' own round stays; of what is only paved beside it, the draw says.
  net.thin((a, b) => (site.steps.has(pairKey(a, b)) ? 1 : 0) + 0.5 * hash(a, b))
  const spot = new Map<number, Vec2>()
  const at = (c: number): Vec2 => {
    let p = spot.get(c)
    if (p === undefined) spot.set(c, (p = anchorIn(site, tiles, cuts, c)))
    return p
  }
  const out: Paths = { ways: [], crossings: [] }
  net.chains((c) => site.use[c] === 'square').forEach((chain, i) => {
    const cells = new Set(chain)
    const within = (_: number, p: Vec2): boolean => {
      const c = cellAt(Math.floor(p.x / site.m), Math.floor(p.z / site.m))
      return c !== null && cells.has(c)
    }
    const half = LAND.half.walk
    const [a, b] = [at(chain[0]!), at(chain[chain.length - 1]!)]
    const line = chain.map((c) => cellCentreWorld(c as SiteCell, site.m))
    const off = (p: Vec2): number => line.reduce((d, q, k) => (k === 0 ? d : min(d, fromSegment([line[k - 1]!.x, line[k - 1]!.z], [q.x, q.z], p))), Infinity)
    const G = { room: half, salt: i, within, price: (_: number, p: Vec2) => 1 + 0.5 * off(p) }
    const found = route(tiles, a, [b], { ...G, keep: half + 0.6 }) ?? route(tiles, a, [b], { ...G, keep: 0.8 }) ?? rounded(line, 7)
    lay(out, cuts, streams, { id: `walk:${i}`, kind: 'walk', half, verge: LAND.verge.walk }, smooth(found, 1.6))
  })
  // A square of it by itself, before a door or a pen: paved toward what it is before.
  for (const [c, joins] of net.joins) if (joins.size === 0) {
    const mid = at(c), side = SIDES.find(({ out: o }) => { const n = cellAt(cellX(c as SiteCell) + o.x, cellY(c as SiteCell) + o.z); return n !== null && ['pen', 'building', 'kept', 'square'].includes(site.use[n]!) }) ?? SIDES[0]!
    lay(out, cuts, streams, { id: `walk:alone:${c}`, kind: 'walk', half: LAND.half.walk, verge: LAND.verge.walk }, [mid, { x: mid.x + side.out.x * 8, z: mid.z + side.out.z * 8 }])
  }
  for (const w of out.ways) tiles.line(w.at, w.half + 1, LAND.price.walk)
  return out
}

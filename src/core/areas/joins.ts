/**
 * Zones that touch share an arch (R449; notes/design/13, "From zone to zone"): as he buys a zone beside one of his, or squares that bring two together, a walk is laid from the walks at each one's
 * door to the line between them, the shortest there is over what lies free, and guests go over by it (crossOver.ts). It costs nothing, and is a root like the walk that came with the house: what
 * he takes away takes none of it with it. Where something of his stands in the way on every side there is none. Pure.
 */
import { SQUARE_CELLS } from '../data/squares.ts'
import { KIND, N, cellOf, xOf, yOf } from '../frontback/park.ts'
import { cellOfSpot, laidOn } from '../frontback/pieces.ts'
import { looseWalk } from '../frontback/ways.ts'
import { blockOf, touch } from '../squares/zones.ts'
import { crossingsOn } from './crossings.ts'
import { siteDraft } from './site.ts'
import { zonesOn, type Area, type Isle } from './state.ts'

/** What a square of walk costs by what lies there; what is a walk already, nothing to speak of. */
const COST = { path: 0.05, open: 1, forest: 1.6, water: 5 } as const

/** From the walks at an area's door over free ground: what each cell costs to come to, and the cell before it. */
function reach(area: Area): { readonly cost: Float64Array; readonly back: Int32Array } {
  const { site } = area, cost = new Float64Array(N).fill(Infinity), back = new Int32Array(N).fill(-1), open = new Set<number>(), laid = new Set([...laidOn(site.decor).keys()].map(cellOfSpot)), ride = new Set(area.ride ?? [])
  const step = (c: number): number => {
    if (site.kind[c] === KIND.path) return COST.path
    if (site.kind[c] !== KIND.free || laid.has(c) || ride.has(c) || site.terrain[c] === 'ridge') return Infinity
    return COST[site.terrain[c] as 'open' | 'forest' | 'water']
  }
  for (let c = 0; c < N; c++) if (site.kind[c] === KIND.path && site.pathParent[c] === -1) { cost[c] = 0; open.add(c) }
  while (open.size > 0) {
    let c = -1
    for (const o of open) if (c < 0 || cost[o]! < cost[c]!) c = o
    open.delete(c)
    for (const [x, y] of [[xOf(c), yOf(c) - 1], [xOf(c) + 1, yOf(c)], [xOf(c), yOf(c) + 1], [xOf(c) - 1, yOf(c)]] as const) {
      const n = cellOf(x, y), d = n < 0 ? Infinity : cost[c]! + step(n)
      if (n >= 0 && d < cost[n]! - 1e-9) { cost[n] = d; back[n] = c; open.add(n) }
    }
  }
  return { cost, back }
}

/** The area with a walk to that cell. Where it takes over a walk of his, the way that one came by before lies there still, for whoever goes by it: it is a walk like one he laid. */
function walkTo(area: Area, to: number, back: Int32Array): Area {
  const kind = area.site.kind.slice(), pathParent = area.site.pathParent.slice()
  for (let c = to; c >= 0; c = back[c]!) { kind[c] = KIND.path; pathParent[c] = -1 }
  const out: Area = { ...area, site: { ...area.site, kind, pathParent } }, left = looseWalk(siteDraft(out))
  return left.length ? { ...out, site: { ...out.site, walks: [...(out.site.walks ?? []), ...left] } } : out
}

/** The island with the zone joined to every one that touches it and has no arch with it yet. */
export function joined(isle: Isle, id: Area['id']): Isle {
  const zones = zonesOn(isle), own = zones.find((z) => z.id === id)
  if (own === undefined) return isle
  let out = isle
  for (const z of zones) {
    if (z.id === id || !touch(z.squares, own.squares) || crossingsOn(out).some((c) => (c.a.id === id && c.b.id === z.id) || (c.b.id === id && c.a.id === z.id))) continue
    const [a, b] = [out.areas.find((x) => x.id === id)!, out.areas.find((x) => x.id === z.id)!], [from, to] = [reach(a), reach(b)], [p, q] = [blockOf(id), blockOf(z.id)]
    let best: { readonly here: number; readonly there: number; readonly cost: number } | null = null
    for (let c = 0; c < N; c++) {
      if (from.cost[c]! === Infinity) continue
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
        // Beyond the line: outside this zone's block, or on a square in it that is not its own.
        const x = xOf(c) + dx + (p.x - q.x) * SQUARE_CELLS, y = yOf(c) + dy + (p.y - q.y) * SQUARE_CELLS, there = cellOf(x, y)
        if (there < 0 || to.cost[there]! === Infinity) continue
        // Not at a corner of a square, where a fence's post stands.
        const along = (dx === 0 ? xOf(c) : yOf(c)) % SQUARE_CELLS, cost = from.cost[c]! + to.cost[there]! + (along < 1 || along > SQUARE_CELLS - 2 ? 2 : 0)
        if (best === null || cost < best.cost - 1e-9) best = { here: c, there, cost }
      }
    }
    if (best === null) continue
    const { here, there } = best
    out = { ...out, areas: out.areas.map((x) => (x.id === id ? walkTo(x, here, from.back) : x.id === z.id ? walkTo(x, there, to.back) : x)) }
  }
  return out
}

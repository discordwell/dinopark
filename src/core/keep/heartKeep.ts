/**
 * An area's heart in another version (R337): where its houses, its paths or its lanes stand otherwise in today's table (data/areas.ts HEART) than in
 * the area as it was kept, the heart is stood where it belongs now, and what the player had there makes room. What hangs on the old ways is laid
 * again by keep.ts `fitted` after it, and here for the grounds: a resort, a nursery, a lookout, a range.
 */
import { NURSERY, RANGE, RESORT, NET } from '../data/areas.ts'
import { FB_BUILDING } from '../data/frontBack.ts'
import { KIND, N, cellOf, draftOf, xOf, yOf, type FbPark, type FbPen } from '../frontback/park.ts'
import { prune } from '../frontback/ways.ts'
import { PIECE_ID, fromDraft, layPath, newArea } from '../areas/site.ts'
import type { Area } from '../areas/state.ts'
import { leads, type Gone } from './keep.ts'

export interface OnItsHeart {
  readonly area: Area
  /** Animals whose pens made room, and the houses that did. */
  readonly pens: readonly FbPen[]
  readonly gone: readonly Gone[]
}

/** The shortest way over `old` walks from a cell to one of `walks`, both ends in it; empty where they do not lead there. */
function wayBack(from: number, old: (c: number) => boolean, walks: ReadonlySet<number>): readonly number[] {
  const next = new Map([[from, -1]]), queue = [from]
  for (let i = 0; i < queue.length; i++) {
    const c = queue[i]!
    if (walks.has(c)) { const way: number[] = []; for (let p = c; p >= 0; p = next.get(p)!) way.push(p); return way }
    for (const [x, y] of [[xOf(c), yOf(c) - 1], [xOf(c) + 1, yOf(c)], [xOf(c), yOf(c) + 1], [xOf(c) - 1, yOf(c)]] as const) {
      const n = cellOf(x, y)
      if (n >= 0 && !next.has(n) && (old(n) || walks.has(n))) { next.set(n, c); queue.push(n) }
    }
  }
  return []
}

/** `arches`: the cells of its site where a walk goes over into the next zone (areas/crossings.ts). */
export function onItsHeart(seed: number, area: Area, arches: readonly number[] = []): OnItsHeart {
  // A zone of squares is kept with the house that was fitted onto it (squares/heart.ts): it stands as it stood.
  if (area.heart !== undefined) return { area, pens: [], gone: [] }
  const { site } = area, now = newArea(seed, area.id, area.since), h = now.site, ids = new Set(h.buildings.map((b) => b.id))
  /** What of a site is the heart's: a house, or a root of its paths or lanes. */
  const house = (s: FbPark, c: number): boolean => s.owner[c]! >= PIECE_ID || ids.has(s.owner[c]!)
  const root = (parent: Int16Array, c: number): boolean => parent[c] === -1
  const cells = Array.from({ length: N }, (_, c) => c)
  // Every walk of today's is there. One more is that which joins the landing to the zone beside it (areas/joins.ts), a root as they are: until 2026-12-28 that made it one of another version, and it was laid anew at each opening.
  if (cells.every((c) => (house(h, c) || house(site, c) ? h.owner[c] === site.owner[c] : true) && (!root(h.pathParent, c) || root(site.pathParent, c)) && root(h.laneParent, c) === root(site.laneParent, c))) return { area, pens: [], gone: [] }

  const draft = draftOf(site), wants = cells.filter((c) => house(h, c) || root(h.pathParent, c) || root(h.laneParent, c))
  const way = (c: number, path: boolean, lane: boolean): void => { draft.kind[c] = path && lane ? KIND.under : path ? KIND.path : lane ? KIND.lane : KIND.free }
  for (const c of cells) {
    if (house(site, c)) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
    if (!root(site.pathParent, c) && !root(site.laneParent, c)) continue
    if (root(site.pathParent, c)) draft.pathParent[c] = -2
    if (root(site.laneParent, c)) draft.laneParent[c] = -2
    if (draft.owner[c] === -1) way(c, draft.pathParent[c] !== -2, draft.laneParent[c] !== -2)
  }
  const taken = new Set(wants.map((c) => draft.owner[c]!).filter((id) => id >= 0))
  for (const c of cells) if (taken.has(draft.owner[c]!)) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
  const terrain = site.terrain.slice()
  for (const c of wants) {
    terrain[c] = h.terrain[c]!
    draft.pathParent[c] = root(h.pathParent, c) ? -1 : -2
    draft.laneParent[c] = root(h.laneParent, c) ? -1 : -2
    if (house(h, c)) { draft.kind[c] = KIND.building; draft.owner[c] = h.owner[c]! } else way(c, root(h.pathParent, c), root(h.laneParent, c))
  }
  // What of the old walks leads from an arch to today's stays: his lanes and pens have come to lie round it, and a new one (areas/joins.ts) often finds no way. The rest went with the old house.
  const walks = new Set(cells.filter((c) => root(h.pathParent, c)))
  for (const arch of arches) for (const c of wayBack(arch, (n) => root(site.pathParent, n) && !house(h, n), walks)) {
    walks.add(c)
    draft.pathParent[c] = -1
    way(c, true, draft.laneParent[c] !== -2)
  }
  draft.terrain = terrain
  draft.buildings =[...h.buildings, ...site.buildings.filter((b) => !ids.has(b.id) && !taken.has(b.id))]
  draft.pens = site.pens.filter((p) => !taken.has(p.id))
  draft.grounds = site.grounds.filter((g) => !taken.has(g.id))
  prune(draft)
  // The grounds' own ways again, where the old ones led to a path that is no more; one nothing reaches any more makes room as well.
  for (const g of draft.grounds.slice()) {
    if (g.front < 0 || leads(draft.pathParent, g.front) || layPath(draft, g.front)) continue
    taken.add(g.id)
    draft.grounds = draft.grounds.filter((x) => x !== g)
    for (const c of g.cells) { draft.kind[c] = KIND.free; draft.owner[c] = -1 }
  }
  prune(draft)

  const { nursery, brood, ...rest } = area, stays = <T extends { readonly id: number }>(all: readonly T[]): T[] => all.filter((x) => !taken.has(x.id)), goes = (all: readonly { readonly id: number }[]): number => all.filter((x) => taken.has(x.id)).length
  const lookouts = area.sky?.lookouts ?? [], houses = (n: number, what: Gone['what'], backM: number): Gone[] => Array.from({ length: n }, () => ({ what, name: null, backM }))
  const wanted = new Set(wants), masts = area.sky && now.sky ? [...now.sky.masts, ...area.sky.masts.filter((m) => !now.sky!.masts.includes(m) && !wanted.has(m) && site.terrain[m] === 'ridge')] : []
  return {
    area: {
      ...rest, site: { ...fromDraft(area, draft), terrain }, resorts: [...now.resorts, ...stays(area.resorts.filter((r) => !r.given))], ranges: stays(area.ranges), ride: area.ride?.some((c) => wanted.has(c)) ? null : area.ride,
      sky: area.sky && { ...area.sky, masts, lookouts: stays(lookouts) }, ...(nursery && !taken.has(nursery.id) ? { nursery } : {}), ...(brood && !(nursery && taken.has(nursery.id)) ? { brood } : {}),
    },
    pens: site.pens.filter((p) => taken.has(p.id)),
    gone: [
      ...site.buildings.filter((b) => taken.has(b.id)).map((b): Gone => ({ what: 'building', name: b.kind, backM: FB_BUILDING[b.kind].priceM })), ...houses(goes(area.resorts), 'resort', RESORT.priceM), ...houses(goes(nursery ? [nursery] : []), 'nursery', NURSERY.priceM),
      ...houses(goes(lookouts), 'lookout', NET.lookoutM), ...area.ranges.filter((r) => taken.has(r.id)).map((r): Gone => ({ what: 'range', name: null, backM: (site.grounds.find((g) => g.id === r.id)?.cells.length ?? 0) * RANGE.fenceM })),
    ],
  }
}

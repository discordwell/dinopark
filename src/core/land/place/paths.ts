/**
 * The lines feet have worn between what the player placed: the guests' walk and the service roads along their own paved
 * cells, wound between the pens and the roads dug before them; tracks through the ground left over; the river in its bed.
 * Where a line comes over a cut or the river it goes by a bridge (a track fords the river).
 */
import type { LandCrossing, LandPoint, LandWay } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { LAND } from '../../data/land.ts'
import { distance, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellX, cellY } from '../../ids.ts'
import { hash, noise } from '../ground.ts'
import { outOfCuts, point, type Cuts } from './cuts.ts'
import { inside, pairKey, SIDES, type Site } from './site.ts'
import { fromSegment, onto, route, smooth, TILE, type Tiles } from './route.ts'

const { sqrt, min, max } = Math
const metresOf = (at: readonly Vec2[]): number => at.reduce((s, q, i) => (i === 0 ? 0 : s + distance(at[i - 1]!, q)), 0)
const cellBox = (c: number, m: number): Bounds => ({ min: { x: cellX(c as SiteCell) * m, z: cellY(c as SiteCell) * m }, max: { x: (cellX(c as SiteCell) + 1) * m, z: (cellY(c as SiteCell) + 1) * m } })

/** Cells joined to their neighbours, and the chains they make between the cells where more or fewer than two meet. */
class Net {
  readonly joins = new Map<number, Set<number>>()
  constructor(cells: Iterable<number>, joined: (a: number, b: number) => boolean) {
    for (const c of cells) this.joins.set(c, new Set())
    for (const c of this.joins.keys()) for (const { out } of SIDES) {
      const n = cellAt(cellX(c as SiteCell) + out.x, cellY(c as SiteCell) + out.z)
      if (n !== null && this.joins.has(n) && joined(c, n)) this.joins.get(c)!.add(n)
    }
  }
  cut(a: number, b: number): void {
    this.joins.get(a)?.delete(b)
    this.joins.get(b)?.delete(a)
  }
  has(a: number, b: number): boolean {
    return this.joins.get(a)?.has(b) ?? false
  }
  /** Every square of four cells joined all round loses one of its sides, the one `keeps` least: what is joined stays joined. */
  thin(keeps: (a: number, b: number) => number): void {
    for (const c of [...this.joins.keys()].sort((a, b) => a - b)) {
      const [x, y] = [cellX(c as SiteCell), cellY(c as SiteCell)]
      const [e, s, d] = [cellAt(x + 1, y), cellAt(x, y + 1), cellAt(x + 1, y + 1)]
      if (e === null || s === null || d === null) continue
      const sides = [[c, e], [c, s], [e, d], [s, d]] as const
      if (!sides.every(([a, b]) => this.has(a, b))) continue
      const least = sides.reduce((a, b) => (keeps(b[0], b[1]) < keeps(a[0], a[1]) ? b : a))
      this.cut(least[0], least[1])
    }
  }
  chains(ends: (c: number) => boolean): number[][] {
    const out: number[][] = []
    const used = new Set<number>()
    const isEnd = (c: number): boolean => this.joins.get(c)!.size !== 2 || ends(c)
    const follow = (from: number, to: number): void => {
      if (used.has(pairKey(from, to))) return
      const chain = [from, to]
      used.add(pairKey(from, to))
      while (!isEnd(chain[chain.length - 1]!) && chain[chain.length - 1] !== from) {
        const at = chain[chain.length - 1]!
        const next = [...this.joins.get(at)!].find((n) => n !== chain[chain.length - 2])
        if (next === undefined || used.has(pairKey(at, next))) break
        used.add(pairKey(at, next))
        chain.push(next)
      }
      out.push(chain)
    }
    const cells = [...this.joins.keys()].sort((a, b) => a - b)
    for (const c of cells) if (isEnd(c)) for (const n of [...this.joins.get(c)!].sort((a, b) => a - b)) follow(c, n)
    // A ring with no end on it.
    for (const c of cells) for (const n of [...this.joins.get(c)!].sort((a, b) => a - b)) follow(c, n)
    return out
  }
}

// ---------------------------------------------------------------- the river

export function streamsOf(site: Site): LandWay[] {
  const { m } = site
  const water = new Set<number>()
  site.use.forEach((u, c) => { if (u === 'water') water.add(c) })
  // A walk or a strip of ground laid over the river: it runs on under it.
  const over: number[] = []
  site.use.forEach((u, c) => {
    if (u === 'water' || u === 'pen' || u === 'building' || u === 'kept') return
    const wet = (dx: number, dz: number): boolean => {
      const n = cellAt(cellX(c as SiteCell) + dx, cellY(c as SiteCell) + dz)
      return n !== null && water.has(n)
    }
    if ((wet(1, 0) && wet(-1, 0)) || (wet(0, 1) && wet(0, -1))) over.push(c)
  })
  for (const c of over) water.add(c)
  const net = new Net(water, () => true)
  net.thin((a, b) => hash(a, b))
  const at = (c: number): Vec2 => ({ x: (cellX(c as SiteCell) + 0.5) * m + (hash(c, 11) - 0.5) * 8, z: (cellY(c as SiteCell) + 0.5) * m + (hash(c, 12) - 0.5) * 8 })
  const bed = (p: Vec2): LandPoint => point(p, LAND.streamBed)
  return net.chains(() => false).map((chain, i): LandWay => {
    const points = chain.map(at)
    // At the site's edge it runs out of the park.
    const ends: readonly (readonly [number, number])[] = [[0, 1], [chain.length - 1, chain.length - 2]]
    for (const [e, n] of ends) {
      const c = chain[e]!
      if (net.joins.get(c)!.size !== 1) continue
      const side = SIDES.find(({ out }) => cellAt(cellX(c as SiteCell) + out.x, cellY(c as SiteCell) + out.z) === null)
      if (side === undefined) continue
      const p = points[e]!
      const edge = { x: side.out.x === 0 ? p.x : side.out.x < 0 ? site.bounds.min.x : site.bounds.max.x, z: side.out.z === 0 ? p.z : side.out.z < 0 ? site.bounds.min.z : site.bounds.max.z }
      if (e < n) points.unshift(edge)
      else points.push(edge)
    }
    return { id: `stream:${i}`, kind: 'stream', half: LAND.streamHalf, at: smooth(points, 0, 2).map(bed) }
  })
}

// ---------------------------------------------------------------- walks and roads

/** A place in a cell for a line to come to: as clear as the cell has, and a little off its middle. */
function anchorIn(site: Site, tiles: Tiles, cuts: Cuts, c: number): Vec2 {
  const box = cellBox(c, site.m)
  if (site.use[c] === 'square') {
    // Before a station's door, which looks south; and before whatever else stands in the middle of its cell.
    return { x: (box.min.x + box.max.x) / 2, z: box.max.z - 4 }
  }
  let best = { at: { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }, score: -Infinity }
  tiles.over(box, -2.5, (k, p) => {
    const cut = min(4, outOfCuts(cuts, p))
    const score = min(7, tiles.clear[k]!) + (cut < 3 ? 2 * (cut - 3) : 0) - (tiles.laid[k]! > 1 ? 5 : 0) + 4 * hash(Math.round(p.x), Math.round(p.z) + c)
    if (score > best.score) best = { at: p, score }
  })
  return best.at
}

export interface Paths {
  readonly ways: LandWay[]
  readonly crossings: LandCrossing[]
}

export function layWalks(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[]): Paths {
  const paved = new Set<number>()
  site.use.forEach((u, c) => { if (u === 'walk' || u === 'road' || u === 'square') paved.add(c) })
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
    const kind = chain.filter((c) => site.use[c] === 'walk').length * 2 >= chain.length ? 'walk' : 'drive'
    const half = LAND.half[kind]
    const [a, b] = [at(chain[0]!), at(chain[chain.length - 1]!)]
    const G = { room: half + 3.5, wander: 1.5, salt: i, within }
    const found = route(tiles, a, [b], { ...G, keep: half + 0.6 }) ?? route(tiles, a, [b], { ...G, keep: 0.8 })
    if (found === null) return
    lay(out, cuts, streams, { id: `${kind}:${i}`, kind, half }, smooth(found, 1.2))
  })
  for (const w of out.ways) tiles.line(w.at, w.half + 1, LAND.price.walk)
  return out
}

/** A walk from each opening in the wall of ground something else lays to the nearest of the park's own. */
export function layDoors(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[], walks: Paths): void {
  site.doors.forEach((d, i) => {
    const from = { x: d.at.x + d.out.x * 1.2, z: d.at.z + d.out.z * 1.2 }
    if (!(from.x > 2 && from.z > 2 && from.x < site.bounds.max.x - 2 && from.z < site.bounds.max.z - 2) || site.kept.some((b) => inside(b, from))) return
    const goals = walks.ways.flatMap((w) => resampled(w.at.map(([x, z]) => ({ x, z })), 2).filter((p) => distance(p, from) < 70 && outOfCuts(cuts, p) > 1))
    const found = route(tiles, from, goals, { keep: 0.6, room: LAND.half.drive + 1.5, wander: 0.8, salt: i, most: 160 })
    if (found !== null && metresOf(found) > 2) lay(walks, cuts, streams, { id: `walk:door:${i}`, kind: 'walk', half: LAND.half.drive }, smooth(found, 1.2))
  })
}

/** The way with its bridges: wherever it comes over a cut or the river it goes straight over, on planks. */
function lay(out: Paths, cuts: Cuts, streams: readonly LandWay[], of: Pick<LandWay, 'id' | 'kind' | 'half'>, points: readonly Vec2[]): void {
  const line = resampled(points, 0.5)
  const ford = of.kind === 'track'
  const wet = (p: Vec2): number => {
    let d = Infinity
    for (const s of streams) for (let i = 0; i + 1 < s.at.length; i++) d = min(d, fromSegment(s.at[i]!, s.at[i + 1]!, p) - s.half + (s.at[i]![2] + 0.45) / LAND.streamSlope)
    return d
  }
  const wide = min(of.half, ford ? 1.05 : 1.75)
  // Across the whole width of its planks: one that goes over askew begins where both its corners stand on the bank.
  const gap = line.map((p, i) => {
    const [a, b] = [line[max(0, i - 1)]!, line[min(line.length - 1, i + 1)]!]
    const l = max(1e-6, distance(a, b))
    const n = { x: (-(b.z - a.z) / l) * wide, z: ((b.x - a.x) / l) * wide }
    // Where a ramp has come up to the ground there is nothing to go over.
    const cutAt = (q: Vec2): number => { const d = outOfCuts(cuts, q); return d < 1 && floorAt(cuts, q) > -LAND.stepUp ? 1 : d }
    const cut = min(cutAt(p), cutAt({ x: p.x + n.x, z: p.z + n.z }), cutAt({ x: p.x - n.x, z: p.z - n.z }))
    return { cut: cut - 0.25, wet: ford ? Infinity : wet(p) }
  })
  const over = gap.map((g) => min(g.cut, g.wet) < 0)
  // Spans of it over nothing, near ones taken together.
  const spans: [number, number][] = []
  over.forEach((o, i) => {
    if (!o) return
    const last = spans[spans.length - 1]
    if (last !== undefined && i - last[1] <= 5) last[1] = i
    else spans.push([i, i])
  })
  const kept: Vec2[] = []
  let from = 0
  spans.forEach(([a, b], n) => {
    const [i, j] = [max(0, a - 2), min(line.length - 1, b + 2)]
    if (i === 0 && a === 0 && j === line.length - 1) return
    kept.push(...line.slice(from, i + 1), line[j]!)
    from = j + 1
    const low = Math.min(...line.slice(a, b + 1).map((p, k) => (gap[a + k]!.cut < 0 ? floorAt(cuts, p) : LAND.streamBed)))
    if (distance(line[i]!, line[j]!) > 1) out.crossings.push({ id: `${of.id}:${n}`, kind: 'deck', a: line[i]!, b: line[j]!, half: wide, upper: 0, lower: low })
  })
  kept.push(...line.slice(from))
  const at = [...thin(kept, out.crossings.filter((c) => c.id.startsWith(`${of.id}:`)))].map((p) => point(p, 0))
  if (at.length > 1) out.ways.push({ ...of, at })
}

/** Points about every five metres, and both ends of every bridge. */
function thin(points: readonly Vec2[], decks: readonly LandCrossing[]): Vec2[] {
  const out: Vec2[] = [points[0]!]
  const isEnd = (p: Vec2): boolean => decks.some((d) => distance(d.a, p) < 1e-6 || distance(d.b, p) < 1e-6)
  let went = 0
  for (let i = 1; i < points.length; i++) {
    went += distance(points[i - 1]!, points[i]!)
    if (went >= 5 || i === points.length - 1 || isEnd(points[i]!)) {
      out.push(points[i]!)
      went = 0
    }
  }
  return out
}

/** How deep the cut under a point is. */
function floorAt(cuts: Cuts, p: Vec2): number {
  let low = -LAND.cutMetres
  let best = Infinity
  for (const q of cuts.pits) {
    const d = max(q.box.min.x - p.x, p.x - q.box.max.x, q.box.min.z - p.z, p.z - q.box.max.z)
    if (d < best) [best, low] = [d, q.y]
  }
  for (const w of cuts.ways) {
    const n = onto(w.at, p)
    if (n.d - w.half < best) [best, low] = [n.d - w.half, n.at[2]]
  }
  return low
}

export function resampled(points: readonly Vec2[], every: number): Vec2[] {
  const out: Vec2[] = [points[0]!]
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b] = [points[i]!, points[i + 1]!]
    const n = max(1, Math.round(distance(a, b) / every))
    for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n })
  }
  return out
}

// ---------------------------------------------------------------- tracks

/**
 * Tracks through the ground left over between the pens and the walks: from cell to cell, so nowhere is far from one, a
 * branching net with a few rings in it, coming out on the walks every so often. A fence is gone through only where it is open.
 */
export function layTracks(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[], walks: Paths): Paths {
  const { m } = site
  const left = new Set<number>()
  site.use.forEach((u, c) => {
    if (u !== 'open' && u !== 'forest' && u !== 'water') return
    const box = cellBox(c, m)
    let room = 0
    tiles.over(box, -3, (k, p) => { if (tiles.clear[k]! > 1.5 && outOfCuts(cuts, p) > 2.5) room++ })
    if (room >= 14) left.add(c)
  })
  const spot = new Map<number, Vec2>()
  const at = (c: number): Vec2 => {
    let p = spot.get(c)
    if (p === undefined) spot.set(c, (p = anchorIn(site, tiles, cuts, c)))
    return p
  }
  const cellOf = (p: Vec2): number | null => cellAt(Math.floor(p.x / m), Math.floor(p.z / m))
  const going = (cells: readonly number[], salt: number) => ({
    keep: LAND.half.track + 0.3, room: LAND.half.track + 2, wander: 1.4, salt,
    within: (_: number, p: Vec2): boolean => {
      const c = cellOf(p)
      return c !== null && cells.includes(c)
    },
  })
  const raw = new Map<number, Vec2[]>()
  const group = new Map<number, number>([...left].map((c) => [c, c]))
  const root = (c: number): number => {
    let r = c
    while (group.get(r) !== r) r = group.get(r)!
    group.set(c, r)
    return r
  }
  const pairs = [...left].flatMap((c) => [cellAt(cellX(c as SiteCell) + 1, cellY(c as SiteCell)), cellAt(cellX(c as SiteCell), cellY(c as SiteCell) + 1)].flatMap((n) => (n !== null && left.has(n) && !(site.use[n] === 'water' && site.use[c] === 'water') ? [[c, n as number] as const] : [])))
    .sort((p, q) => hash(p[0], p[1]) - hash(q[0], q[1]) || p[0] - q[0])
  for (const [a, b] of pairs) {
    const apart = root(a) !== root(b)
    if (!apart && hash(a + 7, b) > LAND.tracks.rings) continue
    const found = route(tiles, at(a), [at(b)], { ...going([a, b], a), most: 130 })
    if (found === null) continue
    raw.set(pairKey(a, b), found)
    if (apart) group.set(root(a), root(b))
  }
  const net = new Net(left, (a, b) => raw.has(pairKey(a, b)))
  const out: Paths = { ways: [], crossings: [] }
  net.chains(() => false).forEach((chain, i) => {
    const points = chain.slice(1).flatMap((c, k) => {
      const r = raw.get(pairKey(chain[k]!, c))!
      const way = distance(r[0]!, at(chain[k]!)) < 1e-9 ? r : [...r].reverse()
      return k === 0 ? way : way.slice(1)
    })
    lay(out, cuts, streams, { id: `track:${i}`, kind: 'track', half: LAND.half.track }, smooth(points, 1.2))
  })

  // ---- out onto the walks
  const doors = [...left].flatMap((c) => SIDES.flatMap(({ out: o }) => {
    const n = cellAt(cellX(c as SiteCell) + o.x, cellY(c as SiteCell) + o.z)
    return n !== null && (site.use[n] === 'walk' || site.use[n] === 'road') ? [{ c, n: n as number, w: hash(c + 3, n) }] : []
  })).sort((p, q) => p.w - q.w || p.c - q.c)
  const opened = new Map<number, number>()
  doors.forEach(({ c, n, w }, i) => {
    const g = root(c)
    const had = opened.get(g) ?? 0
    if (had >= 2 && w > LAND.tracks.gaps) return
    const goals = walks.ways.flatMap((x) => resampled(x.at.map(([px, pz]) => ({ x: px, z: pz })), 2).filter((p) => cellOf(p) === n && outOfCuts(cuts, p) > 1))
    const found = route(tiles, at(c), goals, { ...going([c, n], i + 400), most: 90 })
    if (found === null || metresOf(found) < 4) return
    lay(out, cuts, streams, { id: `gap:${i}`, kind: 'track', half: LAND.half.gap }, smooth(found, 1.2))
    opened.set(g, had + 1)
  })
  // ---- through the bank between two walks side by side
  for (const w of out.ways) tiles.line(w.at, w.half + 1, 1.3)
  return out
}

// ---------------------------------------------------------------- their heights

/**
 * Every way over the ground's own roll: the walks go up over it and the tracks lie lower between, all of them level where
 * they meet a cut, the river, a building or a place guests stand.
 */
export function rolled(site: Site, cuts: Cuts, streams: readonly LandWay[], crossings: readonly LandCrossing[], ways: readonly LandWay[], tiles: Tiles): LandWay[] {
  const R = LAND.roll
  const flat = (p: Vec2): number => {
    let d = outOfCuts(cuts, p)
    for (const s of site.spots) d = min(d, distance(s.at, p) - s.radius)
    for (const b of site.pads) d = min(d, max(b.box.min.x - p.x, p.x - b.box.max.x, b.box.min.z - p.z, p.z - b.box.max.z))
    for (const s of streams) for (let i = 0; i + 1 < s.at.length; i++) d = min(d, fromSegment(s.at[i]!, s.at[i + 1]!, p) - 6)
    for (const c of crossings) d = min(d, fromSegment([c.a.x, c.a.z], [c.b.x, c.b.z], p) - 1.5)
    const c = cellAt(Math.floor(p.x / site.m), Math.floor(p.z / site.m))
    if (c !== null && site.use[c] === 'square') d = min(d, 0)
    return min(d, min(tiles.clear[tiles.at(p)]! * 1.2, 14))
  }
  return ways.map((w) => {
    const high = w.kind === 'track' ? R.track : R.walk
    return { ...w, at: w.at.map(([x, z]): LandPoint => {
      const t = max(0, min(1, (flat({ x, z }) - 1.5) / R.over))
      return [x, z, high * t * t * (3 - 2 * t) * max(0, noise(x / R.every + 11, z / R.every + 23) * 1.5 - 0.25)]
    }) }
  })
}



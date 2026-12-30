/**
 * The lines between what the player placed: the guests' walk down the middle of its own squares; tracks through the ground left over; the river in its bed.
 * Where a line comes over a cut or the river it goes by a bridge (a track fords the river).
 */
import type { LandCrossing, LandPoint, LandWay } from '../../../contract/land.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { LAND } from '../../data/land.ts'
import { distance, type Bounds, type Vec2 } from '../../geom/vec2.ts'
import { cellAt, cellCentreWorld, cellX, cellY } from '../../ids.ts'
import { hash, liesBy, noise } from '../ground.ts'
import { outOfCuts, point, type Cuts } from './cuts.ts'
import { Net, resampled, rounded } from './net.ts'
import { inside, pairKey, SIDES, type Site } from './site.ts'
import { fromSegment, onto, route, smooth, type Tiles } from './route.ts'

const { min, max } = Math
const metresOf = (at: readonly Vec2[]): number => at.reduce((s, q, i) => (i === 0 ? 0 : s + distance(at[i - 1]!, q)), 0)
const cellBox = (c: number, m: number): Bounds => ({ min: { x: cellX(c as SiteCell) * m, z: cellY(c as SiteCell) * m }, max: { x: (cellX(c as SiteCell) + 1) * m, z: (cellY(c as SiteCell) + 1) * m } })

// ---------------------------------------------------------------- the river

export function streamsOf(site: Site): LandWay[] {
  const { m } = site
  const water = new Set<number>()
  site.use.forEach((u, c) => { if (u === 'water') water.add(c) })
  for (const c of site.wet) water.add(c)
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
export function anchorIn(site: Site, tiles: Tiles, cuts: Cuts, c: number): Vec2 {
  const box = cellBox(c, site.m)
  // His own walk runs down the middle of its squares, as the day draws it.
  if (site.use[c] === 'walk') {
    const middle = { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }
    let near = { at: middle, d: tiles.clear[tiles.at(middle)]! > 1 && outOfCuts(cuts, middle) > 1 ? 0 : Infinity }
    if (near.d > 0) tiles.over(box, -2.5, (k, p) => { const d = distance(p, middle); if (tiles.clear[k]! > 1 && outOfCuts(cuts, p) > 1 && d < near.d) near = { at: p, d } })
    return near.at
  }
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

/** Which of a square's sides a bit of `LaidByDay.joins` is. */
const JOINS = [1, 4, 8, 2] as const
/** An arm toward a pen ends so far before its fence, metres: behind that its ground goes down. */
const BEFORE_A_PEN = 1.2

/**
 * The guests' walk as the day paves it (R459; assets/looks/brochure/assets/ground.path.ts): straight from the middle of each of its squares to the middle of every other it goes on in, square at its corners, and an arm to the edge
 * toward a house, a pen's front and the foot of a ride's stairs. Nothing is searched for: what stands on it by night stood on it by day, or is an entry of the list (core/convert). Over what is dug and over the river it goes on planks.
 */
export function layWalks(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[]): Paths {
  const lies = (c: number): boolean => !['pen', 'building', 'kept'].includes(site.use[c]!), paved = new Set<number>(site.day.walk.filter(lies)), middle = (c: number): Vec2 => cellCentreWorld(c as SiteCell, site.m)
  const out: Paths = { ways: [], crossings: [] }, walk = { kind: 'walk', half: LAND.half.walk, verge: LAND.verge.walk } as const
  new Net(paved, () => true).chains(() => false).forEach((chain, i) => { const line = chain.map(middle); lay(out, cuts, streams, { id: `walk:${i}`, ...walk }, line, line) })
  site.day.walk.forEach((c, i) => {
    if (!paved.has(c)) return
    const mid = middle(c), joins = site.day.joins[i] ?? 0
    // A square by itself is paved all over.
    if (joins === 0) lay(out, cuts, streams, { id: `walk:alone:${c}`, ...walk, half: site.m / 2 }, [{ x: mid.x - site.m / 2, z: mid.z }, { x: mid.x + site.m / 2, z: mid.z }])
    SIDES.forEach(({ side, out: o }, k) => {
      const n = cellAt(cellX(c) + o.x, cellY(c) + o.z)
      if ((joins & JOINS[k]!) === 0 || (n !== null && paved.has(n))) return
      const long = site.m / 2 - (n !== null && site.use[n] === 'pen' ? BEFORE_A_PEN : 0)
      lay(out, cuts, streams, { id: `walk:${c}:${side}`, ...walk, arm: true }, [mid, { x: mid.x + o.x * long, z: mid.z + o.z * long }])
    })
  })
  for (const w of out.ways) tiles.line(w.at, w.half + 1, LAND.price.walk)
  return out
}

/** Those squares of his lanes that are not sunk, for something of the night's stands on their level: gravel, from edge to edge. */
export function layLevelLanes(site: Site, cuts: Cuts, streams: readonly LandWay[]): Paths {
  const out: Paths = { ways: [], crossings: [] }, half = site.m / 2
  for (const c of site.day.lane) {
    if (site.lanes.has(c) || !['square', 'lane'].includes(site.use[c]!)) continue
    const at = cellCentreWorld(c, site.m), ends = SIDES.filter(({ out: o }) => { const n = cellAt(cellX(c) + o.x, cellY(c) + o.z); return n !== null && site.day.lane.includes(n) }).map(({ out: o }) => { const far = site.lanes.has(cellAt(cellX(c) + o.x, cellY(c) + o.z)!) ? 2 * half : half; return { x: at.x + o.x * far, z: at.z + o.z * far } })
    ends.forEach((e, i) => lay(out, cuts, streams, { id: `drive:${c}:${i}`, kind: 'drive', half: LAND.half.drive }, [at, e]))
  }
  return out
}

/** The longest piece of a line that keeps so far off everything dug: paving over a court's steps shut the pen behind them, and it was raised for it (7 of 1332 zones). */
function offCuts(cuts: Cuts, line: readonly Vec2[], by: number): readonly Vec2[] {
  let best: Vec2[] = [], run: Vec2[] = []
  for (const p of resampled(line, 0.5)) { run = outOfCuts(cuts, p) > by ? [...run, p] : []; if (run.length > best.length) best = run }
  return best
}

/**
 * What of his ways no line goes by, once all lines are laid (`kinds`: of his lanes alone, since his walks lie square by square; of both on a leg begun before): every square of his walks and lanes lies there by night (R445, "the map must match the park"). A lane of one square, the doorstep of a yard, made no line; one that the night's
 * own walk does not reach was taken for open ground; a ring of walk was routed from a square to itself, and a walk stopped short of the gate that stands on it (2026-12-29: 98 of 1332 zones lacked some). Each is paved on the level from
 * its middle to the ways beside it, or, where there are none, toward what it is before.
 */
export function layRest(site: Site, cuts: Cuts, streams: readonly LandWay[], kinds: readonly ('walk' | 'drive')[], laid: Paths): Paths {
  const out: Paths = { ways: [], crossings: [] }, his = { walk: new Set<number>(site.day.walk), drive: new Set<number>(site.day.lane.filter((c) => !site.day.walk.includes(c))) }
  const lies = (kind: 'walk' | 'drive', at: Vec2, c: number): boolean => liesBy(laid, kind, at) || ((kind === 'drive' || site.day.lane.includes(c as SiteCell)) && liesBy(laid, 'road', at))
  for (const kind of kinds) {
    const lacks = new Set([...his[kind]].filter((c) => !['pen', 'building', 'kept'].includes(site.use[c]!) && !lies(kind, cellCentreWorld(c as SiteCell, site.m), c)))
    for (const c of lacks) {
      const at = cellCentreWorld(c as SiteCell, site.m), beside = SIDES.map(({ out: o }) => ({ o, n: cellAt(cellX(c as SiteCell) + o.x, cellY(c as SiteCell) + o.z) as number | null }))
      const to = (o: Vec2, metres: number): Vec2 => ({ x: at.x + o.x * metres, z: at.z + o.z * metres })
      // To the middle of its side, where the next begins that lacked one too; else on to the line that goes by the next.
      const ends = beside.flatMap(({ o, n }): Vec2[][] => {
        if (n === null || !(his.walk.has(n) || his.drive.has(n))) return []
        const side = to(o, site.m / 2), mid = to(o, site.m), line = lacks.has(n) ? undefined : laid.ways.filter((w) => w.kind === 'walk' || w.kind === 'drive').map((w) => onto(w.at, mid)).reduce<ReturnType<typeof onto> | undefined>((a, b) => (a === undefined || b.d < a.d ? b : a), undefined)
        return [line === undefined || line.d > LAND.bends ? [at, side] : [at, side, { x: line.at[0], z: line.at[1] }]]
      })
      // A doorstep lies before its house. Where the square is the ground before a pen's gate as well, the steps out of that pen's court come up in its middle.
      const before = beside.find(({ n }) => n !== null && ['building', 'kept', 'square'].includes(site.use[n]!)) ?? beside.find(({ n }) => n !== null && site.use[n] === 'pen') ?? beside[0]!
      const half = LAND.half[kind], verge = kind === 'walk' ? { verge: LAND.verge.walk } : {}
      ;(ends.length > 0 ? ends : [[at, to(before.o, site.m / 2)]]).map((line) => (kind === 'walk' ? line : offCuts(cuts, line, half + 0.3))).forEach((line, i) => { if (line.length > 1) lay(out, cuts, streams, { id: `${kind}:rest:${c}:${i}`, kind, half, ...verge, rest: true }, line) })
    }
  }
  return out
}

/** The riders' trail where the player drew it, trodden earth as by day. */
export function layRide(site: Site, cuts: Cuts, streams: readonly LandWay[]): Paths {
  const out: Paths = { ways: [], crossings: [] }
  if (site.day.ride.length > 1) lay(out, cuts, streams, { id: 'ride:0', kind: 'track', half: LAND.ride.half, verge: LAND.verge.ride - LAND.ride.half }, rounded(site.day.ride, 11))
  return out
}

/** The ground kept open from each opening in the wall of ground something else lays to the nearest of the park's own walks: no paving, for by day there is none. */
export function layDoors(site: Site, tiles: Tiles, cuts: Cuts, streams: readonly LandWay[], walks: Paths): void {
  site.doors.forEach((d, i) => {
    const from = { x: d.at.x + d.out.x * 1.2, z: d.at.z + d.out.z * 1.2 }
    if (!(from.x > 2 && from.z > 2 && from.x < site.bounds.max.x - 2 && from.z < site.bounds.max.z - 2) || site.kept.some((b) => inside(b, from))) return
    const goals = walks.ways.flatMap((w) => resampled(w.at.map(([x, z]) => ({ x, z })), 2).filter((p) => distance(p, from) < 70 && outOfCuts(cuts, p) > 1))
    const found = route(tiles, from, goals, { keep: 0.6, room: LAND.half.drive + 1.5, wander: 0.8, salt: i, most: 160 })
    if (found !== null && metresOf(found) > 2) lay(walks, cuts, streams, { id: `track:door:${i}`, kind: 'track', half: LAND.half.drive, bare: true }, smooth(found, 1.2))
  })
}

/**
 * Where a bridge over all of `line` from its one end to its other goes on another way: nowhere, while its straight line lies near enough to the way it carries, or else at the bend farthest from that, and so on. It stays on the squares
 * of its way then, and goes through nothing that stands beside them (island 42's barns, 2026-12-28).
 */
export function bends(line: readonly Vec2[], i: number, j: number): number[] {
  let far = 0, at = i
  for (let k = i + 1; k < j; k++) { const d = fromSegment([line[i]!.x, line[i]!.z], [line[j]!.x, line[j]!.z], line[k]!); if (d > far) [far, at] = [d, k] }
  return far <= LAND.bridgeStrays ? [j] : [...bends(line, i, at), ...bends(line, at, j)]
}

/** The way with its bridges: wherever it comes over a cut or the river it goes straight over, on planks; a bridge that bends is several, end to end. `corners`: points of it that it goes through and does not cut. */
export function lay(out: Paths, cuts: Cuts, streams: readonly LandWay[], of: Omit<LandWay, 'at'>, points: readonly Vec2[], corners: readonly Vec2[] = []): void {
  const line = resampled(points, 0.5)
  const ford = of.bare === true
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
    const turns = [i, ...bends(line, i, j)]
    kept.push(...line.slice(from, i + 1), ...turns.slice(1).map((k) => line[k]!))
    from = j + 1
    const low = Math.min(...line.slice(a, b + 1).map((p, k) => (gap[a + k]!.cut < 0 ? floorAt(cuts, p) : LAND.streamBed)))
    turns.slice(1).forEach((q, k) => {
      const a = line[turns[k]!]!, b = line[q]!, l = distance(a, b), u = { x: (b.x - a.x) / l, z: (b.z - a.z) / l }
      // Where two meet each goes on so far that their outer rails do.
      const past = (o: number | undefined, end: Vec2): number => { if (o === undefined) return 0; const p = line[o]!, m = distance(p, end), d = { x: (p.x - end.x) / m, z: (p.z - end.z) / m }; return (wide * Math.abs(d.x * u.z - d.z * u.x)) / (1 + Math.abs(d.x * u.x + d.z * u.z)) }
      const [back, on] = [past(k === 0 ? undefined : turns[k - 1], a), past(turns[k + 2], b)]
      if (l > 1) out.crossings.push({ id: `${of.id}:${n}${k === 0 ? '' : `:${k}`}`, a: { x: a.x - u.x * back, z: a.z - u.z * back }, b: { x: b.x + u.x * on, z: b.z + u.z * on }, half: wide, upper: 0, lower: low })
    })
  })
  kept.push(...line.slice(from))
  const at = [...thin(kept, out.crossings.filter((c) => c.id.startsWith(`${of.id}:`)), corners)].map((p) => point(p, 0))
  if (at.length > 1) out.ways.push({ ...of, at })
}

/** Points about every five metres, both ends of every bridge, and every corner it is to keep. */
function thin(points: readonly Vec2[], decks: readonly LandCrossing[], corners: readonly Vec2[]): Vec2[] {
  const out: Vec2[] = [points[0]!]
  const isEnd = (p: Vec2): boolean => decks.some((d) => distance(d.a, p) < 1e-6 || distance(d.b, p) < 1e-6) || corners.some((c) => distance(c, p) < 1e-6)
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
    lay(out, cuts, streams, { id: `track:${i}`, kind: 'track', half: LAND.half.track, bare: true }, smooth(points, 1.2))
  })

  // ---- out onto the walks
  const doors = [...left].flatMap((c) => SIDES.flatMap(({ out: o }) => {
    const n = cellAt(cellX(c as SiteCell) + o.x, cellY(c as SiteCell) + o.z)
    return n !== null && site.use[n] === 'walk' ? [{ c, n: n as number, w: hash(c + 3, n) }] : []
  })).sort((p, q) => p.w - q.w || p.c - q.c)
  const opened = new Map<number, number>()
  doors.forEach(({ c, n, w }, i) => {
    const g = root(c)
    const had = opened.get(g) ?? 0
    if (had >= 2 && w > LAND.tracks.gaps) return
    const goals = walks.ways.flatMap((x) => resampled(x.at.map(([px, pz]) => ({ x: px, z: pz })), 2).filter((p) => cellOf(p) === n && outOfCuts(cuts, p) > 1))
    const found = route(tiles, at(c), goals, { ...going([c, n], i + 400), most: 90 })
    if (found === null || metresOf(found) < 4) return
    lay(out, cuts, streams, { id: `gap:${i}`, kind: 'track', half: LAND.half.gap, bare: true }, smooth(found, 1.2))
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



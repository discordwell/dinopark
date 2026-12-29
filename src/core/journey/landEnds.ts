/**
 * R386: where the land beside a road of the night ends (playtest far-7, 2447 to 2492: "90 s of black empty mud without one thing on it, no rock, no tree, no road"). Till 2026-12-26 it went on to the edges of the
 * ground, up to two hundred metres off every road, and past ninety of them nothing stood on it. Now it ends some fifty to seventy metres off, where one sees it end: at rock over anybody's head,
 * at the reserve's own wire, at water that is over his head three steps out; by whose country it is. Between two arms that the printed map runs together as one road (paper/onIsle.ts `crosses`)
 * a wall of rock stands, so that nobody crosses where his paper cannot follow. From the road's lie alone. Pure.
 */
import type { LandCharacter, LandRun, LandWay } from '../../contract/land.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { AS_PRINTED } from '../data/journey.ts'
import { LAND } from '../data/land.ts'
import { LAND_ENDS as E } from '../data/wild.ts'
import { add, distance, forward, right, scale, sub, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { noise } from '../land/ground.ts'
import { crosses } from '../paper/onIsle.ts'
import type { Kept } from './roadLand.ts'
import { ROAD_GROUND, type Lies } from './roadLies.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'
import { wayBetween } from './place.ts'

export type EndKind = 'crag' | 'wire' | 'deep'
export interface LandEnds {
  /** How far inside the land's end a place lies, metres, about; less than nothing past it. */
  inside(p: Vec2): number
  readonly runs: readonly LandRun[]
  /** The water the land ends at. */
  readonly lakes: readonly LandWay[]
}

const { min, max } = ROAD_GROUND, G = E.grid, B = AS_PRINTED.stubs
const COLS = Math.round((max.x - min.x) / G) + 1, ROWS = Math.round((max.z - min.z) / G) + 1

/** How far off each arm every corner of a grid over the ground is, `FAR` where farther than anything asks. */
const FAR = 120
function offArms(lines: readonly (readonly Vec2[])[]): readonly Float64Array[] {
  return lines.map((line) => {
    const off = new Float64Array(COLS * ROWS).fill(FAR * FAR)
    for (let s = 0; s + 1 < line.length; s++) {
      const [a, b] = [line[s]!, line[s + 1]!], ab = sub(b, a), l2 = Math.max(1e-9, ab.x * ab.x + ab.z * ab.z), by = E.off + E.more + 24
      const [i0, i1] = [Math.max(0, Math.floor((Math.min(a.x, b.x) - by - min.x) / G)), Math.min(COLS - 1, Math.ceil((Math.max(a.x, b.x) + by - min.x) / G))]
      const [j0, j1] = [Math.max(0, Math.floor((Math.min(a.z, b.z) - by - min.z) / G)), Math.min(ROWS - 1, Math.ceil((Math.max(a.z, b.z) + by - min.z) / G))]
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = min.x + i * G - a.x, pz = min.z + j * G - a.z, t = Math.max(0, Math.min(1, (px * ab.x + pz * ab.z) / l2)), d = exact.square(px - ab.x * t) + exact.square(pz - ab.z * t), k = j * COLS + i
        if (d < off[k]!) off[k] = d
      }
    }
    return off.map((d) => Math.sqrt(d))
  })
}

/** An arm from where the road parts on. */
const pastFork = (line: readonly Vec2[], fork: Vec2): readonly Vec2[] => { const s = offLine(line, fork).along; let m = 0, i = 0; while (i + 1 < line.length && m + distance(line[i]!, line[i + 1]!) <= s) { m += distance(line[i]!, line[i + 1]!); i++ } return line.slice(i) }

/** How far inside the land's end each corner of the grid is. */
function field(spec: RoadSpec, lies: Lies, keeps: readonly Kept[]): Float64Array {
  const off = offArms(lies.lines), ways = spec.to.map((to) => wayBetween(spec, to)), out = new Float64Array(COLS * ROWS), arms = lies.lines.length
  // Past the fork each arm by itself, and the trunk: before the fork the arms are one line, as far from any place as each other, and the wall between them stood along both sides of it (2026-12-26).
  const parts = lies.fork === null ? [] : offArms(lies.lines.map((l) => pastFork(l, lies.fork!))), trunk = lies.fork === null ? null : offArms([lies.lines[0]!.slice(0, lies.lines[0]!.length - pastFork(lies.lines[0]!, lies.fork).length + 1)])[0]!
  const shut = lies.lines.flatMap((_, i) => lies.lines.flatMap((_, k) => (k > i && !crosses(ways, i, k) ? [[i, k] as const] : [])))
  // So much land the road he is on keeps beside one that is shut: as anywhere, but right by its end, where that is nearer.
  const ends = lies.stubs.map((s) => Math.min(B.leaves, Math.min(...lies.lines.map((l) => offLine(l, add(s.at, scale(s.out, s.far))).d)) - 3))
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const k = j * COLS + i, p = { x: min.x + i * G, z: min.z + j * G }
    let d = -FAR
    // Farther here and nearer there, so that no end of it runs along beside the road like a ditch.
    const reach = E.off + E.more * (2 * noise(p.x / E.every, p.z / E.every) - 1)
    for (let a = 0; a < arms; a++) d = Math.max(d, reach - off[a]![k]!)
    for (const q of keeps) d = Math.max(d, q.radius + E.round - distance(q.at, p))
    for (const [a, b] of shut) {
      const [u, v] = [parts[a]![k]!, parts[b]![k]!], near = Math.min(u, v)
      if (near > E.wall.from && near < trunk![k]! * 0.8 && parts.every((o, c) => c === a || c === b || o[k]! > near)) d = Math.min(d, Math.max(Math.abs(u - v) / 2 - E.wall.half, E.wall.from - near))
    }
    // R437: over a road that is shut it ends where that is, and from there goes back to either side, so that nobody walks round what shuts it; nowhere so near the road he is on, and no farther behind than one sees the road go on (it had no end there, and cut into the land by another arm 118 m away).
    lies.stubs.forEach((s, n) => { const q = sub(p, s.at), into = q.x * s.out.x + q.z * s.out.z, aside = Math.abs(q.z * s.out.x - q.x * s.out.z); if (into > 6 && aside < 60) d = Math.min(d, Math.max(s.far + Math.max(0, aside - B.across) * B.comesIn - into, into - s.far - B.behind, (aside < B.wire ? ends[n]! : B.leaves) - Math.min(...off.map((o) => o[k]!)))) })
    // Within its ground; and at a gate no farther than the gate, but for the way through it and round its wings.
    d = Math.min(d, p.x - min.x - E.edge, max.x - E.edge - p.x, p.z - min.z - E.edge, max.z - E.edge - p.z)
    let open = -FAR
    for (const e of lies.ends) {
      const f = forward(e.yaw), r = right(e.yaw), q = sub(p, e.at), into = q.x * f.x + q.z * f.z, aside = Math.abs(q.x * r.x + q.z * r.z)
      if (aside > E.off + E.more || into > 40) continue
      d = into < 12 && aside < E.gate + 2 ? Math.max(Math.min(d, into), E.gate - aside) : Math.min(d, into)
      if (Math.abs(into) < 12 && aside < E.gate) open = Math.max(open, E.gate - aside)
    }
    // Two gates by one another, one a little behind the other: the land's end at the second had closed the first again (island 598 of squares, day 22, the stables' gate; 2026-12-29).
    d = Math.max(d, open)
    out[k] = d
  }
  // Land that hangs together with no road is none of it: a pocket between three arms had a place in it that nobody could come to.
  const joined = new Uint8Array(COLS * ROWS), next: number[] = []
  const join = (k: number): void => { if (out[k]! > 0 && joined[k] === 0) { joined[k] = 1; next.push(k) } }
  for (let k = 0; k < out.length; k++) if (off.some((o) => o[k]! < G)) join(k)
  for (let at = 0; at < next.length; at++) { const k = next[at]!, i = k % COLS; if (i > 0) join(k - 1); if (i + 1 < COLS) join(k + 1); if (k >= COLS) join(k - COLS); if (k + COLS < out.length) join(k + COLS) }
  for (let k = 0; k < out.length; k++) if (out[k]! > 0 && joined[k] === 0) out[k] = -1
  return out
}

/** A field at any place, between the corners of the grid. */
function over(f: Float64Array, p: Vec2): number {
  const u = Math.max(0, Math.min(COLS - 1.001, (p.x - min.x) / G)), v = Math.max(0, Math.min(ROWS - 1.001, (p.z - min.z) / G)), i = Math.floor(u), j = Math.floor(v), [s, t] = [u - i, v - j], k = j * COLS + i
  return (f[k]! * (1 - s) + f[k + 1]! * s) * (1 - t) + (f[k + COLS]! * (1 - s) + f[k + COLS + 1]! * s) * t
}

/**
 * How far inside the land's end a place lies while nothing has been set on the land: for whoever sets something there that he is to come to. What is set there widens the land round it, but not over the wall between two arms nor past a road
 * that is shut: a hut twenty metres off both arms stood in the middle of that wall, and nobody came to its door (island 861, 2026-12-29).
 */
export function landBefore(spec: RoadSpec, lies: Lies): LandEnds['inside'] {
  const f = field(spec, lies, [])
  return (p) => over(f, p)
}

/** The lines on which a field is nothing, each closed or from one edge of the grid to another, the land on the right of whoever goes along it. */
function outlines(f: Float64Array): Vec2[][] {
  const at = (i: number, j: number): number => f[j * COLS + i]!, next = new Map<string, string>(), place = new Map<string, Vec2>()
  const key = (i: number, j: number, down: boolean): string => `${i},${j},${down ? 1 : 0}`
  /** Where it crosses the grid's line from a corner to the one right of it, or under it. */
  const cross = (i: number, j: number, down: boolean): Vec2 => { const [a, b] = [at(i, j), down ? at(i, j + 1) : at(i + 1, j)], t = a / (a - b); return { x: min.x + (i + (down ? 0 : t)) * G, z: min.z + (j + (down ? t : 0)) * G } }
  for (let j = 0; j + 1 < ROWS; j++) for (let i = 0; i + 1 < COLS; i++) {
    const [a, b, c, d] = [at(i, j) > 0, at(i + 1, j) > 0, at(i + 1, j + 1) > 0, at(i, j + 1) > 0], sides = [[i, j, false], [i + 1, j, true], [i, j + 1, false], [i, j, true]] as const
    const put = (from: number, to: number): void => { const [s, t] = [from, to].map((n) => { const [x, y, down] = sides[n]!, k = key(x, y, down); place.set(k, cross(x, y, down)); return k }) as [string, string]; next.set(s, t) }
    // By turns round the square: from where the land is left to where it is come into again.
    const crossed = [a !== b, b !== c, c !== d, d !== a], leaves = [a && !b, b && !c, c && !d, d && !a], n = crossed.filter(Boolean).length
    if (n === 0) continue
    for (let s = 0; s < 4; s++) if (leaves[s]!) for (let t = 1; t < 4; t++) { const e = (s + t) % 4; if (crossed[e]! && !leaves[e]!) { put(s, e); break } }
  }
  const out: Vec2[][] = [], into = new Set(next.values())
  const follow = (from: string): Vec2[] => { const line = [place.get(from)!]; for (let k = next.get(from), was = from; k !== undefined; was = k, k = next.get(k)) { next.delete(was); line.push(place.get(k)!) } return line }
  for (const k of [...next.keys()]) if (next.has(k) && !into.has(k)) out.push(follow(k))
  for (const k of [...next.keys()]) if (next.has(k)) out.push(follow(k))
  return out
}

/** A line with its corners off, in even steps. */
function eased(line: readonly Vec2[], every: number): Vec2[] {
  const closed = distance(line[0]!, line[line.length - 1]!) < 1e-6, n = line.length - 1
  const soft = line.map((p, i) => { if (!closed && (i === 0 || i === n)) return p; const [a, b] = [line[i === 0 ? n - 1 : i - 1]!, line[i === n ? 1 : i + 1]!]; return { x: p.x / 2 + (a.x + b.x) / 4, z: p.z / 2 + (a.z + b.z) / 4 } })
  const long = metresOf(soft), k = Math.max(1, Math.round(long / every))
  return Array.from({ length: k + 1 }, (_, i) => pointAlong(soft, (long * i) / k).at)
}

export function landEnds(spec: RoadSpec, lies: Lies, keeps: readonly Kept[], characterAt: (p: Vec2) => LandCharacter): LandEnds {
  const f = field(spec, lies, keeps), stands = new Float64Array(COLS * ROWS).fill(FAR)
  // As the grid reckons it, and no farther than what stands there truly is: round the tip of a wall the grid is out by ten metres.
  const inside = (p: Vec2): number => { const d = over(f, p); return d <= 0 ? d : Math.min(d, over(stands, p)) }
  const runs: LandRun[] = [], lakes: LandWay[] = []
  outlines(f).forEach((raw, loop) => {
    // A hole in it a few steps wide is no end of it.
    if (metresOf(raw) < E.hole) return
    const line = eased(raw, E.every_), n = line.length - 1, closed = distance(line[0]!, line[n]!) < 1e-6
    // Water wants room: in the wall between two arms the line where it is deep would lie on the far side of it, on dry land, and hold him there by nothing he could see.
    const roomy = (p: Vec2, i: number): boolean => { const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(n, i + 1)]!], l = Math.max(1e-6, distance(a, b)); return [0.5, 1].every((k) => inside(add(p, scale({ x: (b.z - a.z) / l, z: -(b.x - a.x) / l }, E.lake.out * k))) < -E.wall.half - 1) }
    const kindAt = (p: Vec2, i: number): EndKind => {
      if (lies.ends.some((e) => distance(e.at, p) < E.byGate)) return 'wire'
      if (!roomy(p, i)) return 'crag'
      if (offLine(lies.river, p).d < E.byRiver) return 'deep'
      const deck = E.of[characterAt(p)], pick = noise(i / 9 + loop * 17.3, spec.seed % 97) * 0.999
      let left = pick
      for (const [kind, share] of deck) { left -= share; if (left <= 0) return kind }
      return deck[0]![0]
    }
    const kinds = line.slice(0, n).map((p, i) => kindAt(p, i))
    // No length of one kind is so short that it is only a patch in another's.
    for (let i = 0; i < n;) { let j = i; while (j < n && kinds[j] === kinds[i]) j++; if ((j - i) * E.every_ < E.least && i > 0) kinds.fill(kinds[i - 1]!, i, j); i = j }
    // R437: but over a road that is shut it is wire, and one sees the road go on behind it.
    const shut = lies.stubs.map((s) => add(s.at, scale(s.out, s.far))), torn = (a: Vec2, b: Vec2): boolean => shut.some((end) => distance({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, end) < B.torn)
    line.slice(0, n).forEach((p, i) => { if (shut.some((end) => distance(p, end) < B.wire)) kinds[i] = 'wire' })
    for (let i = 0; i < n;) {
      let j = i
      while (j < n && kinds[j] === kinds[i]) j++
      const kind = kinds[i]!, part = line.slice(i, j + 1), id = `end:${loop}:${i}`
      if (kind !== 'deep') part.slice(1).forEach((b, k) => runs.push({ ...E.stand(kind, `${id}:${k}`, part[k]!, b, noise(b.x / 7, b.z / 7)), ...(torn(part[k]!, b) ? { torn: true as const } : {}) }))
      else {
        // Out from the land's end to where the water is deep, and along it there; a spur of rock closes each end of it. 614 (day-6, 12299 to 12308: "a huge flat dark-green wall without any drawing on it in the river, which I
        // walked into"): he wades at the back of the one at its far end, so each has a face to both sides.
        const outward = (k: number, by: number): Vec2 => { const [a, b] = [part[Math.max(0, k - 2)]!, part[Math.min(part.length - 1, k + 2)]!], l = Math.max(1e-6, distance(a, b)); return add(part[k]!, scale({ x: (b.z - a.z) / l, z: -(b.x - a.x) / l }, by)) }
        const deep = part.map((_, k) => outward(k, E.lake.deep))
        deep.slice(1).forEach((b, k) => runs.push(E.stand('deep', `${id}:${k}`, deep[k]!, b, 0)))
        for (const [k, of] of [[0, 'a'], [part.length - 1, 'b']] as const) if (!(closed && j - i === n)) for (let m = 0, all = Math.max(1, Math.round(E.lake.deep / 4)); m < all; m++) runs.push({ ...E.stand('crag', `${id}:${of}${m}`, outward(k, (E.lake.deep * m) / all), outward(k, (E.lake.deep * (m + 1)) / all), noise(k + m, i)), both: true })
        const bed = part.map((_, k) => outward(k, E.lake.out)).filter((_, k) => k % 2 === 0 || k === part.length - 1)
        lakes.push({ id: `stream:shore:${loop}:${i}`, kind: 'stream', half: E.lake.half, deep: E.lake.falls, at: bed.map((p) => [p.x, p.z, LAND.streamBed] as const) })
      }
      i = j
    }
  })
  for (const { kind, a, b } of runs) if (kind !== 'deep') {
    const ab = sub(b, a), l2 = Math.max(1e-9, ab.x * ab.x + ab.z * ab.z), by = E.true_
    for (let j = Math.max(0, Math.floor((Math.min(a.z, b.z) - by - min.z) / G)); j <= Math.min(ROWS - 1, Math.ceil((Math.max(a.z, b.z) + by - min.z) / G)); j++) for (let i = Math.max(0, Math.floor((Math.min(a.x, b.x) - by - min.x) / G)); i <= Math.min(COLS - 1, Math.ceil((Math.max(a.x, b.x) + by - min.x) / G)); i++) {
      const px = min.x + i * G - a.x, pz = min.z + j * G - a.z, t = Math.max(0, Math.min(1, (px * ab.x + pz * ab.z) / l2)), k = j * COLS + i
      stands[k] = Math.min(stands[k]!, exact.hypot2(px - ab.x * t, pz - ab.z * t))
    }
  }
  return { inside, runs, lakes }
}

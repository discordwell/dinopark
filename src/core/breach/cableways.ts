/**
 * Unit `breach-core`. The player's gondolas as they stand at night (R294; notes/design/round-13/night-uses.md): each from the posts he
 * placed by day (`ParkState.own.lines`), its cable, its stations and its towers, and what of them is solid and what is stood on.
 * How it runs is ride.ts's. Nothing of it moves: a cabin is a number in the night's state, and never a solid.
 */
import type { BreachLevel } from '../../contract/level.ts'
import type { Tick } from '../../contract/ids.ts'
import type { CableLift, CableMast, CableNight, CableStation, Cableway, ChairNight, LiftOf, OwnFloor, OwnLevel, OwnLine, OwnPost, OwnTurn } from '../../contract/ownPark.ts'
import type { ParkState } from '../../contract/park.ts'
import { CHAIR, LIFT } from '../data/chair.ts'
import { CABIN, CABLE } from '../data/ownNight.ts'
import { HEIGHTS } from '../data/ground.ts'
import { LINE } from '../data/gondola.ts'
import { CELL_WORLD_METRES, SITE } from '../data/scale.ts'
import type { Collider, Shape } from '../geom/shapes.ts'
import { add, distance, scale, type Bounds, type Spot, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { groundAt } from '../ground/world.ts'

const C = CABLE
const { gaugeM: G, hangM: HANG } = C
/** The step out of a side, and the one to the right of it seen from outside looking in. */
export const OUT: Readonly<Record<OwnTurn, Vec2>> = { north: { x: 0, z: -1 }, east: { x: 1, z: 0 }, south: { x: 0, z: 1 }, west: { x: -1, z: 0 } }
const TURNS: readonly OwnTurn[] = ['north', 'east', 'south', 'west']
const alongEdge = (t: OwnTurn): Vec2 => (OUT[t].x === 0 ? { x: 1, z: 0 } : { x: 0, z: 1 })
const facingOf = (v: Vec2): number => exact.atan2(v.x, v.z)

// ---------------------------------------------------------------- the cable

interface Hung { readonly at: Vec2; readonly y: number; readonly way: number }

/** The way the cable runs past the post between two others: along the middle of the two ways, so both cables keep their distance (as the day draws it: gondola/cable.ts). */
function wayPast(before: Vec2 | null, at: Vec2, after: Vec2 | null): number {
  const way = (a: Vec2, b: Vec2): Vec2 => { const l = distance(a, b) || 1; return { x: (b.x - a.x) / l, z: (b.z - a.z) / l } }
  const [a, b] = [before && way(before, at), after && way(at, after)]
  const v = a && b ? add(a, b) : (a ?? b ?? { x: 0, z: 1 })
  // Doubling back: across the way it came.
  return exact.hypot2(v.x, v.z) < 0.05 ? facingOf({ x: a!.z, z: -a!.x }) : facingOf(v)
}
const beside = (h: Hung, side: 1 | -1): Vec2 => ({ x: h.at.x + exact.cos(h.way) * G * side, z: h.at.z - exact.sin(h.way) * G * side })
/** One that goes on farther than the longest over a herd is drawn tighter, as by day (frontback/line.ts sagOf). */
const sagOf = (a: Vec2, b: Vec2): number => C.sagM * exact.square(Math.min(distance(a, b), LINE.overHerd * CELL_WORLD_METRES + 2 * G) / (LINE.reach * CELL_WORLD_METRES))

type Point = { x: number; z: number; y: number; m: number }
/** The closed cable round its posts, and the metres along it at which it passes each: out, and home. `dip`: the post a span begins at that hangs lower than the rest, and how far (R402). */
function cableOf(hung: readonly Hung[], ring: boolean, dip?: { readonly from: number; readonly sag: number }): { readonly path: Point[]; readonly long: number; readonly passes: number[][] } {
  const path: Point[] = [], passes: number[][] = hung.map(() => [])
  let m = 0
  const put = (x: number, z: number, y: number): void => {
    const last = path.at(-1)
    if (last !== undefined) m += exact.hypot2(x - last.x, z - last.z)
    if (last === undefined || m > last.m + 1e-6) path.push({ x, z, y, m })
  }
  const span = (a: Hung, b: Hung, side: 1 | -1): void => {
    const [p, q] = [beside(a, side), beside(b, side)], n = Math.max(1, Math.round(distance(p, q))), sag = dip !== undefined && Math.min(hung.indexOf(a), hung.indexOf(b)) === dip.from ? Math.max(dip.sag, sagOf(p, q)) : sagOf(p, q)
    for (let i = 1; i <= n; i++) { const t = i / n; put(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t)) }
  }
  /** Round the wheel at an end: half a circle, `from` one side to the other by the far side of it. */
  const round = (h: Hung, from: 1 | -1): void => {
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * Math.PI, across = exact.cos(a) * from, ahead = exact.sin(a) * from
      put(h.at.x + (exact.cos(h.way) * across + exact.sin(h.way) * ahead) * G, h.at.z + (-exact.sin(h.way) * across + exact.cos(h.way) * ahead) * G, h.y)
      if (i === 4) passes[hung.indexOf(h)]!.push(m)
    }
  }
  const first = beside(hung[0]!, 1), n = hung.length
  put(first.x, first.z, hung[0]!.y)
  if (ring) {
    passes[0]!.push(0)
    for (let i = 0; i < n; i++) { span(hung[i]!, hung[(i + 1) % n]!, 1); if (i < n - 1) passes[i + 1]!.push(m) }
  } else {
    for (let i = 0; i + 1 < n; i++) { span(hung[i]!, hung[i + 1]!, 1); if (i + 2 < n) passes[i + 1]!.push(m) }
    round(hung[n - 1]!, 1)
    for (let i = n - 1; i > 0; i--) { span(hung[i]!, hung[i - 1]!, -1); if (i > 1) passes[i - 1]!.push(m) }
    round(hung[0]!, -1)
  }
  const last = path.at(-1)!
  const long = last.m + exact.hypot2(path[0]!.x - last.x, path[0]!.z - last.z)
  // The point it ends on is the one it began at.
  if (long - last.m < 1e-3) path.pop()
  return { path, long, passes }
}

/** The cable `m` metres along it, any `m`: its place and height, and the way it runs there. */
export function onCable(c: Pick<Cableway, 'path' | 'long'>, m: number): Spot & { readonly facing: number } {
  const at = (s: number): Spot => {
    const w = ((s % c.long) + c.long) % c.long, { path } = c
    let [lo, hi] = [0, path.length - 1]
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (path[mid]!.m <= w) lo = mid; else hi = mid - 1 }
    const a = path[lo]!, b = path[(lo + 1) % path.length]!, len = (lo + 1 < path.length ? b.m : c.long) - a.m, t = len <= 0 ? 0 : (w - a.m) / len
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t }
  }
  const p = at(m), a = at(m - 0.8), b = at(m + 0.8)
  return { ...p, facing: facingOf({ x: b.x - a.x, z: b.z - a.z }) }
}

/** Where cabin `k` of a line hangs when its cable has run `run` metres: its middle on its floor, and the way it faces. */
export function cabinSpot(c: Cableway, run: number, k: number): Spot & { readonly facing: number } {
  const p = onCable(c, run + (k * c.long) / c.line.cabins)
  return { ...p, y: p.y - HANG }
}

/**
 * The same as its line has it now: the one that goes down the high land's shaft (R402) hangs as far under the cable as it has been let down, and turns on its way till its door looks to the hall's siren.
 */
export function cabinNow(c: Cableway, n: Pick<CableNight, 'run' | 'cabin' | 'chair'>, k: number): Spot & { readonly facing: number } {
  const p = cabinSpot(c, n.run, k), drop = k === n.cabin ? (n.chair?.drop ?? 0) : 0
  if (c.lift !== undefined && n.chair !== undefined && k === n.cabin) { const y = floats(c.lift, n.run, n.chair); if (y > 0) return { ...p, y: p.y + y } }
  if (drop === 0 || c.lift === undefined) return p
  const to = c.lift.shaft.facing - Math.PI / 2 - p.facing, turn = exact.atan2(exact.sin(to), exact.cos(to)), t = Math.min(1, drop / TURNS_IN), eased = t * t * (3 - 2 * t)
  return { ...p, y: p.y - drop, facing: p.facing + turn * eased }
}
/** 629: how far over the deck of its first station the floor of the one that goes to the hall hangs: it gives as he gets in, and is down to its cable's own height soon after it has gone. */
function floats(lift: CableLift, run: number, { aboard = 0 }: ChairNight): number {
  const F = CHAIR.floats, gone = (run - lift.starts) / F.over
  if (gone < 0 || gone >= 1) return 0
  const gives = Math.min(1, aboard / GIVES)
  return (F.empty + (F.laden - F.empty) * gives * gives * (3 - 2 * gives)) * (1 - gone * gone * (3 - 2 * gone))
}
/** Seconds it takes to give under him. */
const GIVES = 0.4
/** It has turned to the shaft before it is in the ground. */
const TURNS_IN = 3.6

// ---------------------------------------------------------------- stations and towers

/** Where along an edge of the deck (from its middle) the cable goes over it. */
const crossings = (path: readonly Vec2[], at: Vec2, side: OwnTurn): number[] => {
  const o = OUT[side], u = alongEdge(side), H = C.deck.half, out: number[] = []
  for (let i = 0; i < path.length; i++) {
    const p = path[i]!, q = path[(i + 1) % path.length]!
    const [a, b] = [p, q].map((s) => ({ out: (s.x - at.x) * o.x + (s.z - at.z) * o.z, along: (s.x - at.x) * u.x + (s.z - at.z) * u.z })) as [{ out: number; along: number }, { out: number; along: number }]
    if (a.out < H === b.out < H) continue
    const t = (H - a.out) / (b.out - a.out), s = a.along + (b.along - a.along) * t
    if (Math.abs(s) < H + 1) out.push(s)
  }
  return out
}
const farthest = (from: readonly number[], of: readonly number[]): { readonly at: number; readonly room: number } =>
  of.map((at) => ({ at, room: Math.min(9, ...from.map((x) => Math.abs(x - at))) - Math.abs(at) * 0.01 })).sort((a, b) => b.room - a.room)[0]!

/** The opening in the rail for the keepers' ladder, metres to each side of it. */
const LADDER_GAP = 0.55
/** `climbed`: the keepers' ladder is there, and an opening for it. */
function stationOf(post: number, at: Vec2, turn: OwnTurn, y: number, path: readonly Vec2[], stops: readonly number[], climbed = true): CableStation {
  const H: number = C.deck.half, deck = y + C.floorM.station
  const onEdge = (side: OwnTurn, s: number, out = H): Vec2 => add(at, add(scale(OUT[side], out), scale(alongEdge(side), s)))
  const over = Object.fromEntries(TURNS.map((t) => [t, crossings(path, at, t)])) as Record<OwnTurn, number[]>
  const stair = farthest(over[turn], [0, 2.4, -2.4, 4.8, -4.8]).at
  // The keepers' ladder: at the back if the cable leaves it room, else at a side.
  const back = TURNS[(TURNS.indexOf(turn) + 2) % 4]!
  const ladder = TURNS.filter((t) => t !== turn).map((side) => ({ side, ...farthest(over[side], [-4.2, 0, 4.2]) })).sort((a, b) => b.room + (b.side === back ? 1 : 0) - a.room - (a.side === back ? 1 : 0))[0]!
  // The lever: in the corner the cabins keep farthest from, its back to the rail.
  const near = path.filter((p) => distance(p, at) < 12), head = onEdge(turn, stair), top = onEdge(ladder.side, ladder.at)
  const lever = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ x: at.x + x! * (H - 1.1), z: at.z + z! * (H - 1.1) }))
    .map((p) => ({ p, room: Math.min(...near.map((q) => distance(p, q)), distance(p, head) * 0.9, distance(p, top)) })).sort((a, b) => b.room - a.room)[0]!.p
  const facing = facingOf({ x: Math.abs(at.x - lever.x) < 1e-6 ? 0 : at.x - lever.x, z: 0 })
  const rails = TURNS.flatMap((side) => {
    const gaps = [...over[side].map((s) => [s - C.deck.gap, s + C.deck.gap]), ...(side === turn ? [[stair - C.stair.half, stair + C.stair.half]] : []), ...(climbed && side === ladder.side ? [[ladder.at - LADDER_GAP, ladder.at + LADDER_GAP]] : [])].sort((a, b) => a[0]! - b[0]!)
    const runs: [number, number][] = []
    let from = -H
    for (const [a, b] of [...gaps, [H, H]]) { if (a! - from > 0.5) runs.push([from, a!]); from = Math.max(from, b!) }
    return runs.map(([a, b]) => ({ a: onEdge(side, a, H - 0.12), b: onEdge(side, b, H - 0.12) }))
  })
  const foot = onEdge(turn, stair, H + C.stair.run)
  const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ x: at.x + x! * (H - 0.8), z: at.z + z! * (H - 0.8) }))
  return {
    post, at, turn, y, deck, stops, stair: { foot, head }, ladder: { foot: onEdge(ladder.side, ladder.at, H + 0.45), top: onEdge(ladder.side, ladder.at, H - 0.7), ...(climbed ? { chain: { a: onEdge(ladder.side, ladder.at - LADDER_GAP, H - 0.12), b: onEdge(ladder.side, ladder.at + LADDER_GAP, H - 0.12) } } : {}) },
    lever: { at: lever, facing }, lamp: { x: lever.x + (at.x - lever.x) * 0.12, z: lever.z + (at.z - lever.z) * 0.12, y: deck + 2.7 }, rails, legs, posts: legs.filter((p) => near.every((q) => distance(p, q) > 1.7) && distance(p, head) > 2.2 && distance(p, top) > 1.2),
  }
}

/** Something under a cable: its ground and its top. */
interface Under { readonly box: Bounds; readonly top: number }

/** R402: how far a span is let hang so that a cabin's floor comes down to `over` metres over the ground at its middle, and no lower than what stands under any of it leaves clear. */
function sagTo(over: number, a: Vec2, b: Vec2, ha: number, hb: number, ground: (p: Vec2) => number, under: readonly Under[]): number {
  // The side he goes out on alone: the cabins that come home the other way hang as low and are nobody's.
  const all = distance(a, b), steps = Math.max(4, Math.ceil(all / 2)), R = CABIN.half.z, u = { x: (b.x - a.x) / all, z: (b.z - a.z) / all }
  let sag = Infinity
  for (let k = 1; k < steps; k++) {
    const t = k / steps, p = { x: a.x + (b.x - a.x) * t + u.z * G, z: a.z + (b.z - a.z) * t - u.x * G }
    const lies = Math.max(...TURNS.map((q) => ground(add(p, scale(OUT[q], R)))), ground(p))
    // Where it hangs it is so high over the ground under it, which a bank beside it does not change (it hung a metre too high on two islands, 2026-12-27); all the way it keeps clear of a fence and of whoever stands on a bank.
    const top = Math.max(lies + PASSES, Math.abs(t - 0.5) * all < HANGS ? ground(p) + over : -Infinity, ...under.flatMap((x) => (p.x > x.box.min.x - R && p.x < x.box.max.x + R && p.z > x.box.min.z - R && p.z < x.box.max.z + R ? [x.top + C.clearM] : [])))
    sag = Math.min(sag, (ha + (hb - ha) * t - top) / (4 * t * (1 - t)))
  }
  return Math.max(0, sag)
}

/** So far to each side of a dip's middle its floor hangs as high as it is to; and the least over the ground on the way there. */
const HANGS = 3, PASSES = 3.4

/** R402: the way of a cabin over a line that goes to the high land's hall, by metres along its cable: from its station, out, to the bottom of the dip and to where it hangs over the shaft. */
function liftOn(line: OwnLine, lift: LiftOf, c: Pick<Cableway, 'path' | 'long'>, passes: readonly (readonly number[])[], spots: readonly Vec2[], y: readonly number[], floor: readonly number[]): CableLift {
  const last = line.posts.length - 1, ends = passes[last]![0]!, past = (m: number, from: number): number => (((m - from) % c.long) + c.long) % c.long
  // Of a station on the way the cabin on its way out, which has the shorter way to go.
  const starts = [...passes[lift.from]!].sort((a, b) => past(ends, a) - past(ends, b))[0]!, way = past(ends, starts)
  // Where the cable hangs lowest in the long span, and well off a station, whose deck is as high as it is there: beside one, what came up under him came through the planks (his own line, 2026-12-27).
  const out = (post: number): number => Math.min(...passes[post]!.map((m) => past(m, starts))), [from, to] = [lift.dips === lift.from ? 0 : out(lift.dips), out(lift.dips + 1)], off = (post: number): number => (line.posts[post]!.what === 'station' ? C.deck.half * 1.5 + 9 : 6)
  let dips = (from + to) / 2, low = Infinity
  for (let m = from + off(lift.dips); m <= to - off(lift.dips + 1); m += 0.5) { const p = onCable(c, starts + m); if (p.y < low - 1e-9) { low = p.y; dips = m } }
  const [slow, fast] = CHAIR.pace, stations = line.posts.flatMap((p, i) => (p.what === 'station' ? [i] : []))
  return {
    station: stations.indexOf(lift.from), starts, dips: starts + dips, ends: starts + way, pace: Math.max(slow, Math.min(fast, way / CHAIR.seconds)),
    shaft: { at: lift.shaft, facing: lift.facing, y: y[last]!, floor: y[last]! + floor[last]!, wheel: spots[last]! }, ...(lift.head === undefined ? {} : { head: lift.head }),
  }
}

/** A line laid over the night's ground: a cabin's floor over each tower at its height, and more where it would not clear what stands below. */
export function cablewayOf(line: OwnLine, ground: (p: Vec2) => number, under: readonly Under[]): Cableway {
  const n = line.posts.length, posts = line.posts
  const spots = posts.map((p): Vec2 => ({ x: p.x, z: p.z }))
  const ways = spots.map((at, i) => wayPast(i > 0 ? spots[i - 1]! : line.ring ? spots[n - 1]! : null, at, i < n - 1 ? spots[i + 1]! : line.ring ? spots[0]! : null))
  const y = posts.map((p) => ground(p))
  const floor = posts.map((p): number => C.floorM[p.what])
  const hang = (): Hung[] => spots.map((at, i) => ({ at, y: y[i]! + floor[i]! + HANG, way: ways[i]! }))
  // A cabin keeps clear of what stands under it, and well over the ground: the towers at the ends of a stretch that hangs too low are raised.
  const most = floor.map((f) => f + C.raiseM), R = G + CABIN.half.z
  for (let round = 0; round < 10; round++) {
    const lift = posts.map(() => 0)
    for (let i = 0; i < (line.ring ? n : n - 1); i++) {
      const j = (i + 1) % n, [a, b] = [spots[i]!, spots[j]!], steps = Math.max(2, Math.ceil(distance(a, b) / 2)), sag = sagOf(a, b)
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
        const [ha, hb] = [y[i]! + floor[i]!, y[j]! + floor[j]!], at = ha + (hb - ha) * t - sag * 4 * t * (1 - t)
        const top = Math.max(ground(p) + C.overGroundM, ...under.flatMap((u) => (p.x > u.box.min.x - R && p.x < u.box.max.x + R && p.z > u.box.min.z - R && p.z < u.box.max.z + R ? [u.top + C.clearM] : [])))
        if (at >= top) continue
        // Near a station, whose deck is no higher than it is, nothing would help.
        const mine = [[i, 1 - t], [j, t]].filter(([q, share]) => posts[q!]!.what !== 'station' && posts[q!]!.what !== 'shaft' && share! > 0.4) as [number, number][]
        const all = mine.reduce((s, [, share]) => s + share, 0)
        for (const [q] of mine) lift[q] = Math.max(lift[q]!, (top - at) / all)
      }
    }
    if (lift.every((l, i) => l <= 0.05 || floor[i]! >= most[i]! - 1e-6)) break
    lift.forEach((l, i) => { floor[i] = Math.min(most[i]!, floor[i]! + l) })
  }
  const { lift } = line, dip = lift === undefined ? undefined : { from: lift.dips, sag: sagTo(LIFT.dipM, spots[lift.dips]!, spots[lift.dips + 1]!, y[lift.dips]! + floor[lift.dips]!, y[lift.dips + 1]! + floor[lift.dips + 1]!, ground, under) }
  const hung = hang(), laid = cableOf(hung, line.ring, dip), { path, long, passes } = laid
  return {
    line, path, long, ...(lift === undefined ? {} : { lift: liftOn(line, lift, { path, long }, passes, spots, y, floor) }),
    // Of one from zone to zone what stands here.
    stations: posts.flatMap((p, i) => (p.what === 'station' && !p.away ? [stationOf(i, spots[i]!, p.turn ?? 'south', y[i]!, path, passes[i]!, line.within === undefined)] : [])),
    masts: posts.flatMap((p, i): CableMast[] => {
      if (p.what === 'station' || p.what === 'shaft' || p.away) return []
      const u = { x: exact.sin(ways[i]!), z: exact.cos(ways[i]!) }, board = add(spots[i]!, scale(u, C.board.out))
      return [{ post: i, at: spots[i]!, high: p.what === 'high', y: y[i]!, head: hung[i]!.y, way: ways[i]!, board: { ...board, y: hung[i]!.y - HANG }, foot: add(spots[i]!, scale(u, C.board.out + C.board.along + 0.3)), ms: passes[i]! }]
    }),
  }
}

// ---------------------------------------------------------------- what is solid, and what is stood on

const isLine = (c: Pick<Collider, 'id'>): boolean => c.id.startsWith('line:')
const box = (min: Vec2, max: Vec2): Shape => ({ kind: 'box', min: { x: Math.min(min.x, max.x), z: Math.min(min.z, max.z) }, max: { x: Math.max(min.x, max.x), z: Math.max(min.z, max.z) } })
const about = (p: Vec2, x: number, z = x): Shape => box({ x: p.x - x, z: p.z - z }, { x: p.x + x, z: p.z + z })

/** All his lines of which something stands or hangs here: this zone's own, and those from zone to zone. */
const allLines = (park: ParkState): readonly OwnLine[] => [...(park.own?.lines ?? []), ...(park.own?.passing ?? [])]
/** The flat footprints of his stations, stair and landing with them, and of his towers, for what the night lays before the land. */
export const flatPosts = (park: ParkState): Collider[] => allLines(park).flatMap((l) => l.posts.flatMap((p, i): Collider[] => {
  if (p.away) return []
  const solid = (part: string, shape: Shape): Collider => ({ id: `line:${l.id}:${i}:${part}`, shape, blocksMove: true, blocksSight: false })
  if (p.what === 'shaft') return [solid('house', about(l.lift!.shaft, LIFT.shaft.half + 0.2)), solid('foot', { kind: 'circle', center: { x: p.x, z: p.z }, radius: LIFT.shaft.pole + 0.3 })]
  if (p.what !== 'station') return [solid('foot', { kind: 'circle', center: { x: p.x, z: p.z }, radius: C.mast.foot + 0.6 })]
  const o = OUT[p.turn ?? 'south'], u = alongEdge(p.turn ?? 'south'), H = C.deck.half + 0.5, R = C.deck.half + C.stair.run + 2
  return [solid('deck', about(p, H)), solid('stair', box(add(p, add(scale(o, H), scale(u, -H))), add(p, add(scale(o, R), scale(u, H)))))]
}))
/** R402: the level with the flat footprints of a park's lines as they are now, one of them hung or led on since the rest was laid. */
export const withPostsOf = (level: BreachLevel, park: ParkState): BreachLevel => ({ ...level, own: level.own ?? { pieces: [], water: [] }, geometry: { ...level.geometry, colliders: [...level.geometry.colliders.filter((c) => !isLine(c)), ...flatPosts(park)] } })
/** Ground kept level under a station and its stair (the land's pads), and about a tower. */
export function linePads(level: Pick<BreachLevel, 'own'>, park: ParkState): { readonly box: Bounds; readonly round: number }[] {
  return level.own === undefined ? [] : allLines(park).flatMap((l) => l.posts.flatMap((p) => {
    if (p.away) return []
    if (p.what === 'shaft') { const { x, z } = l.lift!.shaft, R = LIFT.shaft.level; return [{ round: 2, box: { min: { x: x - R, z: z - R }, max: { x: x + R, z: z + R } } }] }
    if (p.what !== 'station') return []
    const o = OUT[p.turn ?? 'south'], H = C.deck.half + 1.5, R = C.deck.half + C.stair.run + 2.5
    const b = box({ x: p.x - H, z: p.z - H }, { x: p.x + H, z: p.z + H }) as Extract<Shape, { kind: 'box' }>
    return [{ round: 2, box: { min: { x: Math.min(b.min.x, p.x + o.x * R), z: Math.min(b.min.z, p.z + o.z * R) }, max: { x: Math.max(b.max.x, p.x + o.x * R), z: Math.max(b.max.z, p.z + o.z * R) } } }]
  }))
}
export const lineSpots = (level: Pick<BreachLevel, 'own' | 'animals' | 'cellWorldMetres'>, park: ParkState): { readonly at: Vec2; readonly radius: number; readonly keep: number }[] =>
  level.own === undefined ? [] : allLines(park).flatMap((l) => [...l.posts.flatMap((p) => (p.what === 'station' || p.what === 'shaft' || p.away ? [] : [{ at: { x: p.x, z: p.z }, radius: C.levelM, keep: 2.6 }])), ...liftSpots(level, l)])
/**
 * R402: the ground the high land's cabin comes low over: under the bottom of the dip, where what looks up at him stands, and before the last wheel, which is no higher than a deck. No earth is thrown up there; what is
 * dug stays dug. Where a pen is, its floor is as it is.
 */
function liftSpots(level: Pick<BreachLevel, 'animals' | 'cellWorldMetres'>, { posts, lift }: OwnLine): { readonly at: Vec2; readonly radius: number; readonly keep: number }[] {
  if (lift === undefined) return []
  const on = (a: Vec2, b: Vec2, from: Vec2, metres: number): Vec2 => { const all = distance(a, b), u = { x: (b.x - a.x) / all, z: (b.z - a.z) / all }; return { x: from.x + u.x * metres + u.z * G, z: from.z + u.z * metres - u.x * G } }
  const [a, b] = [posts[lift.dips]!, posts[lift.dips + 1]!], [c, last] = [posts.at(-2)!, posts.at(-1)!], mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, m = level.cellWorldMetres
  const spots = [...[-7, 0, 7].map((by) => ({ at: on(a, b, mid, by), radius: 8, keep: 0.5 })), ...[8, 16, 25].map((by) => ({ at: on(c, last, last, -by), radius: 5, keep: 0.5 }))]
  return spots.filter((s) => !level.animals.some((x) => x.cells.some((q) => { const [i, k] = [q % SITE.width, Math.floor(q / SITE.width)]; return s.at.x > i * m - 2 && s.at.x < (i + 1) * m + 2 && s.at.z > k * m - 2 && s.at.z < (k + 1) * m + 2 })))
}

/** The blocks of a stair out along `turn`, each a little under its tread (a foot takes 0.45 m, and the block ahead of it is two treads up), and its rails. */
export function stairSolids(id: string, s: Pick<CableStation, 'turn' | 'stair' | 'y' | 'deck'>, { half, run }: { readonly half: number; readonly run: number } = C.stair): Collider[] {
  const o = OUT[s.turn], u = alongEdge(s.turn), n = Math.ceil(run / 0.4), out: Collider[] = []
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n].map((t) => add(s.stair.head, scale(o, run * t))) as [Vec2, Vec2]
    const top = s.y + (s.deck - s.y) * (1 - i / n)
    const w = scale(u, half)
    out.push({ id: `${id}:stair#${i}`, shape: box(add(a, w), add(b, scale(w, -1))), blocksMove: true, blocksSight: true, band: { from: s.y - 0.5, to: top - 0.14 } })
    if (top - s.y > HEIGHTS.step) for (const k of [1, -1]) out.push({ id: `${id}:rail#${i}${k > 0 ? 'a' : 'b'}`, shape: { kind: 'wall', a: add(a, scale(w, k)), b: add(b, scale(w, k)), thickness: 0.1 }, blocksMove: true, blocksSight: false, band: { from: s.y - 0.5, to: top + 1 } })
  }
  return out
}

/** `motor` false (632): the high land's way goes by its own weight, and there is no lever on its decks. */
function stationSolids(id: string, s: CableStation, motor = true): Collider[] {
  const H = C.deck.half
  const solid = (part: string, shape: Shape, from: number, to: number, sight = true): Collider => ({ id: `${id}:${part}`, shape, blocksMove: true, blocksSight: sight, band: { from, to } })
  const u = alongEdge(s.turn), aside = scale(u, distance(s.stair.head, add(s.at, scale(OUT[s.turn], H))) < 1 ? 1 : 0)
  return [
    solid('deck', about(s.at, H), s.deck - C.deck.thick, s.deck),
    ...s.legs.map((p, i) => solid(`leg#${i}`, { kind: 'circle', center: p, radius: 0.24 }, s.y - 0.5, s.deck)),
    // Under it: the motor's house, and what the keepers left there.
    solid('motor', about(s.at, 1.5, 1.2), s.y - 0.5, s.y + 2.3),
    solid('crates', about(add(s.at, add(scale(OUT[s.turn], -3.4), scale(u, 2.6))), 0.95, 0.7), s.y - 0.5, s.y + 1.2),
    ...(aside.x + aside.z === 0 ? [] : [solid('crates2', about(add(s.at, add(scale(OUT[s.turn], 2.2), scale(u, -3.6))), 0.7, 0.9), s.y - 0.5, s.y + 1.15)]),
    ...s.rails.map((r, i) => solid(`rail#d${i}`, { kind: 'wall', a: r.a, b: r.b, thickness: 0.12 }, s.deck - 0.1, s.deck + C.deck.rail, false)),
    // 2027-01-01 (one walked off it three times, twice hurt).
    ...(s.ladder.chain === undefined ? [] : [solid('chain', { kind: 'wall', a: s.ladder.chain.a, b: s.ladder.chain.b, thickness: 0.12 }, s.deck - 0.1, s.deck + C.deck.rail, false)]),
    ...s.posts.map((p, i) => solid(`post#${i}`, { kind: 'circle', center: p, radius: 0.14 }, s.deck - 0.1, s.deck + 4, false)),
    solid('pole', { kind: 'circle', center: s.at, radius: 0.34 }, s.deck - 0.1, s.deck + 5),
    ...(motor ? [solid('lever', about(s.lever.at, 0.45), s.deck - 0.1, s.deck + 1.6)] : []),
    ...stairSolids(id, s),
  ]
}

/** R402: the house over the shaft of the high land's hall: four walls of bars with no gate, seen through, and the pole of the wheel beside it. */
function shaftSolids(id: string, { shaft: s }: CableLift): Collider[] {
  const H = LIFT.shaft.half, corners = [[-H, -H], [H, -H], [H, H], [-H, H]].map(([x, z]): Vec2 => ({ x: s.at.x + x!, z: s.at.z + z! })), band = { from: s.y - 0.5, to: s.y + LIFT.shaft.walls }
  return [
    ...corners.map((a, i): Collider => ({ id: `${id}:shaft#${i}`, shape: { kind: 'wall', a, b: corners[(i + 1) % 4]!, thickness: LIFT.shaft.thick }, blocksMove: true, blocksSight: false, band })),
    { id: `${id}:shaft#pole`, shape: { kind: 'circle', center: s.wheel, radius: LIFT.shaft.pole }, blocksMove: true, blocksSight: true, band: { from: s.y - 0.5, to: s.floor + HANG } },
  ]
}

/** What of a line stops a body or an eye. */
export const cableSolids = (c: Cableway): Collider[] => [
  ...(c.lift === undefined ? [] : shaftSolids(`line:${c.line.id}:lift`, c.lift)),
  ...c.stations.flatMap((s) => stationSolids(`line:${c.line.id}:${s.post}`, s, c.lift === undefined && c.line.within === undefined)),
  ...c.masts.flatMap((m): Collider[] => [
    { id: `line:${c.line.id}:${m.post}:mast#foot`, shape: { kind: 'circle', center: m.at, radius: C.mast.foot }, blocksMove: true, blocksSight: true, band: { from: m.y - 0.6, to: m.y + 1.1 } },
    { id: `line:${c.line.id}:${m.post}:mast#pole`, shape: { kind: 'circle', center: m.at, radius: C.mast.pole }, blocksMove: true, blocksSight: true, band: { from: m.y + 1.1, to: m.head } },
  ]),
]

/** What of a line is stood on over the ground: each deck, and its stair. */
export const cableFloors = (c: Cableway): OwnFloor[] => c.stations.flatMap((s): OwnFloor[] => {
  const o = OUT[s.turn], w = scale(alongEdge(s.turn), C.stair.half), stair = box(add(s.stair.head, w), add(s.stair.foot, scale(w, -1))) as Extract<Shape, { kind: 'box' }>
  const deck = about(s.at, C.deck.half) as Extract<Shape, { kind: 'box' }>
  const axis = o.x === 0 ? 'z' : 'x', outward = o.x + o.z > 0
  return [{ box: { min: deck.min, max: deck.max }, axis: null, y0: s.deck, y1: s.deck }, { box: { min: stair.min, max: stair.max }, axis, y0: outward ? s.deck : s.y, y1: outward ? s.y : s.deck }]
})

// ---------------------------------------------------------------- laid

/** The houses of the park a cabin has to clear, as high as they are drawn: those that stand there tonight (`grid`). An area has no shelter at night, and the cable went over its roof all the same (two islands of ten, 2026-12-27). */
export function cableTops(park: ParkState, m: number, grid: BreachLevel['grid']): Under[] {
  const at = (corner: number | null, side: number, top: number): Under[] => {
    if (corner === null || grid[corner] === 'open' || grid[corner] === 'path') return []
    const [x, y] = [corner % SITE.width, Math.floor(corner / SITE.width)]
    return [{ box: { min: { x: x * m + 1, z: y * m + 1 }, max: { x: (x + side) * m - 1, z: (y + side) * m - 1 } }, top }]
  }
  return [...at(park.visitorCenter, 2, 12), ...at(park.lab, 2, 9), ...at(park.bunker, 1, 6), ...at(park.strongpoint, 1, 16), ...park.stations.flatMap((s) => at(s, 1, 5.1))]
}

/** The level with his gondolas standing over its ground, in place of their flat footprints. `under`: what of his stands so high that a cabin has to clear it. */
export function withCableways(level: BreachLevel, park: ParkState, under: readonly Under[]): BreachLevel {
  const lines = park.own?.lines, passing = park.own?.passing
  if ((lines === undefined && passing === undefined) || level.own === undefined) return level
  // Beyond the zone nothing lies under a cable that this night knows of.
  const { min, max } = level.geometry.bounds, ground = (p: Vec2): number => (p.x < min.x || p.z < min.z || p.x > max.x || p.z > max.z ? 0 : groundAt(level, p))
  const own_ = lines?.map((l) => cablewayOf(l, (p) => groundAt(level, p), under)), by = passing?.map((l) => cablewayOf(l, ground, under)), laid = [...(own_ ?? []), ...(by ?? [])]
  const own: OwnLevel = { ...level.own, ...(own_ === undefined ? {} : { lines: own_ }), ...(by === undefined ? {} : { passing: by }), floors: [...(level.own.floors ?? []), ...laid.flatMap(cableFloors)] }
  return { ...level, own, geometry: { ...level.geometry, colliders: [...level.geometry.colliders.filter((c) => !isLine(c)), ...laid.flatMap(cableSolids)] } }
}

/** The lines of a night begun again: each stands where it was, nobody in it. What died once does not a second time. R402: whoever had not come down to the high land's hall by its own finds that where it began. */
export const stoodStill = (level: Pick<BreachLevel, 'own'>, cables: readonly CableNight[], tick: Tick): readonly CableNight[] =>
  cables.map(({ run, station, cabin, rides, died, chair }, i): CableNight => {
    const down = chair !== undefined && ['there', 'rises', 'gone'].includes(chair.does), lift = level.own?.lines?.[i]?.lift, at = chair === undefined || down || lift === undefined ? run : lift.starts
    return { run: at, speed: 0, phase: 'still', since: tick, station, cabin, to: at, rides, ...(died === undefined ? {} : { died }), ...(chair === undefined ? {} : { chair: { does: down ? 'gone' : 'stands', since: tick, lit: !down, drop: 0 } }) }
  })

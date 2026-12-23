/**
 * How a road lies (R340; docs/design/12 section 4): its gates, its fork, its bends, the river it crosses and the culverts under it, from its
 * spec alone. North on it is the island's north, so the arm to the open range goes the way the open range lies. Pure.
 */
import type { RoadEnd, RoadSpec } from '../../contract/journey.ts'
import { ROAD_LIES } from '../data/journey.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { add, distance, scale, sub, type Bounds, type Vec2 } from '../geom/vec2.ts'
import * as exact from '../geom/exactMath.ts'
import { createRng, type Rng } from '../rng.ts'
import { placeOnIsle } from './areas.ts'

const L = ROAD_LIES

/** The ground a road is laid on. */
export const ROAD_GROUND: Bounds = { min: { x: L.cells.from * M, z: L.cells.top * M }, max: { x: L.cells.to * M, z: L.cells.bottom * M } }

export interface Lies {
  readonly ends: readonly RoadEnd[]
  readonly fork: Vec2 | null
  /** Each arm from the gate he comes out of, a point every few metres. */
  readonly lines: readonly (readonly Vec2[])[]
  /** The river's bed, from one edge of the ground to another; it runs under every arm. */
  readonly river: readonly Vec2[]
  /** Where it runs under them. */
  readonly bridges: readonly { readonly at: Vec2; readonly along: Vec2 }[]
}

const unit = (v: Vec2): Vec2 => scale(v, 1 / Math.max(1e-9, exact.hypot2(v.x, v.z)))
const turned = (v: Vec2, a: number): Vec2 => ({ x: v.x * exact.cos(a) - v.z * exact.sin(a), z: v.x * exact.sin(a) + v.z * exact.cos(a) })
const side = (v: Vec2): Vec2 => ({ x: -v.z, z: v.x })
/** The yaw that looks along a step (as PlayerState.yaw). */
export const yawAlong = (d: Vec2): number => exact.atan2(-d.x, -d.z) + 0

/** Where a ray from the middle of the ground meets its edge, a little inside it, and the way in from there. */
function gateAt(dir: Vec2): { readonly at: Vec2; readonly inward: Vec2 } {
  const { min, max } = ROAD_GROUND
  const mid = { x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 }
  const half = { x: (max.x - min.x) / 2 - L.gateIn, z: (max.z - min.z) / 2 - L.gateIn }
  const [tx, tz] = [Math.abs(dir.x) < 1e-9 ? Infinity : half.x / Math.abs(dir.x), Math.abs(dir.z) < 1e-9 ? Infinity : half.z / Math.abs(dir.z)]
  const t = Math.min(tx, tz)
  const at = { x: mid.x + dir.x * t, z: mid.z + dir.z * t }
  // Clear of the ground's corners: a gate and the verge either side of it.
  const keep = 34
  return tx <= tz
    ? { at: { x: at.x, z: Math.max(min.z + keep, Math.min(max.z - keep, at.z)) }, inward: { x: -Math.sign(dir.x), z: 0 } }
    : { at: { x: Math.max(min.x + keep, Math.min(max.x - keep, at.x)), z: at.z }, inward: { x: 0, z: -Math.sign(dir.z) } }
}

/** A line rounded and laid out in even steps, its ends kept. */
export function evenly(points: readonly Vec2[], every: number, rounds = 3): Vec2[] {
  let line = [...points]
  for (let r = 0; r < rounds && line.length > 2; r++) {
    const next: Vec2[] = [line[0]!]
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!]
      if (i > 0) next.push(add(scale(a, 0.75), scale(b, 0.25)))
      if (i + 2 < line.length) next.push(add(scale(a, 0.25), scale(b, 0.75)))
    }
    next.push(line[line.length - 1]!)
    line = next
  }
  const metres = metresOf(line)
  const n = Math.max(1, Math.round(metres / every))
  return Array.from({ length: n + 1 }, (_, i) => pointAlong(line, (metres * i) / n).at)
}

export const metresOf = (line: readonly Vec2[]): number => line.reduce((s, p, i) => (i === 0 ? 0 : s + distance(line[i - 1]!, p)), 0)

/** The point `s` metres along a line, and the unit step along it there. */
export function pointAlong(line: readonly Vec2[], s: number): { readonly at: Vec2; readonly along: Vec2 } {
  let left = s
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!]
    const d = distance(a, b)
    if (left <= d || i + 2 === line.length) {
      const u = unit(sub(b, a))
      return { at: add(a, scale(u, Math.min(left, d))), along: u }
    }
    left -= d
  }
  return { at: line[0]!, along: { x: 1, z: 0 } }
}

/** How far a point lies from a line, how far along it the nearest place is, and on which hand (1: to the right of who goes along it). */
export function offLine(line: readonly Vec2[], p: Vec2): { readonly d: number; readonly along: number; readonly hand: 1 | -1 } {
  let best = { d: Infinity, along: 0, hand: 1 as 1 | -1 }
  let walked = 0
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i]!, line[i + 1]!]
    const ab = sub(b, a)
    const l2 = ab.x * ab.x + ab.z * ab.z
    const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * ab.x + (p.z - a.z) * ab.z) / l2))
    const q = add(a, scale(ab, t))
    const d = distance(p, q)
    if (d < best.d) best = { d, along: walked + Math.sqrt(l2) * t, hand: ab.x * (p.z - a.z) - ab.z * (p.x - a.x) >= 0 ? 1 : -1 }
    walked += Math.sqrt(l2)
  }
  return best
}

/** A way from `a` to `b` with bends in it, setting off along `out` and coming in along `inn`. */
function bent(rng: Rng, a: Vec2, out: Vec2, b: Vec2, inn: Vec2 | null): Vec2[] {
  const from = add(a, scale(out, 26))
  const to = inn === null ? b : add(b, scale(inn, -26))
  const straight = distance(from, to)
  const n = Math.max(1, Math.round(straight / L.bends.every))
  const u = unit(sub(to, from)), v = side(u)
  let hand = rng.next() < 0.5 ? 1 : -1
  const mids = Array.from({ length: n }, (_, i): Vec2 => {
    const t = (i + 0.35 + 0.3 * rng.next()) / n
    const off = (L.bends.off[0] + (L.bends.off[1] - L.bends.off[0]) * rng.next()) * hand
    hand = -hand
    return add(add(from, scale(u, straight * t)), scale(v, off))
  })
  const { min, max } = ROAD_GROUND
  const kept = (p: Vec2): Vec2 => ({ x: Math.max(min.x + 26, Math.min(max.x - 26, p.x)), z: Math.max(min.z + 26, Math.min(max.z - 26, p.z)) })
  return [a, from, ...mids.map(kept), ...(inn === null ? [b] : [to, b])]
}

export function roadLies(spec: RoadSpec): Lies {
  const rng = createRng(spec.seed).fork('road')
  const here = placeOnIsle(spec.from)
  // Each arm the way its place lies on the island; two that lie the same way are opened out.
  const ways = spec.to.map((g) => unit(sub(placeOnIsle(g), here)))
  const mean = unit(ways.reduce(add, { x: 1e-6, z: 0 }))
  const angle = (v: Vec2): number => { const a = exact.atan2(v.z, v.x) - exact.atan2(mean.z, mean.x); return exact.atan2(exact.sin(a), exact.cos(a)) }
  const order = ways.map((_, i) => i).sort((a, b) => angle(ways[a]!) - angle(ways[b]!) || a - b)
  const angles = order.map((i) => angle(ways[i]!))
  for (let round = 0; round < 24; round++) for (let k = 0; k + 1 < angles.length; k++) {
    const short = L.apart - (angles[k + 1]! - angles[k]!)
    if (short > 0) { angles[k] = angles[k]! - short / 2; angles[k + 1] = angles[k + 1]! + short / 2 }
  }
  const start = gateAt(scale(mean, -1))
  const gates = spec.to.map((_, i) => gateAt(turned(mean, angles[order.indexOf(i)]!)))
  const middle = { x: (ROAD_GROUND.min.x + ROAD_GROUND.max.x) / 2, z: (ROAD_GROUND.min.z + ROAD_GROUND.max.z) / 2 }
  const ends: RoadEnd[] = [
    { at: start.at, yaw: yawAlong(start.inward), to: null },
    ...gates.map((g, i): RoadEnd => ({ at: g.at, yaw: yawAlong(g.inward), to: spec.to[i]! })),
  ]
  const forked = spec.to.length > 1
  const fork = forked ? add(start.at, scale(sub(middle, start.at), L.forkShare)) : null
  const trunk = fork === null ? null : bent(rng.fork('trunk'), start.at, start.inward, fork, null)
  const lines = gates.map((g, i) => {
    const r = rng.fork(`arm:${i}`)
    const inn = scale(g.inward, -1)
    if (trunk === null || fork === null) return evenly(bent(r, start.at, start.inward, g.at, inn), 4)
    // Off the trunk by a turn one can see: it sets out from the fork toward its own gate.
    return evenly([...trunk.slice(0, -1), fork, ...bent(r, fork, unit(sub(g.at, fork)), g.at, inn).slice(1)], 4)
  })
  // The river: across the way before the fork, or across the middle of a road with none, so that whoever goes along it crosses it once.
  const first = lines[0]!
  const s = fork === null ? metresOf(first) * (0.42 + 0.16 * rng.fork('river').next()) : offLine(first, fork).along * 0.62
  const at = pointAlong(first, s)
  const over = side(at.along)
  const r = rng.fork('bed')
  const reach = 420
  const arm = (hand: 1 | -1): Vec2[] => [40, 110, 200, 300, reach].map((d) => add(add(at.at, scale(over, d * hand)), scale(at.along, (r.next() - 0.5) * (18 + d * 0.16))))
  const wild = [...arm(-1).reverse(), add(at.at, scale(over, -9)), at.at, add(at.at, scale(over, 9)), ...arm(1)]
  const river = clipped(evenly(wild, 6, 2))
  return { ends, fork, lines, river, bridges: crossed(lines, river) }
}

/** Every place an arm goes over the river, once each. */
function crossed(lines: readonly (readonly Vec2[])[], river: readonly Vec2[]): Lies['bridges'] {
  const out: { at: Vec2; along: Vec2 }[] = []
  for (const line of lines) for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < river.length; j++) {
    const [a, b, c, d] = [line[i]!, line[i + 1]!, river[j]!, river[j + 1]!]
    const [r, s] = [sub(b, a), sub(d, c)]
    const cross = r.x * s.z - r.z * s.x
    if (Math.abs(cross) < 1e-9) continue
    const ac = sub(c, a)
    const t = (ac.x * s.z - ac.z * s.x) / cross, u = (ac.x * r.z - ac.z * r.x) / cross
    if (t < 0 || t > 1 || u < 0 || u > 1) continue
    const at = add(a, scale(r, t))
    if (!out.some((o) => distance(o.at, at) < 16)) out.push({ at, along: unit(r) })
  }
  return out
}

/** The part of a line that lies on the ground. */
function clipped(line: readonly Vec2[]): Vec2[] {
  const { min, max } = ROAD_GROUND
  return line.filter((p) => p.x >= min.x - 4 && p.x <= max.x + 4 && p.z >= min.z - 4 && p.z <= max.z + 4)
}

/** A road's middle line as points a few metres apart, and what is asked of it: how long it is, where one is along it, how far off it. On its own, for a jeep that follows one needs no more. */
import * as exact from '../geom/exactMath.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'

export const unit = (v: Vec2): Vec2 => scale(v, 1 / Math.max(1e-9, exact.hypot2(v.x, v.z)))
/** The yaw that looks along a step (as PlayerState.yaw). */
export const yawAlong = (d: Vec2): number => exact.atan2(-d.x, -d.z) + 0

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

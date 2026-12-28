// The ways in through the net's sides (R444): where a walk goes in under it the side is cut open as wide as the walk, with a frame round the cut. Until 2026-12-27 it came down
// across the paving, and people walked through it.
import { type Cut } from '../../ink.ts'
import { outlineOf, type Pin } from './net.ts'

/** Metres the foot of a side stands outside the line its rope hangs on. */
export const FOOT = 3
export const DOOR = { half: 6.6, high: 4.2 } as const
export interface NetDoor {
  /** The middle of the cut, at the side's foot, and the way the side runs there. */
  readonly x: number
  readonly z: number
  readonly along: readonly [number, number]
}
type Spot = { readonly x: number; readonly z: number }

/** The sides of the net that hangs from these masts, each by the line its foot stands on. */
export function feetOf(pins: readonly Pin[]): readonly { readonly a: Spot; readonly b: Spot; readonly along: readonly [number, number]; readonly long: number }[] {
  const o = outlineOf(pins)
  return o.length < 3 ? [] : o.map((a, i) => {
    const b = o[(i + 1) % o.length]!, long = Math.hypot(b.x - a.x, b.z - a.z), along = [(b.x - a.x) / long, (b.z - a.z) / long] as const
    return { a: { x: a.x + along[1] * FOOT, z: a.z - along[0] * FOOT }, b: { x: b.x + along[1] * FOOT, z: b.z - along[0] * FOOT }, along, long }
  })
}
/** Where these walks, each from a place to the next, go through one of them. */
export function netDoors(pins: readonly Pin[], walks: readonly (readonly [Spot, Spot])[]): readonly NetDoor[] {
  const out: NetDoor[] = []
  for (const { a, along, long } of feetOf(pins)) for (const [p, q] of walks) {
    const off = (s: Spot): number => (s.x - a.x) * along[1] - (s.z - a.z) * along[0], on = (s: Spot): number => (s.x - a.x) * along[0] + (s.z - a.z) * along[1]
    const d0 = off(p), d1 = off(q)
    if (d0 * d1 > 0 || d0 === d1) continue
    const t = d0 / (d0 - d1), s = Math.max(DOOR.half, Math.min(long - DOOR.half, on(p) + (on(q) - on(p)) * t))
    if (Math.abs(s - on(p) - (on(q) - on(p)) * t) > DOOR.half) continue
    const x = a.x + along[0] * s, z = a.z + along[1] * s
    if (!out.some((d) => Math.hypot(d.x - x, d.z - z) < DOOR.half)) out.push({ x, z, along })
  }
  return out
}
/** The frames round them. */
export function doorFrames(m: Cut, doors: readonly NetDoor[], post: string, head: string): void {
  for (const { x, z, along } of doors) m.at([x, 0, z], Math.atan2(-along[1], along[0]), () => {
    for (const s of [-1, 1]) { m.box(post, s * DOOR.half, DOOR.high / 2, 0, 0.5, DOOR.high, 0.5); m.box(head, s * DOOR.half, 0.3, 0, 0.9, 0.6, 0.9) }
    m.box(head, 0, DOOR.high, 0, DOOR.half * 2 + 1, 0.45, 0.6)
  })
}
/** How high the sides stand for whoever walks there: over any bank. */
const WALL = 13
/** The sides as a wall with those gaps in it, for whoever walks there: nine numbers a triangle. */
export function sideWalls(pins: readonly Pin[], doors: readonly NetDoor[]): Float32Array {
  const out: number[] = []
  for (const { a, along, long } of feetOf(pins)) {
    const gaps = doors.filter((d) => Math.abs((d.x - a.x) * along[1] - (d.z - a.z) * along[0]) < 0.1).map((d) => (d.x - a.x) * along[0] + (d.z - a.z) * along[1]).filter((s) => s > -1 && s < long + 1).sort((p, q) => p - q)
    let from = 0
    for (const g of [...gaps, long + DOOR.half]) {
      const to = Math.min(long, g - DOOR.half)
      if (to > from) { const p = (s: number, y: number): number[] => [a.x + along[0] * s, y, a.z + along[1] * s]; out.push(...p(from, 0), ...p(to, 0), ...p(to, WALL), ...p(from, 0), ...p(to, WALL), ...p(from, WALL)) }
      from = g + DOOR.half
    }
  }
  return new Float32Array(out)
}

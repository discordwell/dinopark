/**
 * Unit `breach-core`. A cabin of his gondola from the inside (R294): its own frame, his step against its sides and through its door, and what of
 * him is seen over its side from below. Pure geometry, apart from ride.ts so that the eyes (src/core/ground/sight.ts) can ask it.
 */
import type { Aloft } from '../../contract/ownPark.ts'
import { PLAYER } from '../data/breach.ts'
import { CABIN } from '../data/ownNight.ts'
import * as exact from '../geom/exactMath.ts'
import { sub, type Spot, type Vec2 } from '../geom/vec2.ts'

// x is toward its door, z the way it goes.
export interface Pose extends Spot { readonly facing: number }
export const intoCabin = (p: Pose, at: Vec2): Vec2 => { const [s, c, x, z] = [exact.sin(p.facing), exact.cos(p.facing), at.x - p.x, at.z - p.z]; return { x: x * c - z * s, z: x * s + z * c } }
export const outOfCabin = (p: Pose, at: Vec2): Vec2 => { const [s, c] = [exact.sin(p.facing), exact.cos(p.facing)]; return { x: p.x + at.x * c + at.z * s, z: p.z - at.x * s + at.z * c } }
const B = PLAYER.radius
const INNER = { x: CABIN.half.x - CABIN.wall - B, z: CABIN.half.z - CABIN.wall - B }
const OUTER = { x: CABIN.half.x + B, z: CABIN.half.z + B }

export const isInCabin = (p: Pose, at: Vec2, feet: number): boolean => {
  const l = intoCabin(p, at)
  return Math.abs(l.x) < CABIN.half.x && Math.abs(l.z) < CABIN.half.z && Math.abs(feet - p.y) < 0.6
}
/** The door's half width a body's middle passes through. */
const DOORWAY = CABIN.door - B

/** Along the end of a side by the open door, so far from the doorway, metres: pushing on against it he goes along it to the door, as fast as he pushes. */
const JAMB = 0.5
const toDoor = (z: number, by: number): number => (Math.abs(z) >= DOORWAY + JAMB ? z : Math.sign(z) * Math.max(DOORWAY, Math.abs(z) - by))
const inDoor = (z: number): number => Math.max(-DOORWAY, Math.min(DOORWAY, z))

/**
 * One step beside a cabin or in it, against its sides: through its door while that stands open and he is before it, and no other way. (628, playtest day-6, 2026-12-27: "I walk straight through the walls of the cabin": whoever came
 * within half a metre of the doorway was put in the middle of it, through the end of the side.)
 */
export function besideCabin(p: Pose, from: Vec2, to: Vec2, open: boolean): Vec2 {
  const [a, b] = [intoCabin(p, from), intoCabin(p, to)], before = open && Math.abs(a.z) <= DOORWAY + 1e-6
  const inside = Math.abs(a.x) < CABIN.half.x && Math.abs(a.z) < CABIN.half.z
  if (inside) {
    const z = Math.max(-INNER.z, Math.min(INNER.z, b.z))
    if (before && b.x > INNER.x) return outOfCabin(p, { x: b.x, z: inDoor(z) })
    return outOfCabin(p, { x: Math.max(-INNER.x, Math.min(INNER.x, b.x)), z: open && b.x > INNER.x ? toDoor(z, b.x - INNER.x) : z })
  }
  if (Math.abs(b.x) >= OUTER.x || Math.abs(b.z) >= OUTER.z) return to
  if (open && b.x > 0 && a.x > CABIN.half.x - 1e-6) {
    if (before) return outOfCabin(p, { x: b.x, z: inDoor(b.z) })
    if (Math.abs(a.z) < OUTER.z) return outOfCabin(p, { x: OUTER.x, z: toDoor(b.z, OUTER.x - b.x) })
  }
  // Put out by the side he is nearest: he slides along it, and one that comes in to the deck pushes him before it.
  const out = [{ by: OUTER.x - Math.abs(b.x), to: { x: Math.sign(b.x || 1) * OUTER.x, z: b.z } }, { by: OUTER.z - Math.abs(b.z), to: { x: b.x, z: Math.sign(b.z || 1) * OUTER.z } }].sort((m, n) => m.by - n.by)[0]!.to
  return outOfCabin(p, out)
}

/** How high his feet are in a cabin's door and by it: over its sill, from the floor he comes from (`deck`) to its own and back; null: he is not in the door. */
export function sillAt(p: Pose, at: Vec2, deck: number): number | null {
  const l = intoCabin(p, at), over = CABIN.half.x - CABIN.wall / 2, top = p.y + CABIN.sill
  if (l.x <= INNER.x || l.x >= OUTER.x || Math.abs(l.z) > DOORWAY + 1e-3) return null
  const [floor, share] = l.x > over ? [deck, (OUTER.x - l.x) / (OUTER.x - over)] : [p.y, (l.x - INNER.x) / (over - INNER.x)]
  return floor + (top - floor) * share * share * (3 - 2 * share)
}

/** Whether a line from `eye` to `top` of whoever is in a cabin goes in over its side and under its roof, and not through its side or its floor. */
export function overTheSide(up: Extract<Aloft, { on: 'cabin' }>, eye: Spot, top: Spot): boolean {
  const pose: Pose = { ...up.at, facing: up.facing }, [a, b] = [intoCabin(pose, eye), intoCabin(pose, top)], d = sub(b, a)
  // Where, from 0 at the eye to 1 at him, it comes in through a side.
  let t = 0
  for (const k of ['x', 'z'] as const) {
    const half = CABIN.half[k]
    if (Math.abs(a[k]) <= half) continue
    t = Math.max(t, (Math.sign(a[k]) * half - a[k]) / d[k])
  }
  if (t <= 0) return false
  const y = eye.y + (top.y - eye.y) * t - up.at.y
  return y > CABIN.side && y < CABIN.roof
}

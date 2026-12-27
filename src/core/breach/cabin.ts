/**
 * Unit `breach-core`. A cabin of his gondola from the inside (R294): its own frame, his step against its sides and through its door, and what of
 * him is seen over its side from below. Pure geometry, apart from ride.ts so that the eyes (src/core/ground/sight.ts) can ask it.
 */
import type { Aloft } from '../../contract/ownPark.ts'
import { PLAYER } from '../data/breach.ts'
import { CABIN, CABIN_SWAYS } from '../data/ownNight.ts'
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

/** One step beside a cabin or in it, against its sides: through its door while that stands open, drawn to its middle. */
export function besideCabin(p: Pose, from: Vec2, to: Vec2, open: boolean): Vec2 {
  const [a, b] = [intoCabin(p, from), intoCabin(p, to)]
  const inside = Math.abs(a.x) < CABIN.half.x && Math.abs(a.z) < CABIN.half.z
  if (inside) {
    const z = Math.max(-INNER.z, Math.min(INNER.z, b.z))
    if (open && b.x > INNER.x && Math.abs(z) < DOORWAY + 0.5) return outOfCabin(p, { x: b.x, z: Math.max(-DOORWAY, Math.min(DOORWAY, z)) })
    return outOfCabin(p, { x: Math.max(-INNER.x, Math.min(INNER.x, b.x)), z })
  }
  if (Math.abs(b.x) >= OUTER.x || Math.abs(b.z) >= OUTER.z) return to
  if (open && b.x > 0 && Math.abs(b.z) < DOORWAY + 0.5 && a.x > INNER.x) return outOfCabin(p, { x: b.x, z: Math.max(-DOORWAY, Math.min(DOORWAY, b.z)) })
  // Put out by the side he is nearest: he slides along it, and one that comes in to the deck pushes him before it.
  const out = [{ by: OUTER.x - Math.abs(b.x), to: { x: Math.sign(b.x || 1) * OUTER.x, z: b.z } }, { by: OUTER.z - Math.abs(b.z), to: { x: b.x, z: Math.sign(b.z || 1) * OUTER.z } }].sort((m, n) => m.by - n.by)[0]!.to
  return outOfCabin(p, out)
}

/** How a cabin leans at `t` of its clock, radians: across the way it goes and along it. */
export function swayOf(clip: string, t: number): { readonly across: number; readonly along: number } {
  const [much, often] = CABIN_SWAYS[clip as keyof typeof CABIN_SWAYS] ?? CABIN_SWAYS.dead, x = Math.max(0, t) / 9
  // Stopped in its swing, that dies down.
  const by = clip === 'hold' ? much * (0.35 + 0.65 / (1 + x + (x * x) / 2 + (x * x * x) / 6)) : much
  return { across: by * exact.sin(t * often), along: by * 0.6 * exact.sin(t * often * 0.83 + 1) }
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

import type { GuestView, WalkRun } from '../../../contract/view.ts'

type Point = { x: number; z: number }
export type SirenGuest = Omit<GuestView, 'clip'> & { clip?: GuestView['clip'] | 'flee' }
type Leg = Point & { dx: number; dz: number; start: number; length: number }
const clamp = (x: number, hi = 1) => Math.max(0, Math.min(hi, x))

/** Cache once per ordered public walk layout. Distances are along paving,
 * including turns. A lane stays on the same side of the run on a reversal. */
export function escapeWalks(walks: readonly Pick<WalkRun, 'points'>[]) {
  return walks.map(({ points }) => {
    let distance = 0
    const legs: Leg[] = []
    for (let i = 1; i < points.length; i++) {
      const { x, z } = points[i - 1]!,
        end = points[i]!
      const length = Math.hypot(end.x - x, end.z - z)
      if (length === 0) continue
      legs.push({ x, z, dx: (end.x - x) / length, dz: (end.z - z) / length, length, start: distance })
      distance += length
    }
    const first = points[0],
      last = points.at(-1)
    const loop = first !== undefined && first.x === last?.x && first.z === last.z
    return { legs, distance, loop }
  })
}

function nearest(p: Point, walks: ReturnType<typeof escapeWalks>) {
  let best: { walk: (typeof walks)[number]; leg: Leg; offset: number; lane: number; d: number } | undefined
  for (const walk of walks)
    for (const leg of walk.legs) {
      const { x, z, dx, dz } = leg,
        a = p.x - x,
        b = p.z - z
      const u = clamp(a * dx + b * dz, leg.length)
      const d = Math.hypot(a - dx * u, b - dz * u)
      if (!best || d < best.d) best = { walk, leg, offset: leg.start + u, lane: a * dz - b * dx, d }
    }
  return best
}

/** Evaluate from the original walkers, never last frame's output. The front
 * travels outwards, then the inner lanes clear. Keep order for createCrowd. */
export function scatterGuests(
  guests: readonly GuestView[],
  walks: ReturnType<typeof escapeWalks>,
  animal: Point,
  seconds: number,
  jeep?: Point,
): SirenGuest[] {
  return guests.map((p, i) => {
    const x = p.x - animal.x,
      z = p.z - animal.z,
      d = Math.hypot(x, z)
    const age = seconds - d / 47 - (i % 3) * 0.036
    const responding = d < 55 && age > 0
    if (!responding && (!jeep || Math.hypot(jeep.x - p.x, jeep.z - p.z) > 16)) return p
    const found = nearest(p, walks)
    if (!found || found.d > 6) return p
    const { walk, leg, offset, lane } = found
    const dot = x * leg.dx + z * leg.dz
    const sign = dot === 0 ? (lane < 0 ? -1 : 1) : Math.sign(dot)
    // Leave a lane between the runners and the original point of escape.
    // Ease the last runners to a stop before the unsuspecting walkers.
    const room = walk.loop ? walk.distance / 2 : sign === 1 ? walk.distance - offset : offset
    const limit = Math.min((55 - d) * 0.52, room)
    const step = responding ? clamp(age * 16, limit) : 0
    const travel = offset + sign * step
    const s = walk.loop ? (travel + walk.distance) % walk.distance : travel
    const to = walk.legs.find((l) => l.start + l.length >= s) ?? walk.legs.at(-1)!
    let side = clamp(lane + 3, 6) - 3
    if (jeep) {
      const range = Math.hypot(jeep.x - to.x - (s - to.start) * to.dx, jeep.z - to.z - (s - to.start) * to.dz)
      if (!responding && range >= 14) return p
      side += ((lane < 0 ? -1 : 1) * 3.74 - side) * clamp((14 - range) / 6)
    }
    return {
      x: to.x + (s - to.start) * to.dx + side * to.dz,
      z: to.z + (s - to.start) * to.dz - side * to.dx,
      facing: responding ? Math.atan2(sign * to.dx, sign * to.dz) : p.facing,
      clip: responding ? (step < limit ? 'flee' : 'idle') : p.clip,
      variant: p.variant,
    }
  })
}

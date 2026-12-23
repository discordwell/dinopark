/**
 * Where a dead one comes to lie (2026-12-23; playtest one-1, 715: a raptor shot on a pen's wall hung in the air beside it). Its fall carries its
 * middle a metre or two from where it stood; where that is over a drop, it is held at the lip, and on a slope it lies on the slope.
 */
export interface Flat { readonly x: number; readonly z: number }

/** Two places are the same ground when they are no farther apart up and down than this, metres. */
const SAME = 0.6

/** From where it stood (`own`, its feet at `y`) and where its middle has got to: what its body moves by so that its middle has the same ground under it. */
export function layBy(own: Flat, y: number, middle: Flat, ground: (x: number, z: number) => number): { readonly x: number; readonly y: number; readonly z: number } {
  const here = ground(own.x, own.z)
  // On a deck or a stair, or still in the air, the land under it says nothing.
  if (Math.abs(y - here) > 0.4) return { x: 0, y: 0, z: 0 }
  const [dx, dz] = [middle.x - own.x, middle.z - own.z]
  let share = 1
  while (share > 0 && Math.abs(ground(own.x + dx * share, own.z + dz * share) - here) > SAME) share -= 1 / 16
  const k = Math.max(0, share)
  return { x: dx * (k - 1), y: ground(own.x + dx * k, own.z + dz * k) - y, z: dz * (k - 1) }
}

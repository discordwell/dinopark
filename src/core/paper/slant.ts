/**
 * The builder's own angle on the paper (R445, the owner, 2026-12-27: "the map *must* match the park"; he had asked for "a map that looks a
 * lot like a zoomed out isometric view of your park"): where a place of an area lies on a picture of it taken from the south-east, 45 degrees
 * round and 30 down (PLAN_LOOK.iso), in metres of that picture, x to the right and z down it. A tile is a diamond twice as wide as it is tall.
 */
import type { Vec2 } from '../geom/vec2.ts'

/** Metres of the picture for one of the ground: across it, down it, and for one of height. */
export const SLANT = { across: Math.SQRT1_2, down: Math.SQRT1_2 / 2, up: Math.sqrt(3) / 2 } as const

/** `up`: metres over the lawn. */
export const slanted = (p: Vec2, up = 0): Vec2 => ({ x: (p.x - p.z) * SLANT.across, z: (p.x + p.z) * SLANT.down - up * SLANT.up })

/** The place of the lawn that is seen there. */
export const unslanted = (q: Vec2): Vec2 => {
  const [across, down] = [q.x / SLANT.across, q.z / SLANT.down]
  return { x: (down + across) / 2, z: (down - across) / 2 }
}

/** What a site of so many metres takes of the picture, with nothing on it: its left and right corners, its far one and its near one. */
export const slantBox = (width: number, height: number): { readonly left: number; readonly right: number; readonly top: number; readonly foot: number } => ({
  left: -height * SLANT.across, right: width * SLANT.across, top: 0, foot: (width + height) * SLANT.down,
})

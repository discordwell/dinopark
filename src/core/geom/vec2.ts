import * as exact from './exactMath.ts'

/** A point or direction on the ground plane, in metres. x is east, z is south, as in three.js. */
export interface Vec2 {
  readonly x: number
  readonly z: number
}

/** A place with the height one stands at there, world metres (0: the guests' ground): the same spot can be on a bridge and under it. */
export interface Spot extends Vec2 {
  readonly y: number
}

/** An axis-aligned rectangle on the ground plane. */
export interface Bounds {
  readonly min: Vec2
  readonly max: Vec2
}

export const vec2 = (x: number, z: number): Vec2 => ({ x, z })
export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, z: a.z + b.z })
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, z: a.z - b.z })
export const scale = (a: Vec2, k: number): Vec2 => ({ x: a.x * k, z: a.z * k })
export const dot = (a: Vec2, b: Vec2): number => a.x * b.x + a.z * b.z
export const length = (a: Vec2): number => exact.hypot2(a.x, a.z)
export const distance = (a: Vec2, b: Vec2): number => exact.hypot2(a.x - b.x, a.z - b.z)
export const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })

/** `a` scaled to length 1, or the zero vector when `a` is zero. */
export function normalize(a: Vec2): Vec2 {
  const l = length(a)
  return l === 0 ? { x: 0, z: 0 } : { x: a.x / l, z: a.z / l }
}

/**
 * The way a viewer with this yaw faces. Yaw is the three.js rotation about +Y: 0 faces -z and a
 * positive yaw turns left (counter-clockwise seen from above).
 */
export const forward = (yaw: number): Vec2 => ({ x: -exact.sin(yaw), z: -exact.cos(yaw) })
/** The viewer's right hand for this yaw. */
export const right = (yaw: number): Vec2 => ({ x: exact.cos(yaw), z: -exact.sin(yaw) })

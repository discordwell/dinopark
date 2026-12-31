import { type Mesh, Vector3 } from 'three'
import { Cut, tile, type Press, type V } from '../ink.ts'
import { DIGITS, type Digit, type HandPose } from './bones.ts'

/**
 * A hand as whoever draws it gives it: points that `bend` moves, facets between them, a colour at every point. At 180 rows a hand 35 cm from the eye has a point of these every two or three pixels, so what is
 * painted at the points is what a painted texture would be: light and dark run from one to the next.
 */
export interface DrawnHand {
  /** Three numbers a point, metres, the right hand's own frame (bones.ts). */
  readonly at: Float32Array
  /** Three points a facet, counterclockwise as seen from outside the right hand. */
  readonly facets: readonly (readonly [number, number, number])[]
  /** Red, green, blue a point, 0 to 1, as ink on paper. For an edge between two colours lay two points on one place. */
  readonly ink: Float32Array
  /** Which facets are each digit's, from and to: past its knuckle, and the thumb's past the ball of the hand. */
  readonly digits: Readonly<Record<Digit, readonly [number, number]>>
  /** The points of each digit's ball, that lie on what it holds. */
  readonly balls: Readonly<Record<Digit, readonly number[]>>
  /** How soft its facets run into one another: 0 each flat, 1 round. */
  readonly soft: number
  /** Moves the points. `arm`: the way from the wrist to the elbow, a unit long, the right hand's frame: straight on it is (0, -1, 0). */
  bend(pose: HandPose, arm: Vector3): void
}

/** One hand's mesh: `write` bends it. */
export interface HandMesh {
  readonly mesh: Mesh
  /** Which of the mesh's corners are each digit's, from and to. */
  readonly digits: Readonly<Record<Digit, readonly [number, number]>>
  /** The corners on the ball of each digit. */
  readonly balls: Readonly<Record<Digit, readonly number[]>>
  /** `arm`: the way from the wrist to the elbow in the hand's own frame; absent, straight on. */
  write(pose: HandPose, arm?: Vector3): void
}

const STRAIGHT = new Vector3(0, -1, 0)

/** The mesh of a drawn hand: `side` 1 the right one, -1 the left, which is the right one turned over. */
export function meshOf(press: Press, side: 1 | -1, drawn: DrawnHand): HandMesh {
  const cut = new Cut(press), zero: V = [0, 0, 0], { at, facets, ink, soft } = drawn
  cut.surface = tile.enamel
  for (let i = 0; i < facets.length; i++) cut.tri('#ffffff', zero, zero, zero)
  const mesh = cut.finish(false)
  mesh.frustumCulled = false
  const position = mesh.geometry.getAttribute('position'), normal = mesh.geometry.getAttribute('normal'), paint = mesh.geometry.getAttribute('paint')
  const [to, turned, inked] = [position.array, normal.array, paint.array] as [Float32Array, Float32Array, Float32Array]
  // The left hand's corners go round the other way.
  const order = Uint16Array.from(facets.flatMap(([a, b, c]) => (side > 0 ? [a, b, c] : [a, c, b]))), n = order.length
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) inked[i * 4 + k] = ink[order[i]! * 3 + k]!
  const round = new Float32Array(at.length), flat = new Float32Array(n), arm_ = new Vector3()
  const corners = Object.fromEntries(DIGITS.map((d) => [d, [drawn.digits[d][0] * 3, drawn.digits[d][1] * 3]])) as unknown as HandMesh['digits']
  const balls = Object.fromEntries(DIGITS.map((d) => { const on = new Set(drawn.balls[d]); return [d, [...order.keys()].filter((i) => on.has(order[i]!))] })) as unknown as HandMesh['balls']
  const write = (pose: HandPose, arm: Vector3 = STRAIGHT): void => {
    drawn.bend(pose, arm_.set(arm.x * side, arm.y, arm.z))
    round.fill(0)
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [order[i]! * 3, order[i + 1]! * 3, order[i + 2]! * 3]
      const ux = (at[b]! - at[a]!) * side, uy = at[b + 1]! - at[a + 1]!, uz = at[b + 2]! - at[a + 2]!, vx = (at[c]! - at[a]!) * side, vy = at[c + 1]! - at[a + 1]!, vz = at[c + 2]! - at[a + 2]!
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, long = Math.hypot(x, y, z) || 1
      flat[i] = x / long
      flat[i + 1] = y / long
      flat[i + 2] = z / long
      // A large facet has more to say about how its corners are turned than a small one.
      for (const p of [a, b, c]) { round[p]! += x; round[p + 1]! += y; round[p + 2]! += z }
    }
    for (let p = 0; p < round.length; p += 3) { const long = Math.hypot(round[p]!, round[p + 1]!, round[p + 2]!) || 1; round[p]! /= long; round[p + 1]! /= long; round[p + 2]! /= long }
    for (let i = 0; i < n; i++) {
      const p = order[i]! * 3, f = i - (i % 3), x = flat[f]! + (round[p]! - flat[f]!) * soft, y = flat[f + 1]! + (round[p + 1]! - flat[f + 1]!) * soft, z = flat[f + 2]! + (round[p + 2]! - flat[f + 2]!) * soft, long = Math.hypot(x, y, z) || 1
      to[i * 3] = at[p]! * side
      to[i * 3 + 1] = at[p + 1]!
      to[i * 3 + 2] = at[p + 2]!
      turned[i * 3] = x / long
      turned[i * 3 + 1] = y / long
      turned[i * 3 + 2] = z / long
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  return { mesh, digits: corners, balls, write }
}

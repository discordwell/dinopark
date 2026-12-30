/**
 * What can be seen in this picture, asked before it is drawn: whoever and whatever is behind him who looks, or off the window's edge, need not be posed, nor its shadow laid. three asks the same of a mesh
 * when all of that has been done already.
 */
import { Box3, Frustum, Matrix4, Sphere, type Camera } from 'three'

/** A place on the ground that is looked at besides, through another lens after the picture (an animal's card, a cabin's window), and metres round it. */
export interface Spot { readonly x: number; readonly z: number; readonly r: number }
export interface Sight {
  /** Through this lens from now on, and at these places too. The scene's metres. */
  look(lens: Camera, also?: readonly Spot[]): void
  /** Whether anything within `r` metres of a place on the ground may be seen. */
  sees(x: number, z: number, r: number): boolean
  /** Whether anything may be that stands on a rectangle of ground, as high as anything stands here. */
  seesOver(x0: number, z0: number, x1: number, z1: number): boolean
}

/** Metres down to the lowest ground, and up to the highest thing that stands. */
const LOW = -14, HIGH = 90

export function createSight(): Sight {
  const all = new Frustum(), seen = new Matrix4(), at = new Sphere(), box = new Box3()
  let spots: readonly Spot[] = []
  return {
    look(lens, also = []) {
      lens.updateMatrixWorld()
      all.setFromProjectionMatrix(seen.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse))
      spots = also
    },
    sees(x, z, r) {
      at.center.set(x, 0, z)
      at.radius = r
      return all.intersectsSphere(at) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r)
    },
    seesOver(x0, z0, x1, z1) {
      box.min.set(x0, LOW, z0)
      box.max.set(x1, HIGH, z1)
      return all.intersectsBox(box) || spots.some((s) => s.x + s.r > x0 && s.x - s.r < x1 && s.z + s.r > z0 && s.z - s.r < z1)
    },
  }
}

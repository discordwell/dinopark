import * as T from 'three'

/** Places in one row of the picture; press.ts reads it by the same number. */
export const ROW = 64

/** Where each of many things is, as a picture the card reads (press.ts, `placeOf`): four dots of it are one thing's matrix. */
export function createPlaces(count: number) {
  const rows = Math.max(1, Math.ceil(count / ROW)), all = new Float32Array(ROW * rows * 16), picture = new T.DataTexture(all, ROW * 4, rows, T.RGBAFormat, T.FloatType)
  return {
    picture,
    set(i: number, at: T.Matrix4): void { at.toArray(all, i * 16) },
    /** Nowhere: a point, which draws nothing. */
    none(i: number): void { all.fill(0, i * 16, i * 16 + 15); all[i * 16 + 15] = 1 },
    /** The scene's matrices by the metres of whatever `drawn` hangs in, which stands somewhere and is not turned. */
    from(drawn: T.Object3D): (into: T.Matrix4, world: T.Matrix4) => T.Matrix4 {
      const { elements } = drawn.matrixWorld, x = elements[12]!, y = elements[13]!, z = elements[14]!
      return (into, world) => { into.copy(world); into.elements[12]! -= x; into.elements[13]! -= y; into.elements[14]! -= z; return into }
    },
    /** All of them are told: the card is given the picture. */
    told(): void { picture.needsUpdate = true },
    dispose(): void { picture.dispose() },
  }
}

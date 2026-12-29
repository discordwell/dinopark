import * as T from 'three'
import { lookStock } from './press.ts'

/** Whether anything within `r` metres of a place on the ground can be seen now, in the metres the shadow is cut in. */
export type Sees = (x: number, z: number, r: number) => boolean
/** Metres of ground a shadow goes out for each metre of height, at the most (the shadow's own shader, with the sun as it stands by day). */
const FALL = 0.8

/**
 * One stencil submission for a patch of scenery. Pass world roots once, after placement.
 * Keep moving roots in a second pass and refresh it after posing. Shares the stencil with
 * every other patch. Source meshes keep their original one-call opaque materials.
 */
export function shadowPass(roots: readonly T.Object3D[]) {
  const casters: T.Mesh[] = []
  let count = 0
  for (const root of roots) {
    root.traverseVisible((o) => {
      if (!(o instanceof T.Mesh) || !o.geometry.userData.casts) return
      casters.push(o)
      count += (o instanceof T.InstancedMesh ? o.count : 1) * o.geometry.userData.casts
    })
  }
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geometry.setAttribute('position', position)
  const mesh = new T.Mesh(geometry, lookStock('builder').shadow!)
  mesh.renderOrder = 2
  const matrix = new T.Matrix4()
  const sphere = new T.Sphere(), reach = new T.Sphere()
  const out = position.array as Float32Array
  /** `sees`: whatever throws its shadow out of sight is left out; without it all are laid. */
  function update(sees?: Sees) {
    for (const root of roots) root.updateWorldMatrix(true, true)
    let next = 0
    for (const source of casters) {
      if (sees && !(source instanceof T.InstancedMesh)) {
        const g = source.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        reach.copy(g.boundingSphere!).applyMatrix4(source.matrixWorld)
        if (!sees(reach.center.x, reach.center.z, reach.radius + FALL * (Math.max(0, reach.center.y) + reach.radius))) continue
      }
      // The casters' own Float32 positions (ink.ts), read and written in place: the same arithmetic as
      // Vector3.applyMatrix4 without a call per vertex (round five: the moving pass was most of the crowd's frame).
      const from = ((source.geometry.userData.silhouette ?? source.geometry.getAttribute('position')) as T.BufferAttribute).array as Float32Array
      const casts: number = source.geometry.userData.casts
      const copies = source instanceof T.InstancedMesh ? source.count : 1
      for (let i = 0; i < copies; i++) {
        if (source instanceof T.InstancedMesh) {
          source.getMatrixAt(i, matrix)
          // One that is nowhere (batches.ts) has no shadow.
          if (matrix.elements[5] === 0 && matrix.elements[4] === 0 && matrix.elements[6] === 0) continue
          matrix.premultiply(source.matrixWorld)
        } else matrix.copy(source.matrixWorld)
        const e = matrix.elements
        const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e3 = e[3]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e7 = e[7]!
        const e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e11 = e[11]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!, e15 = e[15]!
        for (let j = 0; j < casts; j++) {
          const x = from[j * 3]!, y = from[j * 3 + 1]!, z = from[j * 3 + 2]!
          const w = 1 / (e3 * x + e7 * y + e11 * z + e15)
          out[next++] = (e0 * x + e4 * y + e8 * z + e12) * w
          out[next++] = (e1 * x + e5 * y + e9 * z + e13) * w
          out[next++] = (e2 * x + e6 * y + e10 * z + e14) * w
        }
      }
    }
    // Only what is laid is sent to the card and drawn.
    geometry.setDrawRange(0, next / 3)
    position.clearUpdateRanges()
    if (next < out.length) position.addUpdateRange(0, next)
    position.needsUpdate = next > 0
    // BufferGeometry.computeBoundingSphere's sums (box centre, then the farthest vertex), over the stored values.
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let k = 0; k < next; k += 3) {
      const x = out[k]!, y = out[k + 1]!, z = out[k + 2]!
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z)
      x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z)
    }
    const empty = next === 0
    const cx = empty ? 0 : (x0 + x1) * 0.5, cy = empty ? 0 : (y0 + y1) * 0.5, cz = empty ? 0 : (z0 + z1) * 0.5
    let far = 0
    for (let k = 0; k < next; k += 3) {
      const dx = cx - out[k]!, dy = cy - out[k + 1]!, dz = cz - out[k + 2]!
      far = Math.max(far, dx * dx + dy * dy + dz * dz)
    }
    sphere.center.set(cx, cy, cz)
    sphere.radius = Math.sqrt(far) + 16 // allow for projection at the patch edges
    geometry.boundingSphere = sphere
  }
  update()
  return { mesh, update, dispose: () => geometry.dispose() }
}

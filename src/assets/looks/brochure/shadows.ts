import * as T from 'three'
import { lookStock } from './press.ts'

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
  const matrix = new T.Matrix4(),
    p = new T.Vector3()
  function update() {
    for (const root of roots) root.updateWorldMatrix(true, true)
    let next = 0
    for (const source of casters) {
      const attr = source.geometry.userData.silhouette ?? source.geometry.getAttribute('position')
      const copies = source instanceof T.InstancedMesh ? source.count : 1
      for (let i = 0; i < copies; i++) {
        if (source instanceof T.InstancedMesh) {
          source.getMatrixAt(i, matrix)
          matrix.premultiply(source.matrixWorld)
        } else matrix.copy(source.matrixWorld)
        for (let j = 0; j < source.geometry.userData.casts; j++) {
          p.fromBufferAttribute(attr, j).applyMatrix4(matrix)
          position.setXYZ(next++, p.x, p.y, p.z)
        }
      }
    }
    position.needsUpdate = true
    geometry.computeBoundingSphere()
    geometry.boundingSphere!.radius += 16 // allow for projection at the patch edges
  }
  update()
  return { mesh, update, dispose: () => geometry.dispose() }
}

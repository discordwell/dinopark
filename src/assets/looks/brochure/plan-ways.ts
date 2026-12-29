import { InstancedMesh, Mesh, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lookStock } from './press.ts'

// Each strip has its own turns and painted crossings. Only these rigid
// day cuts use world space throughout, with no local draw hooks.
const ways = new Set([
  'ground.path', 'ground.service-road', 'staff.tunnel', 'ground.water', 'ground.ridge',
  'ground.forest', 'fence.service', 'prop.repair', 'prop.trample',
])

/** Wide plan only, where a tunnel has no glass (staffway/seam.ts, `far`). After sync and shadowPass, on the identity still
 * group. Restore before the next layout, shadow rebuild or close view. */
export function batchWays(root: Object3D) {
  const stock = lookStock('builder').stock
  const sources: Mesh[] = []
  root.updateWorldMatrix(true, true)
  root.traverseVisible(o => {
    if (!(o instanceof Mesh) || o instanceof InstancedMesh || o.material !== stock) return
    if (ways.has(o.name) || o.parent?.name === 'fence.service') sources.push(o)
  })
  if (!sources.length) return { dispose() {} }
  const pieces = sources.map(o => o.geometry.clone().applyMatrix4(o.matrixWorld))
  const batch = new Mesh(mergeGeometries(pieces), stock)
  for (const piece of pieces) piece.dispose()
  for (const o of sources) o.visible = false
  root.add(batch)
  return {
    dispose() {
      batch.removeFromParent()
      batch.geometry.dispose()
      for (const o of sources) o.visible = true
    },
  }
}

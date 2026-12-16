import { type BufferGeometry, InstancedMesh, Mesh, type Object3D } from 'three'

export interface Cost {
  triangles: number
  calls: number
}

/** Full asset inventory, independent of camera culling and the shadow pass. */
export function meshCost(root: Object3D): Cost {
  const total = { triangles: 0, calls: 0 }
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const geometry: BufferGeometry = node.geometry, material = node.material
    const vertices = Array.isArray(material)
      ? geometry.groups.reduce((sum, group) => sum + group.count, 0)
      : geometry.index?.count ?? geometry.getAttribute('position').count
    total.triangles += vertices / 3 * (node instanceof InstancedMesh ? node.count : 1)
    total.calls += Array.isArray(material) ? geometry.groups.length : 1
  })
  return total
}

import { Box3, InstancedMesh, Matrix4, Mesh, Object3D, Vector3 } from 'three'

// Three's instanced bounding boxes include the corners of a rotated box.
// Measure the actual toes, crest and barrel, including the hidden side.
export function bounds(root: Object3D) {
  const box = new Box3(), m = new Matrix4(), v = new Vector3()
  root.updateWorldMatrix(true, true)
  root.traverseVisible(node => {
    if (!(node instanceof Mesh)) return
    const points = node.geometry.getAttribute('position')
    const count = node instanceof InstancedMesh ? node.count : 1
    for (let i = 0; i < count; i++) {
      if (node instanceof InstancedMesh) {
        node.getMatrixAt(i, m)
        m.premultiply(node.matrixWorld)
      } else m.copy(node.matrixWorld)
      for (let j = 0; j < points.count; j++) box.expandByPoint(v.fromBufferAttribute(points, j).applyMatrix4(m))
    }
  })
  return box
}

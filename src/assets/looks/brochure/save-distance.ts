import { InstancedMesh, Matrix4, Mesh, Triangle, Vector3, type Object3D } from 'three'

// For the proof and tests only. A vertex-only check misses the interior
// of a long face and a bounding box can put the wrong corner at the eye.
export function nearestSurface(root: Object3D, eye: Vector3) {
  root.updateWorldMatrix(true, true)
  const matrix = new Matrix4(), face = new Triangle(), point = new Vector3()
  let nearest = Infinity
  root.traverseVisible(mesh => {
    if (!(mesh instanceof Mesh)) return
    const p = mesh.geometry.getAttribute('position')
    const index = mesh.geometry.index
    const count = mesh instanceof InstancedMesh ? mesh.count : 1
    for (let i = 0; i < count; i++) {
      if (mesh instanceof InstancedMesh) {
        mesh.getMatrixAt(i, matrix)
        matrix.premultiply(mesh.matrixWorld)
      } else matrix.copy(mesh.matrixWorld)
      const vertex = (v: Vector3, j: number) =>
        v.fromBufferAttribute(p, index ? index.getX(j) : j).applyMatrix4(matrix)
      for (let j = 0; j < (index?.count ?? p.count); j += 3) {
        vertex(face.a, j)
        vertex(face.b, j + 1)
        vertex(face.c, j + 2)
        face.closestPointToPoint(eye, point)
        nearest = Math.min(nearest, point.distanceToSquared(eye))
      }
    }
  })
  return Math.sqrt(nearest)
}

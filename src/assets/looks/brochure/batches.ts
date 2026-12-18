import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'

/** Pass detached roots in world space. Identical keys must have the same geometry and
 * visibility. Guest torsos share by cut and limbs by joint. Both take their ink at batch creation.
 * Keep the sources until disposal, call update after posing. */
export function batchCopies(copies: readonly { key: string; asset: AssetInstance }[]) {
  const root = new T.Group()
  const parts = new Map<string, T.Mesh[]>()
  for (const { key, asset } of copies) {
    let index = 0
    asset.root.traverseVisible((node) => {
      if (!(node instanceof T.Mesh)) return
      const part = key === 'person.guest' ? node.name : key + '#' + index++
      const group = parts.get(part) ?? []
      group.push(node)
      parts.set(part, group)
    })
  }
  const matrix = new T.Matrix4()
  const folded = new T.Color(0, 0, 0), flushed = new T.Color(1, 0, 0)
  const batches = Array.from(parts.values(), (sources) => {
    const { geometry, material } = sources[0]!
    const count = sources.reduce((n, part) => n + (part instanceof T.InstancedMesh ? part.count : 1), 0)
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.name = sources[0]!.name
    sources.forEach((source, i) => {
      if (source.userData.skin)
        mesh.setColorAt(i, new T.Color().setHex(source.userData.skin, T.LinearSRGBColorSpace))
    })
    root.add(mesh)
    return { mesh, sources }
  })
  function update() {
    for (const { asset } of copies) asset.root.updateMatrixWorld(true)
    for (const { mesh, sources } of batches) {
      let i = 0
      for (const part of sources) {
        if (part instanceof T.InstancedMesh) {
          for (let j = 0; j < part.count; j++) {
            part.getMatrixAt(j, matrix)
            mesh.setMatrixAt(i++, matrix.premultiply(part.matrixWorld))
          }
        } else {
          // Different members of one pack may be feeding, warning or dead.
          if (part.userData.flushed !== undefined) {
            mesh.setColorAt(i, part.userData.flushed ? flushed : folded)
            mesh.instanceColor!.needsUpdate = true
          }
          mesh.setMatrixAt(i++, part.matrixWorld)
        }
      }
      refresh(mesh)
    }
  }
  update()
  return {
    root,
    update,
    dispose() {
      for (const { mesh } of batches) mesh.dispose()
    },
  }
}

/** One rigid topology, including nested instances such as pairs of legs. */
export function batchPack(animals: readonly AssetInstance[]) {
  return batchCopies(animals.map(asset => ({ key: 'pack', asset })))
}

export function refresh(mesh: T.InstancedMesh) {
  mesh.instanceMatrix.needsUpdate = true
  mesh.boundingBox = null
  mesh.computeBoundingSphere()
}

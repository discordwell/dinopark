import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'

/** Pass detached roots in world space. Identical keys must have the same geometry and
 * visibility. Guest torsos share by outfit and limbs by joint across all four outfits.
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
  const batches = Array.from(parts.values(), (sources) => {
    const { geometry, material } = sources[0]!
    const mesh = new T.InstancedMesh(geometry, material, sources.length)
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
      sources.forEach((node, i) => mesh.setMatrixAt(i, node.matrixWorld))
      mesh.instanceMatrix.needsUpdate = true
      mesh.boundingBox = null
      mesh.computeBoundingSphere()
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

import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'

/** Pass detached roots in world space. Identical keys must have the same geometry and
 * visibility. Guest torsos share by cut and limbs by joint. Both take their ink at batch creation.
 * Keep the sources until disposal, call update after posing. */
/** Nowhere: a copy put there is a point, and draws nothing. */
const NOWHERE = new T.Matrix4().makeScale(0, 0, 0)
export function batchCopies(copies: readonly { key: string; asset: AssetInstance }[]) {
  const root = new T.Group()
  const parts = new Map<string, T.Mesh[]>(), owners = new Map<string, number[]>()
  for (const [copy, { key, asset }] of copies.entries()) {
    let index = 0
    asset.root.traverseVisible((node) => {
      if (!(node instanceof T.Mesh)) return
      const part = key === 'person.guest' ? node.name : key + '#' + index++
      const group = parts.get(part) ?? []
      group.push(node)
      parts.set(part, group)
      owners.set(part, [...(owners.get(part) ?? []), copy])
    })
  }
  const matrix = new T.Matrix4()
  const folded = new T.Color(0, 0, 0), flushed = new T.Color(1, 0, 0)
  const batches = Array.from(parts, ([part, sources]) => {
    const { geometry, material } = sources[0]!
    const count = sources.reduce((n, part) => n + (part instanceof T.InstancedMesh ? part.count : 1), 0)
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.name = sources[0]!.name
    sources.forEach((source, i) => {
      if (source.userData.skin)
        mesh.setColorAt(i, new T.Color().setHex(source.userData.skin, T.LinearSRGBColorSpace))
    })
    root.add(mesh)
    return { mesh, sources, of: owners.get(part)! }
  })
  /** Of each copy: it is where its asset is, it has just been put nowhere, or it was there already. */
  const HERE = 0, GOES = 1, GONE = 2, STAYS = 3, state = new Uint8Array(copies.length)
  let placed = false
  /**
   * `unseen`: the copies nobody can see now, which are put nowhere and cost nothing till they can be. Left out, all are drawn, and the card's library is told how far they reach.
   * `stays`: those that are left in this picture as they were drawn in the last.
   */
  function update(unseen?: (copy: number) => boolean, stays?: (copy: number) => boolean) {
    for (let k = 0; k < copies.length; k++) {
      if (unseen?.(k)) state[k] = state[k] === HERE || state[k] === STAYS ? GOES : GONE
      else if ((state[k] === HERE || state[k] === STAYS) && placed && stays?.(k)) state[k] = STAYS
      else { state[k] = HERE; copies[k]!.asset.root.updateMatrixWorld(true) }
    }
    placed = true
    const none = unseen !== undefined && state.every((is) => is === GOES || is === GONE)
    for (const { mesh, sources, of } of batches) {
      let i = 0, changed = false
      for (let s = 0; s < sources.length; s++) {
        const part = sources[s]!, is = state[of[s]!]!, many = part instanceof T.InstancedMesh ? part.count : 1
        if (is === GONE || is === STAYS) { i += many; continue }
        changed = true
        if (is === GOES) { for (let j = 0; j < many; j++) mesh.setMatrixAt(i++, NOWHERE); continue }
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
      // Whoever says who is unseen has looked already. With nobody to be seen there is nothing to draw; but it stays among what is visible, for a shadow is cut from that.
      mesh.frustumCulled = unseen === undefined
      mesh.layers.mask = none ? 0 : 1
      if (unseen === undefined) refresh(mesh)
      else if (changed) mesh.instanceMatrix.needsUpdate = true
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

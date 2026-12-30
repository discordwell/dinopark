import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'

/** Pass detached roots in world space. Identical keys must have the same geometry and
 * visibility. Guest torsos share by cut and limbs by joint. Both take their ink at batch creation.
 * Keep the sources until disposal, call update after posing. */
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
    // Those who can be seen come first in its list, and it is no longer than they are many (`count`): of whoever is not in it the card works out nothing. `slot`: where in it each is, -1: not; `who`: who is there.
    const slot = Int32Array.from({ length: count }, (_, i) => i), who = Int32Array.from(slot)
    mesh.name = sources[0]!.name
    sources.forEach((source, i) => {
      if (source.userData.skin)
        mesh.setColorAt(i, new T.Color().setHex(source.userData.skin, T.LinearSRGBColorSpace))
    })
    root.add(mesh)
    return { mesh, sources, of: owners.get(part)!, slot, who, tones: mesh.instanceColor?.array.slice() ?? null }
  })
  type Batch = (typeof batches)[number]
  /** One more in the list, or one less: the last of it takes his place. */
  const comes = ({ mesh, slot, who, tones }: Batch, i: number): number => {
    const k = mesh.count++
    slot[i] = k
    who[k] = i
    if (tones) { mesh.instanceColor!.array.set(tones.subarray(i * 3, i * 3 + 3), k * 3); mesh.instanceColor!.needsUpdate = true }
    return k
  }
  const goes = ({ mesh, slot, who }: Batch, i: number): void => {
    const k = slot[i]!, last = --mesh.count, other = who[last]!
    slot[i] = -1
    if (k === last) return
    slot[other] = k
    who[k] = other
    mesh.instanceMatrix.array.copyWithin(k * 16, last * 16, last * 16 + 16)
    if (mesh.instanceColor) { mesh.instanceColor.array.copyWithin(k * 3, last * 3, last * 3 + 3); mesh.instanceColor.needsUpdate = true }
  }
  /** Of each copy: it is where its asset is, it has just gone, or it was gone already. */
  const HERE = 0, GOES = 1, GONE = 2, STAYS = 3, state = new Uint8Array(copies.length)
  let placed = false
  /**
   * `unseen`: the copies nobody can see now, which are drawn nowhere and cost nothing till they can be. Left out, all are drawn, and the card's library is told how far they reach.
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
    for (const batch of batches) {
      const { mesh, sources, of, slot } = batch
      let i = 0, changed = false
      for (let s = 0; s < sources.length; s++) {
        const part = sources[s]!, is = state[of[s]!]!, many = part instanceof T.InstancedMesh ? part.count : 1
        if (is === GONE || is === STAYS) { i += many; continue }
        changed = true
        if (is === GOES) { for (let j = 0; j < many; j++, i++) if (slot[i]! >= 0) goes(batch, i); continue }
        if (part instanceof T.InstancedMesh) {
          for (let j = 0; j < part.count; j++) {
            part.getMatrixAt(j, matrix)
            mesh.setMatrixAt(slot[i]! < 0 ? comes(batch, i) : slot[i]!, matrix.premultiply(part.matrixWorld))
            i++
          }
        } else {
          const k = slot[i]! < 0 ? comes(batch, i) : slot[i]!
          // Different members of one pack may be feeding, warning or dead.
          if (part.userData.flushed !== undefined) {
            mesh.setColorAt(k, part.userData.flushed ? flushed : folded)
            mesh.instanceColor!.needsUpdate = true
          }
          mesh.setMatrixAt(k, part.matrixWorld)
          i++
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

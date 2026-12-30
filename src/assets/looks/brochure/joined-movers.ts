import * as T from 'three'
import { byStretches } from '../../../gfx/form/bySize.ts'
import type { Stretch } from '../../../gfx/form/laid.ts'
import { createPlaces } from './places.ts'
import { lookStock } from './press.ts'

/** What a corner of the look's stock is told by, and how many numbers each takes; a cut that lacks one has nothing there. */
const TOLD = { position: 3, normal: 3, uv: 2, paint: 4, pelt: 4 } as const
type Name = keyof typeof TOLD
const NAMES = Object.keys(TOLD) as Name[]
/** What that one mesh is called, for whoever reads what stands there and not what is drawn. */
export const MOVES_JOINED = 'what moves, joined'
/** The corners of a cut that are bent in every picture are not worth taking over in each: such a one is drawn by itself. */
const BENDS = 3
/** Of a cut that is there more often than this at once there is a crowd, which is one call already. */
const CROWD = 8

interface Joined {
  readonly source: T.Mesh
  readonly geometry: T.BufferGeometry
  readonly at: number
  readonly corners: number
  /** Its first place, and how many times it is there: a pair of legs is one cut twice. */
  readonly first: number
  readonly copies: number
  /** How often each of its lists had been changed when it was last taken over. */
  readonly versions: number[]
  bent: number
}
const listOf = (g: T.BufferGeometry, name: Name): T.BufferAttribute | undefined => g.getAttribute(name) as T.BufferAttribute | undefined

/**
 * All that moves under `root` part by part (animals, keepers, gates), drawn in one submission: a keeper is seven parts and an animal twenty, and each was a call of its own. Their corners lie on the card in
 * one list, and in a picture the page says only where each part is (places.ts). The parts stay where they hang, posed and asked as ever, only they are not drawn themselves. To be made again when who is
 * under the root changes; `update` after they were posed, which says whether it still fits.
 */
export function joinMovers(root: T.Object3D) {
  const { stock, stockAt } = lookStock('builder'), parts: Joined[] = []
  let corners = 0, count = 0
  root.traverseVisible((o) => {
    // Neither a crowd, nor a board that turns to whoever looks, nor what is laid over a picture.
    if (!(o instanceof T.Mesh) || (o instanceof T.InstancedMesh && (o.instanceMatrix.count > CROWD || o.instanceColor)) || o.material !== stock || o.renderOrder !== 0 || Object.hasOwn(o, 'onBeforeRender') || o.layers.mask !== 1 || o.geometry.userData.bends) return
    const g = o.geometry as T.BufferGeometry, n = g.index ? 0 : listOf(g, 'position')?.count ?? 0
    if (!n || g.drawRange.start !== 0 || g.drawRange.count < n) return
    const copies = o instanceof T.InstancedMesh ? o.instanceMatrix.count : 1
    parts.push({ source: o, geometry: g, at: corners, corners: n, first: count, copies, versions: NAMES.map((name) => listOf(g, name)?.version ?? 0), bent: 0 })
    corners += n * copies
    count += copies
  })
  if (parts.length < 2) return null
  const geometry = new T.BufferGeometry(), lists = NAMES.map((name) => new T.BufferAttribute(new Float32Array(corners * TOLD[name]), TOLD[name])), of = new T.BufferAttribute(new Float32Array(corners), 1)
  NAMES.forEach((name, i) => geometry.setAttribute(name, lists[i]!))
  geometry.setAttribute('of', of)
  const take = (p: Joined, i: number): void => {
    const name = NAMES[i]!, from = listOf(p.geometry, name), size = TOLD[name], into = lists[i]!.array as Float32Array
    if (!from) return
    if (from.array instanceof Float32Array && from.itemSize === size) into.set(from.array.subarray(0, p.corners * size), p.at * size)
    else for (let k = 0; k < p.corners; k++) for (let c = 0; c < size; c++) into[(p.at + k) * size + c] = c < from.itemSize ? from.getComponent(k, c) : 0
    for (let j = 1; j < p.copies; j++) into.copyWithin((p.at + j * p.corners) * size, p.at * size, (p.at + p.corners) * size)
  }
  for (const p of parts) { NAMES.forEach((_, i) => take(p, i)); for (let j = 0; j < p.copies; j++) (of.array as Float32Array).fill(p.first + j, p.at + j * p.corners, p.at + (j + 1) * p.corners) }
  const places = createPlaces(count), material = stockAt!(places.picture), mesh = new T.Mesh(geometry, material)
  mesh.name = MOVES_JOINED
  mesh.frustumCulled = false
  for (const { source } of parts) source.layers.mask = 0
  /** It hangs under the root yet and nothing over it is hidden. */
  const there = (o: T.Object3D): boolean => { for (let p: T.Object3D | null = o; p; p = p.parent) { if (p === root) return true; if (!p.visible) return false } return false }
  const at = new T.Matrix4(), one = new T.Matrix4(), now: Stretch[] = [], reach = new T.Sphere(), foot = new T.Vector3()
  // Whose each part is: the parts of one animal follow one another, and it is in the picture or it is not. How far it reaches from its own foot, it says as it is joined; and half as far again, for it moves.
  interface Owner { readonly root: T.Object3D; readonly from: number; to: number; reach: number }
  const owners: Owner[] = []
  root.updateWorldMatrix(true, true)
  parts.forEach(({ source }, i) => {
    let own: T.Object3D = source
    while (own.parent && own.parent !== root) own = own.parent
    let last = owners.at(-1)
    if (last?.root !== own) owners.push((last = { root: own, from: i, to: i, reach: 0 }))
    last.to = i + 1
    foot.setFromMatrixPosition(own.matrixWorld)
    if (!source.geometry.boundingSphere) source.geometry.computeBoundingSphere()
    for (let j = 0; j < (source instanceof T.InstancedMesh ? source.instanceMatrix.count : 1); j++) {
      reach.copy(source.geometry.boundingSphere!)
      if (source instanceof T.InstancedMesh) { source.getMatrixAt(j, one); reach.applyMatrix4(one) }
      reach.applyMatrix4(source.matrixWorld)
      last.reach = Math.max(last.reach, (reach.center.distanceTo(foot) + reach.radius) * 1.5 + 1)
    }
  })
  // Of who is hidden, or out of the picture, no corner is worked out.
  byStretches(mesh, (seen) => {
    now.length = 0
    for (const { root: own, from, to, reach: r } of owners) {
      reach.center.setFromMatrixPosition(own.matrixWorld)
      reach.radius = r
      if (seen.intersectsSphere(reach)) for (let i = from; i < to; i++) if (is_[i]) { const p = parts[i]!; now.push({ from: p.at, count: p.corners * (p.source instanceof T.InstancedMesh ? p.source.count : 1) }) }
    }
    return now
  })
  const is_ = new Uint8Array(parts.length)
  // Whoever is joined whole need not be gone through for what is to be drawn.
  const mine = new Set<T.Object3D>(parts.map((p) => p.source)), whole = [...new Set(owners.map((o) => o.root))].filter((o) => { let all = true; o.traverse((c) => { if (c instanceof T.Mesh && !mine.has(c)) all = false }); return all })
  for (const o of whole) o.userData.drawnElsewhere = true
  mesh.onBeforeRender = () => {
    const from = places.from(mesh)
    for (let i = 0; i < parts.length; i++) {
      const { source, first, copies } = parts[i]!, is = there(source)
      is_[i] = Number(is)
      if (is) from(at, source.matrixWorld)
      for (let j = 0; j < copies; j++) {
        if (!is || (source instanceof T.InstancedMesh && j >= source.count)) places.none(first + j)
        else if (source instanceof T.InstancedMesh) { source.getMatrixAt(j, one); places.set(first + j, one.premultiply(at)) }
        else places.set(first, at)
      }
    }
    places.told()
  }
  const back = ({ source }: Joined): void => { source.layers.mask = 1 }
  return {
    mesh,
    /** False when something of it is another cut now, or is bent again and again: it has to be made again, without what bends. */
    update(): boolean {
      for (const p of parts) {
        if (p.source.geometry !== p.geometry) return false
        let bends = false
        NAMES.forEach((name, i) => {
          const version = listOf(p.geometry, name)?.version ?? 0
          if (version === p.versions[i]) return
          p.versions[i] = version
          take(p, i)
          lists[i]!.addUpdateRange(p.at * TOLD[name], p.corners * p.copies * TOLD[name])
          lists[i]!.needsUpdate = true
          if (name === 'position') bends = true
        })
        p.bent = bends ? p.bent + 1 : 0
        if (p.bent >= BENDS) { p.geometry.userData.bends = true; return false }
      }
      return true
    },
    dispose(): void { parts.forEach(back); for (const o of whole) delete o.userData.drawnElsewhere; mesh.removeFromParent(); geometry.dispose(); material.dispose(); places.dispose() },
  }
}

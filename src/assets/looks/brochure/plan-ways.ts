import { BufferAttribute, InstancedMesh, Mesh, type BufferGeometry, type Matrix4, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { byFields } from '../../../gfx/form/bySize.ts'
import { lookStock } from './press.ts'

// Each strip has its own turns and painted crossings. Only these rigid
// day cuts use world space throughout, with no local draw hooks.
const ways = new Set([
  'ground.path', 'ground.service-road', 'ground.water', 'ground.ridge',
  'ground.forest', 'fence.service', 'prop.repair', 'prop.trample',
  'growth.clump',
])

/** Metres on a side of the fields they are drawn by. */
const FIELD = 40

/** What the joined ways are called; each of the ways joined in it says so of itself (`userData.joined`), for whoever reads what stands there and not what is drawn. */
export const JOINED = 'the ways, joined'

/** What grows among them goes with the wind (press.ts `sway`), each to the beat of the place it stood at, which the joined list no longer has; and in a list all have what one has. */
function swayAt(piece: BufferGeometry, { elements: e }: Matrix4): void {
  const own = piece.getAttribute('sway') as BufferAttribute | undefined, sway = own ?? new BufferAttribute(new Float32Array(2 * piece.getAttribute('position').count), 2)
  if (own) for (let i = 0; i < own.count; i++) own.setY(i, own.getY(i) + e[12]! * 0.37 + e[14]! * 0.59)
  piece.setAttribute('sway', sway)
}

/** The wide plan, and on foot. After sync and shadowPass, on the identity still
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
  if (pieces.some((p) => p.hasAttribute('sway'))) pieces.forEach((p, i) => swayAt(p, sources[i]!.matrixWorld))
  const batch = new Mesh(mergeGeometries(pieces), stock)
  for (const piece of pieces) piece.dispose()
  batch.name = JOINED
  for (const o of sources) { o.visible = false; o.userData.joined = true }
  byFields(batch, FIELD)
  root.add(batch)
  return {
    dispose() {
      batch.removeFromParent()
      batch.geometry.dispose()
      for (const o of sources) { o.visible = true; delete o.userData.joined }
    },
  }
}

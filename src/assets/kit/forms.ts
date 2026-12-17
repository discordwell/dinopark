import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { disposeTree } from './materials.ts'
import type { AssetName } from '../../contract/asset-names.ts'
import type { AssetDef, Size } from '../../contract/assets.ts'

export type Vec = [number, number, number]
export const point = (p: Vec) => new T.Vector3(...p)
export function joint(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
export const clay = () => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
export function part(parent: T.Object3D, mat: T.Material, geo: T.BufferGeometry, color: string, pos: Vec = [0, 0, 0]) {
  const colors = new Float32Array(geo.getAttribute('position').count * 3)
  const pigment = new T.Color(color)
  for (let i = 0; i < colors.length; i += 3) pigment.toArray(colors, i)
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(...pos)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
export function block(p: T.Object3D, m: T.Material, c: string, pos: Vec, size: Vec, radius = 0) {
  const geo = radius ? new RoundedBoxGeometry(...size, 1, radius) : new T.BoxGeometry(...size)
  return part(p, m, geo, c, pos)
}
export function oval(p: T.Object3D, m: T.Material, c: string, pos: Vec, size: Vec, seg = 12) {
  return part(p, m, new T.SphereGeometry(1, seg, Math.max(5, Math.floor(seg / 2))).scale(...size), c, pos)
}
export function rod(p: T.Object3D, m: T.Material, c: string, a: Vec, b: Vec, r1: number, r2 = r1, sides = 8) {
  const from = point(a), to = point(b)
  const geo = new T.CylinderGeometry(r2, r1, to.distanceTo(from), sides)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize()))
  return part(p, m, geo, c, from.lerp(to, 0.5).toArray() as Vec)
}

// Merge rigid surfaces in joint space. Each articulated joint keeps its own transform.
export function batch(root: T.Object3D) {
  const groups = new Map<T.Material, T.Mesh[]>()
  for (const child of [...root.children]) {
    if (!(child instanceof T.Mesh)) {
      batch(child)
      continue
    }
    const list = groups.get(child.material) ?? []
    list.push(child)
    groups.set(child.material, list)
  }
  for (const [mat, list] of groups) {
    if (list.length < 2) continue
    const pieces = list.map((mesh) => {
      mesh.updateMatrix()
      const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
      geo.applyMatrix4(mesh.matrix)
      geo.deleteAttribute('tangent')
      if (!geo.hasAttribute('uv')) {
        geo.setAttribute(
          'uv',
          new T.Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count * 2), 2),
        )
      }
      mesh.removeFromParent()
      mesh.geometry.dispose()
      return geo
    })
    const combined = new T.Mesh(mergeGeometries(pieces)!, mat)
    combined.castShadow = combined.receiveShadow = true
    root.add(combined)
    pieces.forEach((g) => g.dispose())
  }
}
export function fixture(name: AssetName, size: Size, build: (g: T.Group, m: T.MeshStandardMaterial) => void): AssetDef {
  return {
    name,
    size,
    make() {
      const root = new T.Group(), material = clay()
      build(root, material)
      batch(root)
      return { root, clips: [], clipLength: () => 0, setPose() {}, dispose: () => disposeTree(root) }
    },
  }
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

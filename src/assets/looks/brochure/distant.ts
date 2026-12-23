import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'

// Only the wide builder picture. Keep the original joint hierarchy and
// pose solver offscreen. Press the visible faces into one moving cut.
// The night, arrival close-ups and the individual pack batches stay native.
export const distantResident = 81

// Weld exact neighbours inside one articulated part. Collapse the shortest
// edges first, keeping the end on the larger face. Keep source indices so
// the long neck can still deform. Paint and normals remain per flat face.
function simplify(p: T.BufferAttribute, budget: number) {
  if (budget >= p.count / 3) {
    const points = Array.from({ length: p.count }, (_, i) => i)
    return { points, inks: points }
  }
  const verts = new Map<string, number>()
  const parent: number[] = []
  const area = new Float32Array(p.count)
  const faces = Array.from({ length: p.count }, () => new Set<number>())
  const edges: { a: number; b: number; length: number }[] = []
  const left = new T.Vector3(),
    right = new T.Vector3(),
    edge = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i) + ',' + p.getY(i) + ',' + p.getZ(i)
    if (!verts.has(key)) verts.set(key, i)
    parent[i] = verts.get(key)!
  }
  // Keep the toe, horn and crest extremities of the part in place.
  const extremes = new Set<number>()
  for (const axis of [0, 1, 2]) {
    let lo = 0,
      hi = 0
    for (const i of verts.values()) {
      if (p.getComponent(i, axis) < p.getComponent(lo, axis)) lo = i
      if (p.getComponent(i, axis) > p.getComponent(hi, axis)) hi = i
    }
    extremes.add(lo)
    extremes.add(hi)
  }
  // At three-quarter angles it is the horns which project furthest.
  if (p.count > 900)
    for (const sign of [-1, 1]) {
      for (const bias of [0.35, 1]) {
        let tip = 0
        const extent = (i: number) => sign * p.getX(i) + bias * p.getZ(i)
        for (const i of verts.values()) if (extent(i) > extent(tip)) tip = i
        extremes.add(tip)
      }
    }
  const active = new Set<number>()
  for (let f = 0; f < p.count; f += 3) {
    active.add(f)
    edge.subVectors(left.fromBufferAttribute(p, f + 1), right.fromBufferAttribute(p, f))
    const weight = edge.cross(left.fromBufferAttribute(p, f + 2).sub(right)).lengthSq()
    for (let j = 0; j < 3; j++) {
      const a = parent[f + j]!,
        b = parent[f + ((j + 1) % 3)]!
      area[a] = Math.max(weight, area[a]!)
      faces[a]!.add(f)
      edges.push({
        a,
        b,
        length: left.fromBufferAttribute(p, a).distanceToSquared(right.fromBufferAttribute(p, b)),
      })
    }
  }
  const root = (i: number) => {
    while (i !== parent[i]) i = parent[i]!
    return i
  }
  // One intact incident triangle keeps a pinned vertex from becoming
  // isolated when both edges at a horn would collapse into it.
  for (const k of [...extremes]) {
    const f = faces[k]!.values().next().value!
    for (let i = f; i < f + 3; i++) extremes.add(parent[i]!)
  }
  for (const k of extremes) area[k] = Infinity
  edges.sort((a, b) => a.length - b.length)
  for (const e of edges) {
    if (active.size <= budget) break
    let a = root(e.a),
      b = root(e.b)
    if (a === b || (extremes.has(a) && extremes.has(b))) continue
    if (area[a]! < area[b]!) [a, b] = [b, a]
    parent[b] = a
    for (const f of faces[b]!) {
      if (faces[a]!.has(f)) active.delete(f)
      else faces[a]!.add(f)
    }
  }
  const points: number[] = [],
    inks: number[] = []
  for (const f of active)
    for (let j = f; j < f + 3; j++) {
      points.push(root(j))
      inks.push(j)
    }
  return { points, inks }
}

export function distant(rig: AssetInstance): AssetInstance {
  rig.setPose('idle', 0)
  rig.root.updateMatrixWorld(true)
  const sources: T.Mesh<T.BufferGeometry, T.Material>[] = []
  let count = 0
  rig.root.traverseVisible((o) => {
    if (!(o instanceof T.Mesh)) return
    sources.push(o)
    count += (o.geometry.getAttribute('position').count / 3) * (o instanceof T.InstancedMesh ? o.count : 1)
  })
  // Thin terminal rings cost little but define the entire silhouette.
  // Preserve the rearward projecting tail instead of collapsing a ring
  // into its axis and losing the tip. Retain both long deforming spines.
  const keep = new Set(
    sources.filter((o) => {
      o.geometry.computeBoundingBox()
      const b = o.geometry.boundingBox!
      return (b.min.z < -1 && o.position.z < -0.2) || b.max.z > 5
    }),
  )
  const reserve = [...keep].reduce((n, o) => n + o.geometry.getAttribute('position').count / 3, 0)
  // Some extremities pin more triangles than their share. Leave room
  // for these in the 900-face allocation and keep short rigs intact.
  const ratio = count <= 900 ? 1 : (848 - reserve) / (count - reserve)
  const colors: number[] = []
  const pelts: number[] = []
  const worn = sources.some((o) => o.geometry.hasAttribute('pelt'))
  const parts = sources.map((o) => {
    const geo = o.geometry
    const p = geo.getAttribute('position') as T.BufferAttribute
    const normal = geo.getAttribute('normal')
    const ink = geo.getAttribute('paint')
    const { points, inks } = simplify(p, Math.floor((p.count * (keep.has(o) ? 1 : ratio)) / 3))
    const box = geo.boundingBox!
    const mid = box.getCenter(new T.Vector3()),
      size = box.getSize(new T.Vector3()).multiplyScalar(0.53)
    const times = o instanceof T.InstancedMesh ? o.count : 1
    // Where a corner went, its place on the hide went with it; what the facet wears stays the facet's.
    const pelt = geo.getAttribute('pelt')
    for (let k = 0; k < times; k++)
      inks.forEach((i, j) => {
        colors.push(ink.getX(i), ink.getY(i), ink.getZ(i), ink.getW(i))
        if (!worn) return
        const at = points[j]!
        // An end cap's corner lies on no hide: the facet keeps its own.
        const from = pelt && pelt.getX(at) === 0 && pelt.getY(at) === 0 && pelt.getZ(at) === 0 ? i : at
        pelts.push(...(pelt ? [pelt.getX(from), pelt.getY(from), pelt.getZ(from), pelt.getW(i)] : [0, 0, 0, 0]))
      })
    return { o, p, normal, points, inks, mid, size, times }
  })
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array((colors.length * 3) / 4), 3).setUsage(
    T.DynamicDrawUsage,
  )
  const normals = new T.BufferAttribute(new Float32Array(positions.array.length), 3).setUsage(
    T.DynamicDrawUsage,
  )
  geo.setAttribute('position', positions)
  geo.setAttribute('normal', normals)
  geo.setAttribute('paint', new T.Float32BufferAttribute(colors, 4))
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(positions.count * 2), 2))
  if (worn) geo.setAttribute('pelt', new T.Float32BufferAttribute(pelts, 4))
  const proxy = new T.OctahedronGeometry(1)
  const unit = proxy.getAttribute('position')
  const casts = unit.count * parts.reduce((n, p) => n + p.times, 0)
  const shadow = new T.BufferAttribute(new Float32Array(casts * 3), 3)
  geo.userData.casts = casts
  geo.userData.silhouette = shadow
  const root = new T.Mesh(geo, sources[0]!.material)
  const v = new T.Vector3(),
    matrix = new T.Matrix4()
  function pose(clip: string, t: number) {
    rig.setPose(clip, t)
    rig.root.updateMatrixWorld(true)
    let vertex = 0,
      foot = 0
    for (const { o, p, normal, points, inks, mid, size, times } of parts) {
      for (let j = 0; j < times; j++) {
        if (o instanceof T.InstancedMesh) {
          o.getMatrixAt(j, matrix)
          matrix.premultiply(o.matrixWorld)
        } else matrix.copy(o.matrixWorld)
        for (let k = 0; k < points.length; k++) {
          v.fromBufferAttribute(p, points[k]!).applyMatrix4(matrix)
          positions.setXYZ(vertex, v.x, v.y, v.z)
          v.fromBufferAttribute(normal, inks[k]!).transformDirection(matrix)
          normals.setXYZ(vertex++, v.x, v.y, v.z)
        }
        for (let i = 0; i < unit.count; i++) {
          v.fromBufferAttribute(unit, i).multiply(size).add(mid).applyMatrix4(matrix)
          shadow.setXYZ(foot++, v.x, v.y, v.z)
        }
      }
    }
    positions.needsUpdate = true
    normals.needsUpdate = true
    geo.boundingSphere = null
  }
  pose('idle', 0)
  return {
    ...rig,
    root,
    setPose: pose,
    dispose() {
      geo.dispose()
      proxy.dispose()
      rig.dispose()
    },
  }
}

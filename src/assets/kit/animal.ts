import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { point as vec, type Vec as XYZ } from './forms.ts'

export type Ring = [number, number, number, number]
export type Weight = (p: T.Vector3) => [number, number, number]
type Binding = number | Weight
const tau = 2 * Math.PI

/** Collect coloured, weighted surfaces in root-local bind space and submit one mesh per finish. */
export function animalRig() {
  const root = new T.Group(),
    bones: T.Bone[] = [],
    origins: T.Vector3[] = []
  const layers: T.BufferGeometry[][] = []
  function joint(p: XYZ, parent?: number) {
    const b = new T.Bone(),
      origin = vec(p)
    b.position.copy(origin)
    if (parent === undefined) root.add(b)
    else {
      b.position.sub(origins[parent]!)
      bones[parent]!.add(b)
    }
    origins.push(origin)
    bones.push(b)
    return bones.length - 1
  }
  function add(g: T.BufferGeometry, color: string | ((v: T.Vector3) => T.Color), binding: Binding, layer = 0, patterned = false) {
    const coords = g.getAttribute('position'),
      colors = [],
      indices = [],
      weights = [],
      v = new T.Vector3()
    const solid = typeof color === 'string' ? new T.Color(color) : null
    for (let i = 0; i < coords.count; i++) {
      v.fromBufferAttribute(coords, i)
      const c = solid ?? (color as (p: T.Vector3) => T.Color)(v)
      colors.push(c.r, c.g, c.b)
      const [a, b, w] = typeof binding === 'number' ? [binding, binding, 0] : binding(v)
      indices.push(a, b, 0, 0)
      weights.push(1 - w, w, 0, 0)
    }
    g.setAttribute('hideMask', new T.Float32BufferAttribute(new Float32Array(coords.count).fill(Number(patterned)), 1))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    if (!g.getAttribute('uv')) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(coords.count * 2), 2))
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    if (!g.index) g.setIndex(Array.from({ length: coords.count }, (_, i) => i))
    const surfaces = layers[layer] ??= []
    surfaces.push(g)
  }
  // Interpolate each section with a cardinal spline to keep the tail, ribs and throat continuous.
  function loft(
    rings: Ring[],
    binding: Binding,
    color: Parameters<typeof add>[1],
    options: { leg?: number; square?: number; sides?: number; steps?: number; offsetX?: (z: number, y: number) => number } = {},
  ) {
    const sides = options.sides ?? 20,
      n = (rings.length - 1) * (options.steps ?? 2)
    const paths = [0, 1].map(
      (k) =>
        new T.CatmullRomCurve3(
          rings.map((r) => new T.Vector3(r[k * 2], r[k * 2 + 1], 0)),
          false,
          'catmullrom',
          0.38,
        ),
    )
    const pos = [],
      uv = [],
      indices = []
    for (let j = 0; j <= n; j++) {
      const a = paths[0]!.getPoint(j / n),
        r = paths[1]!.getPoint(j / n)
      for (let i = 0; i <= sides; i++) {
        const angle = (i / sides) * tau
        const pow = (x: number) => Math.sign(x) * Math.abs(x) ** (options.square ?? 1)
        const x = Math.max(0.002, r.x) * pow(Math.cos(angle)),
          y = Math.max(0.002, r.y) * pow(Math.sin(angle))
        if (options.leg === undefined) pos.push(x + (options.offsetX?.(a.x, a.y + y) ?? 0), a.y + y, a.x)
        else pos.push(options.leg + x, a.x, a.y + y)
        uv.push((i / sides) * 1.5, (j / n) * (rings.length / 4))
        if (i < sides && j < n) {
          const k = j * (sides + 1) + i
          indices.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    // Both seam vertices share a tangent plane.
    const normal = g.getAttribute('normal'),
      v = new T.Vector3(),
      w = new T.Vector3()
    for (let j = 0; j <= n; j++) {
      const i = j * (sides + 1)
      v.fromBufferAttribute(normal, i)
        .add(w.fromBufferAttribute(normal, i + sides))
        .normalize()
      normal.setXYZ(i, v.x, v.y, v.z)
      normal.setXYZ(i + sides, v.x, v.y, v.z)
    }
    add(g, color, binding)
  }
  function oval(
    p: XYZ,
    size: XYZ,
    color: string,
    binding: Binding,
    rot: XYZ = [0, 0, 0],
    layer = 0,
    detail = 10,
  ) {
    const g = new T.SphereGeometry(1, detail, Math.max(5, Math.round(detail * 0.65)))
    g.scale(...size)
      .applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...rot)))
      .translate(...p)
    add(g, color, binding, layer)
  }
  // Swept tapered spurs, tendons, digits and teeth. The small bend is visible in profile.
  function sweep(
    points: XYZ[],
    radii: number[],
    color: Parameters<typeof add>[1],
    binding: Binding,
    flatten = 1,
    layer = 0,
    sides = 7,
    steps = 2,
  ) {
    const path = new T.CatmullRomCurve3(points.map(vec)),
      count = (points.length - 1) * steps
    const g = new T.TubeGeometry(path, count, 1, sides, false),
      a = g.getAttribute('position')
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        p = path.getPointAt(t),
        ri = t * (radii.length - 1),
        k = Math.floor(ri)
      const r = T.MathUtils.lerp(radii[k]!, radii[Math.min(k + 1, radii.length - 1)]!, ri - k)
      for (let i = 0; i <= sides; i++) {
        const v = new T.Vector3()
          .fromBufferAttribute(a, j * (sides + 1) + i)
          .sub(p)
          .multiplyScalar(r)
        v.x *= flatten
        v.add(p)
        a.setXYZ(j * (sides + 1) + i, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
    add(g, color, binding, layer)
  }

  function bind(materials: T.Material[]) {
    root.updateMatrixWorld(true)
    const rig = new T.Skeleton(bones)
    for (const [i, parts] of layers.entries()) {
      if (!parts?.length) continue
      const mesh = new T.SkinnedMesh(mergeGeometries(parts)!, materials[i]!)
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      root.add(mesh)
      mesh.bind(rig)
      parts.forEach((g) => g.dispose())
    }
    return rig
  }
  return { root, bones, joint, add, loft, oval, sweep, bind }
}
export type AnimalRig = ReturnType<typeof animalRig>

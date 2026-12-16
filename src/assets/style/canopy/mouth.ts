import * as T from 'three'
import { oval, part, type Vec } from './forms.ts'
import { loft, type Ring } from './hide.ts'

export function tooth(parent: T.Object3D, mat: T.Material, x: number, y: number, z: number, len: number, r: number) {
  const g = loft(
    [[-1, -.30, .014, .025], [-.84, -.20, .33, .34], [-.46, -.076, .69, .77], [-.14, -.005, .95, .98], [0, 0, .96, 1]],
    10,
    .92,
    true,
  )
  g.scale(r, len, r * 1.15)
  const mesh = part(parent, mat, g, '#fff0c4', [x, y, z])
  const colors = g.getAttribute('color'), positions = g.getAttribute('position')
  for (let i = 0; i < colors.count; i++) {
    const v = Math.abs(positions.getY(i) / len)
    const c = new T.Color('#d2ac76').lerp(new T.Color('#fff3cc'), Math.min(1, v * 2))
    colors.setXYZ(i, c.r, c.g, c.b)
    positions.setZ(i, positions.getZ(i) - .06 * v * v)
  }
  mesh.rotation.z = -Math.sign(x) * .075
}
export function palate(face: T.Group, jaw: T.Group, m: T.Material) {
  // A continuous roof with dark transverse palatal folds runs back to the pharynx.
  const ribs = 22, rings: Ring[] = []
  for (let i = 0; i <= ribs; i++) {
    const t = i / ribs
    rings.push([
      .13 + 2.06 * t,
      -.328 + .044 * t,
      .008 + .61 * Math.pow(Math.sin(Math.PI * t), .46),
      .055 + .089 * Math.sin(Math.PI * t) + .026 * (i % 2),
    ])
  }
  part(face, m, loft(rings, 30, .84), '#713a46')
  oval(face, m, '#502f3d', [0, -.37, .39], [.55, .34, .39], 20)
  const tongue = loft(
    [
      [-.05, -.045, .08, .075],
      [.14, -.04, .35, .13],
      [.49, -.025, .47, .17],
      [.82, -.004, .45, .16],
      [1.14, .002, .384, .13],
      [1.47, -.013, .31, .101],
      [1.70, -.032, .235, .078],
      [1.84, -.051, .147, .051],
      [1.92, -.065, .014, .018],
    ],
    32,
    .86,
  )
  const pos = tongue.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    if (y > 0) pos.setY(i, y - .052 * Math.exp(-x * x / .005) * Math.min(1, y / .1))
  }
  tongue.computeVertexNormals()
  part(jaw, m, tongue, '#b65c66')
}
// The corner of the mouth must stay attached to the maxilla as the mandible rotates.
export function gapeFold(skull: T.Object3D, jaw: T.Group) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .66 })
  const geo = new T.BufferGeometry(), positions: number[] = [], colors: number[] = [], indices: number[] = []
  const stations = 9
  for (const s of [-1, 1]) {
    const base = positions.length / 3
    for (let j = 0; j < stations; j++) {
      for (let k = 0; k < 4; k++) {
        positions.push(0, 0, 0)
        const c = new T.Color(k === 0 ? '#bf7258' : k === 3 ? '#a45148' : j % 2 ? '#9e4e4f' : '#c27265')
        c.toArray(colors, colors.length)
        if (j && k) {
          const a = base + (j - 1) * 4 + k - 1
          indices.push(a, a + 4, a + 1, a + 1, a + 4, a + 5)
        }
      }
    }
    if (s === 1) {
      const first = (stations - 1) * 3 * 6
      for (let i = first; i < indices.length; i += 3) {
        const a = indices[i]!
        indices[i] = indices[i + 1]!
        indices[i + 1] = a
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const mesh = new T.Mesh(geo, m)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  skull.add(mesh)
  return () => {
    jaw.updateMatrix()
    const p = geo.getAttribute('position')
    let idx = 0
    for (const s of [-1, 1]) {
      for (let j = 0; j < stations; j++) {
        const t = j / (stations - 1), z = .06 + .79 * t
        const upper: Vec = [s * (.60 + .074 * Math.sin(t * Math.PI)), -.41 - .012 * t, z]
        const lower = new T.Vector3(s * (.59 + .085 * Math.sin(t * Math.PI)), -.17, z + .09).applyMatrix4(jaw.matrix)
        for (let k = 0; k < 4; k++) {
          const v = new T.Vector3(...upper).lerp(lower, k / 3)
          v.x -= s * .054 * Math.sin(k / 3 * Math.PI)
          p.setXYZ(idx++, v.x, v.y, v.z)
        }
      }
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  }
}

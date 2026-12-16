import * as T from 'three'
import { part } from './forms.ts'
import type { Ring } from './hide.ts'

export const profile: Ring[] = [
  [-.54, .08, .03, .1],
  [-.41, .10, .56, .5],
  [-.18, .16, .78, .7],
  [.14, .18, .89, .78],
  [.44, .19, .91, .77],
  [.76, .15, .86, .69],
  [1.02, .09, .75, .55],
  [1.28, .055, .67, .48],
  [1.62, .05, .62, .456],
  [1.91, .072, .61, .47],
  [2.12, .073, .56, .433],
  [2.26, .043, .39, .34],
  [2.31, .02, .06, .18],
  [2.32, .02, .005, .018],
]
function width(z: number, y: number) {
  let i = 1
  while (i < profile.length - 1 && z > profile[i]![0]) i++
  const a = profile[i - 1]!, b = profile[i]!, t = T.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1)
  const lerp = (k: 1 | 2 | 3) => T.MathUtils.lerp(a[k], b[k], t)
  return lerp(2) * Math.pow(Math.max(.002, 1 - Math.pow(Math.abs((y - lerp(1)) / lerp(3)), 2 / .72)), .72 / 2)
}
// Conformal facial relief. The edge follows the loft and the centre stands proud of the hide.
export function relief(
  g: T.Group,
  m: T.Material,
  side: number,
  color: string,
  outline: [number, number][],
  lift: number,
  offset = .008,
) {
  const z = outline.reduce((v, p) => v + p[0], 0) / outline.length,
    y = outline.reduce((v, p) => v + p[1], 0) / outline.length
  const verts: number[] = [], idx: number[] = []
  const write = (u: number, v: number, d: number) => verts.push(side * (width(u, v) + offset + d), v, u)
  write(z, y, lift)
  for (const r of [.55, 1]) {
    for (const [pz, py] of outline) write(z + (pz - z) * r, y + (py - y) * r, (1 - r * r) * lift)
  }
  for (let j = 0; j < outline.length; j++) {
    const a = j + 1, b = (j + 1) % outline.length + 1, n = outline.length
    idx.push(0, a, b, a, a + n, b, b, a + n, b + n)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(idx)
  const normal = new T.Vector3().crossVectors(
    new T.Vector3(verts[3]! - verts[0]!, verts[4]! - verts[1]!, verts[5]! - verts[2]!),
    new T.Vector3(verts[6]! - verts[0]!, verts[7]! - verts[1]!, verts[8]! - verts[2]!),
  )
  if (normal.x * side < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]!
      idx[i] = idx[i + 1]!
      idx[i + 1] = a
    }
    geo.setIndex(idx)
  }
  geo.computeVertexNormals()
  part(g, m, geo, color)
}
export function lens(
  g: T.Group,
  m: T.Material,
  side: number,
  c: string,
  z: number,
  y: number,
  rz: number,
  ry: number,
  lift: number,
  offset: number,
  tilt = 0,
) {
  const pts: [number, number][] = []
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, u = Math.cos(a) * rz
    pts.push([z + u, y + Math.sin(a) * ry + tilt * u])
  }
  relief(g, m, side, c, pts, lift, offset)
}

import * as T from 'three'
import { part, type Vec } from './forms.ts'

export function blade(
  g: T.Group,
  m: T.Material,
  start: Vec,
  angle: number,
  length: number,
  lift: number,
  drop: number,
  width: number,
  color: string,
  split: boolean,
) {
  const pts: number[] = [], cols: number[] = [], indices: number[] = []
  const c = new T.Color(color),
    along = new T.Vector3(Math.cos(angle), 0, Math.sin(angle)),
    across = new T.Vector3(-along.z, 0, along.x)
  const n = split ? 8 : width < .20 ? 2 : 5
  for (let j = 0; j <= n; j++) {
    const t = j / n, spread = width * Math.pow(Math.sin(t * Math.PI), .74)
    const spine = new T.Vector3(...start).addScaledVector(along, length * t)
    spine.y += lift * Math.sin(t * Math.PI * .84) - drop * t * t
    for (const k of [-1, 0, 1]) {
      const edge = split && (j + (k < 0 ? 0 : 2)) % 5 === 2 ? .57 : 1
      const v = spine.clone().addScaledVector(across, k * spread * edge)
      v.y -= Math.abs(k) * spread * (k < 0 ? .42 : .63)
      pts.push(...v.toArray())
      c.clone().multiplyScalar(k < 0 ? .79 : k > 0 ? 1.02 : 1.18).toArray(cols, cols.length)
    }
    if (j) {
      for (let k = 0; k < 2; k++) {
        const a = (j - 1) * 3 + k
        indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  part(g, m, geo, '#ffffff')
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
}

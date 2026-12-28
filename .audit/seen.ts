// All that is drawn standing in an area, triangle by triangle with its name, and rays through it: another eye than the walker's own (core/geom/drawnWorld.ts), to hold him to.
import { InstancedMesh, Matrix4, Mesh, Vector3, type BufferAttribute, type Object3D } from 'three'

export interface Seen { ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, most: number, plants?: boolean): { d: number; name: string; plant: boolean } | null; readonly n: number }
const NET = 2
const PLANT = /plant|garden\.flowers|garden\.trees|flowers and stones|flowerbed/
export function seenIn(root: Object3D): Seen {
  const at: number[] = [], who: number[] = [], names: string[] = [], cols = 360, rows = 240, bins = Array.from({ length: cols * rows }, () => [] as number[])
  const m = new Matrix4(), one = new Matrix4(), v = new Vector3()
  const visit = (o: Object3D, path: string): void => {
    if (!o.visible || o.name === 'shadows' || /^(animal|person)\./.test(o.name)) return
    const p = o.name ? `${path}/${o.name}` : path
    // Of what moves: the gates and houses that stand; whatever has no name there is a herd, a crowd or a cabin.
    if (path.endsWith('/what moves') && !/^(gate|building|station|platform|prop)\./.test(o.name)) return
    // The net's web, whose sides are cut open in its shader: as it says itself.
    if (o.userData.stops) { const s = o.userData.stops as Float32Array, name = names.push('/the net') - 1; for (let i = 0; i + 8 < s.length; i += 9) { const t = who.length, c = [...s.slice(i, i + 9)]; at.push(...c); who.push(name); const b = (a: number, hi: number): number => Math.min(hi - 1, Math.max(0, Math.floor(a / NET))); for (let y = b(Math.min(c[2]!, c[5]!, c[8]!), rows); y <= b(Math.max(c[2]!, c[5]!, c[8]!), rows); y++) for (let x = b(Math.min(c[0]!, c[3]!, c[6]!), cols); x <= b(Math.max(c[0]!, c[3]!, c[6]!), cols); x++) bins[y * cols + x]!.push(t) } }
    else if (o instanceof Mesh && o.geometry.getAttribute('position')) {
      const g = o.geometry, pos = g.getAttribute('position') as BufferAttribute, ix = g.index, n = Math.min(ix?.count ?? pos.count, g.drawRange.count), name = names.push(p.replace(/^\/what (stands|moves)/, '').replace(/patch:[^/]*\//, '').replace(/@.*/, '')) - 1
      for (let k = 0; k < (o instanceof InstancedMesh ? o.count : 1); k++) {
        m.copy(o.matrixWorld)
        if (o instanceof InstancedMesh) { o.getMatrixAt(k, one); m.multiply(one) }
        for (let i = 0; i + 2 < n; i += 3) {
          const t = who.length, c: number[] = []
          for (let j = 0; j < 3; j++) { v.fromBufferAttribute(pos, ix ? ix.getX(i + j) : i + j).applyMatrix4(m); c.push(v.x, v.y, v.z) }
          if (Math.min(c[1]!, c[4]!, c[7]!) > (Number(process.env.TOP) || 14)) continue
          at.push(...c); who.push(name)
          const b = (a: number, hi: number): number => Math.min(hi - 1, Math.max(0, Math.floor(a / NET)))
          const [i0, i1, j0, j1] = [b(Math.min(c[0]!, c[3]!, c[6]!), cols), b(Math.max(c[0]!, c[3]!, c[6]!), cols), b(Math.min(c[2]!, c[5]!, c[8]!), rows), b(Math.max(c[2]!, c[5]!, c[8]!), rows)]
          for (let y = j0; y <= j1; y++) for (let x = i0; x <= i1; x++) bins[y * cols + x]!.push(t)
        }
      }
    }
    for (const c of o.children) visit(c, p)
  }
  root.updateMatrixWorld(true)
  visit(root, '')
  const A = Float64Array.from(at)
  const hit = (t: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number): number => {
    const o = t * 9, e1x = A[o + 3]! - A[o]!, e1y = A[o + 4]! - A[o + 1]!, e1z = A[o + 5]! - A[o + 2]!, e2x = A[o + 6]! - A[o]!, e2y = A[o + 7]! - A[o + 1]!, e2z = A[o + 8]! - A[o + 2]!
    const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz
    if (Math.abs(det) < 1e-10) return Infinity
    const sx = ox - A[o]!, sy = oy - A[o + 1]!, sz = oz - A[o + 2]!, u = (sx * px + sy * py + sz * pz) / det
    if (u < 0 || u > 1) return Infinity
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = (dx * qx + dy * qy + dz * qz) / det
    if (w < 0 || u + w > 1) return Infinity
    const d = (e2x * qx + e2y * qy + e2z * qz) / det
    return d >= 0 ? d : Infinity
  }
  return {
    n: who.length,
    ray(ox, oy, oz, dx, dy, dz, most, plants = true) {
      const x0 = Math.max(0, Math.floor(Math.min(ox, ox + dx * most) / NET)), x1 = Math.min(cols - 1, Math.floor(Math.max(ox, ox + dx * most) / NET)), z0 = Math.max(0, Math.floor(Math.min(oz, oz + dz * most) / NET)), z1 = Math.min(rows - 1, Math.floor(Math.max(oz, oz + dz * most) / NET))
      let best = most, by = -1
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (const t of bins[z * cols + x]!) {
        if (!plants && PLANT.test(names[who[t]!]!)) continue
        const d = hit(t, ox, oy, oz, dx, dy, dz)
        if (d < best) { best = d; by = t }
      }
      return by < 0 ? null : { d: best, name: names[who[by]!]!, plant: PLANT.test(names[who[by]!]!) }
    },
  }
}

/**
 * One wide cut drawn square by square: what a whole island's woods are is one list of corners, and all of it was worked out for the few that are in the picture. The corners stay in that one list, laid in
 * the order of the squares, and each square draws its own stretch of it: so many calls more, and only for the squares that can be seen. To look at it is the same.
 */
import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3 } from 'three'

/** Fewer triangles than this are not worth a second call. */
const WORTH = 3000

/** `square`: metres of the cut on a side; `over`: metres that its drawing reaches beyond its corners, as a shadow does. The cut stands where it stood, for whoever reads it, and is not drawn itself. */
export function apart(mesh: Mesh, square: number, over = 0): void {
  const g = mesh.geometry, position = g.getAttribute('position')
  if (g.index || !(position instanceof BufferAttribute) || position.count / 3 < WORTH) return
  const p = position.array, n = position.count / 3, of = new Int32Array(n), number = new Map<string, number>(), counts: number[] = []
  for (let t = 0; t < n; t++) {
    const x = (p[9 * t]! + p[9 * t + 3]! + p[9 * t + 6]!) / 3, z = (p[9 * t + 2]! + p[9 * t + 5]! + p[9 * t + 8]!) / 3, key = `${Math.floor(x / square)},${Math.floor(z / square)}`
    let k = number.get(key)
    if (k === undefined) { number.set(key, (k = counts.length)); counts.push(0) }
    of[t] = k
    counts[k]!++
  }
  if (counts.length < 2) return
  const starts: number[] = [], next: number[] = []
  counts.reduce((from, c) => { starts.push(from); next.push(from); return from + c }, 0)
  // Those of one square keep their order: of two faces in one plane the later is seen.
  const to = Int32Array.from(of, (k) => next[k]!++)
  for (const a of Object.values(g.attributes)) if (a instanceof BufferAttribute) {
    const wide = a.itemSize * 3, was = a.array.slice()
    for (let t = 0; t < n; t++) a.array.set(was.subarray(t * wide, (t + 1) * wide), to[t]! * wide)
    a.needsUpdate = true
  }
  const parts = counts.map((count, k) => {
    const part = new BufferGeometry(), low = new Vector3(Infinity, Infinity, Infinity), high = new Vector3(-Infinity, -Infinity, -Infinity), v = new Vector3(), from = starts[k]! * 3
    for (const [name, a] of Object.entries(g.attributes)) part.setAttribute(name, a)
    part.setDrawRange(from, count * 3)
    for (let i = from; i < from + count * 3; i++) { v.fromBufferAttribute(position, i); low.min(v); high.max(v) }
    const mid = low.clone().add(high).multiplyScalar(0.5)
    part.boundingSphere = new Sphere(mid, mid.distanceTo(high) + over)
    const m = new Mesh(part, mesh.material)
    m.name = mesh.name
    m.renderOrder = mesh.renderOrder
    mesh.add(m)
    return part
  })
  mesh.layers.mask = 0
  const done = (): void => { g.removeEventListener('dispose', done); for (const part of parts) part.dispose() }
  g.addEventListener('dispose', done)
}

/**
 * For whoever measures how his hands have hold of what they hold (tools/look/holds.ts, tools/look/close.ts, holds.test.ts); the game has no use for it.
 *
 * A drawn thing as a solid: how far a point is from its skin, and whether it is inside. Asked of the facets as they are drawn, not of a shape somebody wrote down beside them. A thing of several shells that stand in one 
 * another, or with a side left open, is a solid all the same: a point is inside where the facets go round it for more than half (the winding number).
 */
import { InstancedMesh, Matrix4, type Mesh, type Object3D, Vector3 } from 'three'

/** Farther than this from every facet a point is only "far"; from a hand's, which are laid anew in every step, less. */
export const NEAR = 0.012
const NEAR_HAND = 0.005
const CELL = 0.006

export interface Solid {
  readonly name: string
  /** Signed: below 0 inside; Infinity farther off than NEAR. In the space of `to`. */
  distance(p: Vector3): number
  /** How far off its skin, inside or out: much quicker, for whoever asks at a great many places. */
  apart(p: Vector3): number
  /** Whether a point is in it, however deep. */
  inside(p: Vector3): boolean
  /** Every corner of it once, in that space. */
  readonly corners: readonly Vector3[]
}

/** The facets of one geometry, sorted into cells. */
export class Shell {
  private readonly tris: Float64Array
  private readonly cells = new Map<number, number[]>()
  readonly corners: Vector3[] = []
  readonly low = new Vector3(Infinity, Infinity, Infinity)
  readonly high = new Vector3(-Infinity, -Infinity, -Infinity)
  private readonly near: number
  constructor(at: { readonly count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }, from = 0, to = at.count, near = NEAR) {
    this.near = near
    const out: number[] = [], seen = new Set<string>(), a = new Vector3(), b = new Vector3(), c = new Vector3()
    for (let i = from; i + 2 < to; i += 3) {
      ;[a, b, c].forEach((v, k) => v.set(at.getX(i + k), at.getY(i + k), at.getZ(i + k)))
      if (b.clone().sub(a).cross(c.clone().sub(a)).lengthSq() < 1e-20) continue
      const n = out.length / 9
      for (const v of [a, b, c]) {
        out.push(v.x, v.y, v.z)
        this.low.min(v)
        this.high.max(v)
        const key = `${Math.round(v.x * 2e5)},${Math.round(v.y * 2e5)},${Math.round(v.z * 2e5)}`
        if (!seen.has(key)) { seen.add(key); this.corners.push(v.clone()) }
      }
      const lo = a.clone().min(b).min(c).subScalar(near), hi = a.clone().max(b).max(c).addScalar(near)
      for (let x = Math.floor(lo.x / CELL); x <= Math.floor(hi.x / CELL); x++) for (let y = Math.floor(lo.y / CELL); y <= Math.floor(hi.y / CELL); y++) for (let z = Math.floor(lo.z / CELL); z <= Math.floor(hi.z / CELL); z++) {
        const key = Shell.key(x, y, z), cell = this.cells.get(key)
        if (cell === undefined) this.cells.set(key, [n])
        else cell.push(n)
      }
    }
    this.tris = Float64Array.from(out)
  }
  private static key(x: number, y: number, z: number): number { return ((x + 2048) * 4096 + (y + 2048)) * 4096 + (z + 2048) }
  distance(x: number, y: number, z: number): number {
    const d = this.off(x, y, z)
    return d === Infinity ? d : d * (this.winds(x, y, z) > 0.5 ? -1 : 1)
  }
  off(x: number, y: number, z: number): number {
    const near = this.cells.get(Shell.key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)))
    if (near === undefined) return Infinity
    let best = this.near * this.near
    for (const n of near) best = Math.min(best, this.apart(n * 9, x, y, z))
    if (best >= this.near * this.near) return Infinity
    return Math.sqrt(best)
  }
  /** The square of how far a point is from one facet. */
  private apart(o: number, x: number, y: number, z: number): number {
    const t = this.tris, ax = t[o]!, ay = t[o + 1]!, az = t[o + 2]!
    const abx = t[o + 3]! - ax, aby = t[o + 4]! - ay, abz = t[o + 5]! - az, acx = t[o + 6]! - ax, acy = t[o + 7]! - ay, acz = t[o + 8]! - az, apx = x - ax, apy = y - ay, apz = z - az
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz
    const sq = (dx: number, dy: number, dz: number): number => dx * dx + dy * dy + dz * dz
    if (d1 <= 0 && d2 <= 0) return sq(apx, apy, apz)
    const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz
    if (d3 >= 0 && d4 <= d3) return sq(bpx, bpy, bpz)
    const vc = d1 * d4 - d3 * d2
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return sq(apx - abx * v, apy - aby * v, apz - abz * v) }
    const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz
    if (d6 >= 0 && d5 <= d6) return sq(cpx, cpy, cpz)
    const vb = d5 * d2 - d1 * d6
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return sq(apx - acx * w, apy - acy * w, apz - acz * w) }
    const va = d3 * d6 - d5 * d4
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return sq(apx - abx - (acx - abx) * w, apy - aby - (acy - aby) * w, apz - abz - (acz - abz) * w) }
    const k = 1 / (va + vb + vc), v = vb * k, w = vc * k
    return sq(apx - abx * v - acx * w, apy - aby * v - acy * w, apz - abz * v - acz * w)
  }
  /** How often the facets go round a point. */
  winds(x: number, y: number, z: number): number {
    if (x < this.low.x || y < this.low.y || z < this.low.z || x > this.high.x || y > this.high.y || z > this.high.z) return 0
    const t = this.tris
    let sum = 0
    for (let o = 0; o < t.length; o += 9) {
      const ax = t[o]! - x, ay = t[o + 1]! - y, az = t[o + 2]! - z, bx = t[o + 3]! - x, by = t[o + 4]! - y, bz = t[o + 5]! - z, cx = t[o + 6]! - x, cy = t[o + 7]! - y, cz = t[o + 8]! - z
      const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz)
      const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)
      sum += Math.atan2(det, la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb)
    }
    return sum / (2 * Math.PI)
  }
}

/** A hand as it is bent now, in the space of `to` (its mesh's matrix is taken as it stands). */
export function handSolid(mesh: Mesh): Solid {
  const shell = new Shell(mesh.geometry.getAttribute('position'), 0, undefined, NEAR_HAND), world = mesh.matrix, inverse = world.clone().invert(), q = new Vector3()
  return { name: mesh.name, distance: (p) => { q.copy(p).applyMatrix4(inverse); return shell.distance(q.x, q.y, q.z) }, apart: (p) => { q.copy(p).applyMatrix4(inverse); return shell.off(q.x, q.y, q.z) }, inside: (p) => { q.copy(p).applyMatrix4(inverse); return shell.winds(q.x, q.y, q.z) > 0.5 }, corners: shell.corners.map((c) => c.clone().applyMatrix4(world)) }
}

const shells = new WeakMap<object, Shell>()
/** Every visible mesh under `root`, a solid each (one for every copy of a piece laid many times), in the root's own space. `still`: its facets never move but as a whole. */
export function solidsOf(root: Object3D, still: (m: Mesh) => boolean, skip: (m: Mesh) => boolean): Solid[] {
  const out: Solid[] = [], back = root.matrixWorld.clone().invert(), at = new Matrix4()
  root.traverseVisible((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh || skip(mesh)) return
    const geometry = mesh.geometry, position = geometry.getAttribute('position'), from = geometry.drawRange.start, to = Math.min(position.count, geometry.drawRange.start + geometry.drawRange.count)
    if (to - from < 3) return
    const whole = from === 0 && to === position.count && still(mesh), shell = (whole ? shells.get(geometry) : undefined) ?? new Shell(position, from, to)
    if (whole) shells.set(geometry, shell)
    const copies = mesh instanceof InstancedMesh ? mesh.count : 1, name = named(mesh)
    for (let k = 0; k < copies; k++) {
      const world = back.clone().multiply(mesh.matrixWorld)
      if (mesh instanceof InstancedMesh) { mesh.getMatrixAt(k, at); world.multiply(at) }
      const inverse = world.clone().invert(), scale = Math.cbrt(Math.abs(world.determinant())), q = new Vector3()
      out.push({ name: copies > 1 ? `${name} ${k + 1}` : name, distance: (p) => { q.copy(p).applyMatrix4(inverse); return shell.distance(q.x, q.y, q.z) * scale }, apart: (p) => { q.copy(p).applyMatrix4(inverse); return shell.off(q.x, q.y, q.z) * scale }, inside: (p) => { q.copy(p).applyMatrix4(inverse); return shell.winds(q.x, q.y, q.z) > 0.5 }, corners: shell.corners.map((c) => c.clone().applyMatrix4(world)) })
    }
  })
  return out
}
function named(o: Object3D): string {
  for (let x: Object3D | null = o; x !== null; x = x.parent) if (x.name !== '') return x === o ? x.name : `${x.name}/${o.name}`
  return 'unnamed'
}

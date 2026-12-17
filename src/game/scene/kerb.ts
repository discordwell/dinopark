/**
 * A pale kerb along the edges of the service road in the breach (R57: near the eye, the paving's
 * edge must separate from the lawn within the eye light's reach, so a player can follow it without
 * the map). The walk's own tile (`ground.path`) now parts from the lawn by itself at night
 * (art/consolidate), so only the road is kerbed. The paving is laid as strips and squares
 * (src/core/view/dressing.ts); the kerb runs along each side of each road strip, broken wherever
 * the ground just beyond it is paved too, a walk included (a junction, a corner, a square). One
 * merged mesh, lit by the night's model.
 */
import * as T from 'three'
import type { EntityView } from '../../contract/view.ts'
import { KERB, REFLECTORS } from '../../core/data/look.ts'
import { assetSpec } from '../../contract/asset-names.ts'

/** A paved rectangle on the ground: centre, half extents along its own x and z, and its turn about +Y. */
export interface Paved {
  readonly x: number
  readonly z: number
  readonly halfX: number
  readonly halfZ: number
  readonly facing: number
  /** Whether a kerb runs along its edges; every paved rectangle still opens the kerbs that meet it. */
  readonly kerbed: boolean
}

const PAVING = new Set(['ground.path', 'ground.service-road'])
const KERBED = new Set(['ground.service-road'])

/** The paved rectangles among the scenery. */
export function pavedRects(scenery: readonly EntityView[]): Paved[] {
  return scenery
    .filter((e) => PAVING.has(e.asset))
    .map((e) => {
      const [w, , d] = assetSpec(e.asset).size
      return { x: e.at.x, z: e.at.z, halfX: (e.length ?? w * e.scale) / 2, halfZ: (d * e.scale) / 2, facing: e.facing, kerbed: KERBED.has(e.asset) }
    })
}

const inside = (p: Paved, x: number, z: number): boolean => {
  const dx = x - p.x
  const dz = z - p.z
  const c = Math.cos(p.facing)
  const s = Math.sin(p.facing)
  // Into the rectangle's own frame (three.js turns +Z toward +X by `facing`).
  const lx = dx * c - dz * s
  const lz = dx * s + dz * c
  return Math.abs(lx) <= p.halfX + 1e-3 && Math.abs(lz) <= p.halfZ + 1e-3
}

/** Kerb runs in the world as [x0, z0, x1, z1, outX, outZ]: from, to, and the outward unit normal. */
export function kerbRuns(rects: readonly Paved[]): [number, number, number, number, number, number][] {
  const runs: [number, number, number, number, number, number][] = []
  const probe = KERB.width + 0.2
  for (const r of rects) {
    if (!r.kerbed) continue
    const c = Math.cos(r.facing)
    const s = Math.sin(r.facing)
    const world = (lx: number, lz: number): [number, number] => [r.x + lx * c + lz * s, r.z - lx * s + lz * c]
    // Each of the four sides: a point on it as t runs -1..1, and its outward normal, in the local frame.
    const sides: [(t: number) => [number, number], [number, number], number][] = [
      [(t) => [r.halfX, t * r.halfZ], [1, 0], r.halfZ],
      [(t) => [-r.halfX, t * r.halfZ], [-1, 0], r.halfZ],
      [(t) => [t * r.halfX, r.halfZ], [0, 1], r.halfX],
      [(t) => [t * r.halfX, -r.halfZ], [0, -1], r.halfX],
    ]
    for (const [along, [nx, nz], half] of sides) {
      const steps = Math.max(1, Math.round((2 * half) / KERB.step))
      const [ox, oz] = world(nx, nz)
      const [cx, cz] = world(0, 0)
      const out: [number, number] = [ox - cx, oz - cz]
      let start: number | null = null
      for (let i = 0; i <= steps; i++) {
        const t = -1 + (2 * (i + 0.5)) / steps
        let open = false
        if (i < steps) {
          const [lx, lz] = along(t)
          const [px, pz] = world(lx + nx * probe, lz + nz * probe)
          open = !rects.some((o) => o !== r && inside(o, px, pz))
        }
        if (open && start === null) start = i
        if (!open && start !== null) {
          const [ax, az] = world(...along(-1 + (2 * start) / steps))
          const [bx, bz] = world(...along(-1 + (2 * i) / steps))
          runs.push([ax, az, bx, bz, out[0], out[1]])
          start = null
        }
      }
    }
  }
  return runs
}

/** The kerb as one mesh over the whole level; none where the level has no road. */
export function createKerb(scenery: readonly EntityView[]): T.Mesh | null {
  const runs = kerbRuns(pavedRects(scenery))
  if (runs.length === 0) return null
  const box = new T.BoxGeometry(1, 1, 1)
  const parts: T.BufferGeometry[] = []
  const m = new T.Matrix4()
  for (const [x0, z0, x1, z1, nx, nz] of runs) {
    const length = Math.hypot(x1 - x0, z1 - z0) + KERB.width
    const off = KERB.width / 2 - KERB.inset
    m.compose(
      new T.Vector3((x0 + x1) / 2 + nx * off, KERB.height / 2, (z0 + z1) / 2 + nz * off),
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.atan2(x1 - x0, z1 - z0)),
      new T.Vector3(KERB.width, KERB.height, length),
    )
    parts.push(box.clone().applyMatrix4(m))
  }
  box.dispose()
  const merged = merge(parts)
  for (const p of parts) p.dispose()
  const mesh = new T.Mesh(merged, new T.MeshLambertMaterial({ color: KERB.colour }))
  mesh.name = 'kerb'
  return mesh
}

/** Non-indexed position and normal buffers of all parts in one geometry. */
export function merge(parts: readonly T.BufferGeometry[]): T.BufferGeometry {
  const flat = parts.map((p) => p.toNonIndexed())
  const count = flat.reduce((n, p) => n + p.getAttribute('position').count, 0)
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  let at = 0
  for (const p of flat) {
    position.set(p.getAttribute('position').array as Float32Array, at * 3)
    normal.set(p.getAttribute('normal').array as Float32Array, at * 3)
    at += p.getAttribute('position').count
    p.dispose()
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.BufferAttribute(position, 3))
  out.setAttribute('normal', new T.BufferAttribute(normal, 3))
  out.computeBoundingSphere()
  return out
}

/**
 * R57 (round five, "between landmarks there are 1 to 2 minutes of black ground"): cat's eyes along
 * both edges of every walk and road, REFLECTORS.every metres apart, each returning the eye's own light
 * to it (src/game/scene/marks.ts), so the way ahead shows as two rows of pale dots out to
 * REFLECTORS.reach metres with no power on, and stops where the paving stops.
 */
export function reflectorPoints(scenery: readonly EntityView[]): { x: number; y: number; z: number }[] {
  const runs = kerbRuns(pavedRects(scenery).map((r) => ({ ...r, kerbed: true })))
  const out: { x: number; y: number; z: number }[] = []
  for (const [x0, z0, x1, z1, nx, nz] of runs) {
    const length = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.round(length / REFLECTORS.every))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      out.push({ x: x0 + (x1 - x0) * t - nx * REFLECTORS.inset, y: REFLECTORS.height, z: z0 + (z1 - z0) * t - nz * REFLECTORS.inset })
    }
  }
  return out
}

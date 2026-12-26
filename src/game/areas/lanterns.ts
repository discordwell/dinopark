/**
 * Paper lanterns let out on the water, on an evening of his own (R388): some to each square he pointed at, lit from within, each rocking and drifting a
 * little by itself, and their light on the water round them. They come one after another from the bank and stay until the evening is over.
 */
import { Group, InstancedMesh, Matrix4, Quaternion, Vector3, type Mesh, type Object3D } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, gold, paper, red, tile } from '../../assets/looks/brochure/ink.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { cellCentre } from '../builder/fbScene.ts'
import type { Light } from '../running/dusk.ts'

/** To a square; seconds in which all of them are out; and how far from its middle they lie. */
const EACH = 11, OUT_IN = 9, REACH = M * 0.44
const GLOW = '#8a4a1a'

export interface Lanterns {
  /** `cells`: the squares of water with lanterns now, none for no evening; `size`: how many times as large as they are the view wants them. */
  frame(cells: readonly number[], seconds: number, size: number): void
  /** Their light on the ground. */
  lit(): readonly Light[]
  dispose(): void
}

export function createLanterns(parent: Object3D): Lanterns {
  const root = new Group(), stock = lookStock('builder')
  parent.add(root)
  const body = (draw: (m: Cut) => void): Mesh => { const m = new Cut(stock); draw(m); return m.finish(false) }
  // A dark raft, and on it a box of paper with the light in it, narrower at its foot, open at the top.
  const raft = body((m) => { m.box('#7a4a26', 0, 0.12, 0, 2.1, 0.2, 2.1) })
  const shade = body((m) => {
    m.surface = tile.lit
    m.lathe((_, k) => (k === 0 ? '#ffd27a' : k === 1 ? '#ffe9b0' : gold), [[0.25, 0.72, 0.72], [1, 0.86, 0.86], [1.9, 0.94, 0.94], [2.05, 0.7, 0.7]], 4)
  })
  const rim = body((m) => { for (const [x, z] of [[0.62, 0.62], [-0.62, 0.62], [0.62, -0.62], [-0.62, -0.62]] as const) m.beam(red, [x * 0.86, 0.2, z * 0.86], [x * 1.06, 2.1, z * 1.06], 0.1); m.box(paper, 0, 2.14, 0, 0.34, 0.06, 0.34) })
  let key = '', time = 0, n = 0, spots: readonly { readonly x: number; readonly z: number; readonly turn: number; readonly at: number }[] = [], lights: readonly Light[] = []
  let meshes: InstancedMesh[] = []
  const matrix = new Matrix4(), q = new Quaternion(), p = new Vector3(), s = new Vector3(), up = new Vector3(0, 1, 0)
  const clear = (): void => { for (const m of meshes) { m.removeFromParent(); m.dispose() } meshes = [] }
  return {
    frame(cells, seconds, size) {
      const now = cells.join()
      if (now !== key) {
        const had = new Set(key.split(',').map(Number))
        if (!key) time = 0
        key = now
        // Those that are out stay where they are; a square more has its own.
        spots = cells.flatMap((c) => { const m = cellCentre(c); return Array.from({ length: EACH }, (_, i) => { const a = (c * 7 + i) * 2.399, far = Math.sqrt((i + 0.6) / EACH) * REACH; return { x: m.x + Math.cos(a) * far, z: m.z + Math.sin(a) * far, turn: a * 1.7, at: had.has(c) ? -OUT_IN : time + (i / EACH) * OUT_IN } }) })
        lights = cells.map((c) => { const m = cellCentre(c); return { x: m.x, z: m.z, r: M * 0.7, ink: GLOW } })
        clear()
        n = spots.length
        meshes = n ? [raft, shade, rim].map((m) => { const i = new InstancedMesh(m.geometry, m.material, n); i.frustumCulled = false; root.add(i); return i }) : []
      }
      if (!n) return
      time += seconds
      spots.forEach((l, i) => {
        const out = Math.min(1, Math.max(0, (time - l.at) / 1.6)), drift = time * 0.12 + l.turn
        p.set(l.x + Math.cos(drift) * 1.4, 0.1 + Math.sin(time * 1.1 + l.turn) * 0.09, l.z + Math.sin(drift * 1.3) * 1.4)
        q.setFromAxisAngle(up, l.turn + Math.sin(time * 0.3 + l.turn) * 0.5)
        s.setScalar(Math.max(0.001, out * size))
        matrix.compose(p, q, s)
        for (const m of meshes) m.setMatrixAt(i, matrix)
      })
      for (const m of meshes) m.instanceMatrix.needsUpdate = true
    },
    lit: () => lights,
    dispose() { clear(); for (const m of [raft, shade, rim]) m.geometry.dispose(); root.removeFromParent() },
  }
}

/**
 * The banks and the pens' drops as the day draws them (core/view/dayRelief.ts, R315): one mesh for a site, in one call.
 * A bank is the lawn raised, in a few flat tones by how it lies to the sun; a drop is painted on the pen's floor as its wall is seen from where the day
 * always looks, so that nothing of the pen has to be lowered.
 */
import type { BufferAttribute, Mesh } from 'three'
import { byFields } from '../../gfx/form/bySize.ts'
import { Cut, lookStock, tile, type V } from '../../assets/looks/brochure/index.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { squareOf, type Relief } from '../../core/view/dayRelief.ts'

const degrees = (d: number): number => (d * Math.PI) / 180
/** Metres along the ground, toward the eye, that a metre of wall covers of what lies before it. */
const COVERS = 1 / Math.tan(degrees(PLAN_LOOK.iso.pitchDegrees))
const TO_EYE = { x: Math.sin(degrees(PLAN_LOOK.iso.yawDegrees)), z: Math.cos(degrees(PLAN_LOOK.iso.yawDegrees)) }
const STONE = { face: '#9c8f7a', foot: '#6f6552', coping: '#e6dabf' } as const
/** Over all that lies on a pen's floor. */
const OVER = 1.1

/** Rows of the ground cut in one piece. */
const ROWS = 12
export function reliefMesh(r: Relief, painted = true): Mesh { const cut = reliefCut(r, painted); let next = cut.next(); while (!next.done) next = cut.next(); return next.value }
/** `painted`: with the pens' drops, as they are seen from above; else the banks alone, for one on his feet, who has the drops themselves (sunkPens.ts). A piece at each asking, and the mesh at the end. */
export function* reliefCut(r: Relief, painted = true): Generator<undefined, Mesh> {
  const m = new Cut(lookStock('builder'))
  const at = (i: number, j: number): V => [i * r.step, r.height[j * r.cols + i]!, j * r.step]
  // One tone goes over into the next where the bank turns, and not at each of its facets: lines at two heights began and ended anywhere, and read as cracks (2026-12-31).
  const over = (i: number, j: number): number => r.height[Math.min(r.rows - 1, Math.max(0, j)) * r.cols + Math.min(r.cols - 1, Math.max(0, i))]!
  const leans: number[] = [], lean = ([x, , z]: V): void => { const i = x / r.step, j = z / r.step; leans.push((over(i - 1, j) - over(i + 1, j)) / (2 * r.step), 1, (over(i, j - 1) - over(i, j + 1)) / (2 * r.step)) }
  const tri = (a: V, b: V, c: V): void => { m.tri('#ffffff', a, b, c); lean(a); lean(b); lean(c) }
  m.surface = tile.bankside
  for (let j = 0; j + 1 < r.rows; j++) {
    if (j % ROWS === ROWS - 1) yield
    for (let i = 0; i + 1 < r.cols; i++) {
      const q = squareOf(r, i, j)
      if (!q) continue
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
      if (q.folds === 'ac') { tri(a, b, c); tri(a, c, d) } else { tri(a, b, d); tri(b, c, d) }
    }
  }
  yield
  for (const w of painted ? r.drops : []) {
    const [dx, dz] = [TO_EYE.x * COVERS * w.deep, TO_EYE.z * COVERS * w.deep]
    m.surface = tile.outcrop
    const p = (x: number, z: number, y = OVER): V => [x, y, z]
    // The far walls are seen from the floor's side; the near ones from their tops alone.
    if (w.side === 'north' || w.side === 'west') {
      m.quad(STONE.face, p(w.x0 + dx, w.z0 + dz), p(w.x1 + dx, w.z1 + dz), p(w.x1, w.z1), p(w.x0, w.z0))
      m.quad(STONE.foot, p(w.x0 + dx * 1.18, w.z0 + dz * 1.18, OVER - 0.02), p(w.x1 + dx * 1.18, w.z1 + dz * 1.18, OVER - 0.02), p(w.x1 + dx, w.z1 + dz, OVER - 0.02), p(w.x0 + dx, w.z0 + dz, OVER - 0.02))
    }
    const [ox, oz] = w.z0 === w.z1 ? [0, 0.6] : [0.6, 0]
    m.quad(STONE.coping, p(w.x0 - ox, w.z0 - oz, 0.5), p(w.x0 + ox, w.z0 + oz, 0.5), p(w.x1 + ox, w.z1 + oz, 0.5), p(w.x1 - ox, w.z1 - oz, 0.5))
  }
  const mesh = m.finish(false)
  ;(mesh.geometry.getAttribute('normal') as BufferAttribute).set(leans)
  mesh.name = 'the banks'
  byFields(mesh, 40)
  mesh.position.y = 0.05
  return mesh
}

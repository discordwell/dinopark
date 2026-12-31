/**
 * The banks and the pens' drops as the day draws them (core/view/dayRelief.ts, R315): one mesh for a site, in one call.
 * A bank is the lawn raised, with lines at its heights; a drop is painted on the pen's floor as its wall is seen from where the day
 * always looks, so that nothing of the pen has to be lowered.
 */
import type { Mesh } from 'three'
import { byFields } from '../../gfx/form/bySize.ts'
import { Cut, lookStock, tile, type V } from '../../assets/looks/brochure/index.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { squareOf, type Relief } from '../../core/view/dayRelief.ts'

const degrees = (d: number): number => (d * Math.PI) / 180
/** Metres along the ground, toward the eye, that a metre of wall covers of what lies before it. */
const COVERS = 1 / Math.tan(degrees(PLAN_LOOK.iso.pitchDegrees))
const TO_EYE = { x: Math.sin(degrees(PLAN_LOOK.iso.yawDegrees)), z: Math.cos(degrees(PLAN_LOOK.iso.yawDegrees)) }
/** Toward the day's sun along the ground, as its inks have it (looks/brochure/press.ts). */
const SUN = { x: -0.568, z: 0.823 } as const
/**
 * The lines a bank is stepped by, at these heights, as on a relief map: pale and thin on the side the sun is on, darker and broader on the other. The
 * lawn takes no ink of its own, so these are all that says how high it is. Two of them, near the lawn's own greens: four dark ones read as cracks.
 */
const STEPS = { at: [1, 2.8], wide: [0.3, 0.75], lit: ['#b5dc7c', '#93cc6d', '#6fbb66', '#57ad63', '#4a9f5f'] } as const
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
  const tri = (a: V, b: V, c: V): void => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as const
    m.surface = tile.lawn
    m.tri('#ffffff', a, b, c)
    const down = Math.hypot(n[0], n[2])
    if (down < 1e-6) return
    // How far the way down turns from the sun: 0 toward it, 1 away.
    const away = (1 - (n[0] * SUN.x + n[2] * SUN.z) / down) / 2
    const wide = STEPS.wide[0] + (STEPS.wide[1] - STEPS.wide[0]) * away
    const ink = STEPS.lit[Math.round(away * (STEPS.lit.length - 1))]!
    const [ox, oz] = [(n[0] / down) * wide, (n[2] / down) * wide]
    m.surface = tile.land
    for (const y of STEPS.at) {
      const cut = ([[a, b], [b, c], [c, a]] as const).flatMap(([p, q]) => ((p[1] < y) === (q[1] < y) ? [] : [[p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), p[2] + ((q[2] - p[2]) * (y - p[1])) / (q[1] - p[1])] as const]))
      if (cut.length < 2) continue
      const [[x0, z0], [x1, z1]] = [cut[0]!, cut[1]!]
      const low = y - (wide * down) / n[1]
      m.quad(ink, [x0, y + 0.08, z0], [x1, y + 0.08, z1], [x1 + ox, low + 0.08, z1 + oz], [x0 + ox, low + 0.08, z0 + oz])
    }
  }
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
  mesh.name = 'the banks'
  byFields(mesh, 40)
  mesh.position.y = 0.05
  return mesh
}

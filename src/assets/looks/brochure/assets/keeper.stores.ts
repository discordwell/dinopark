import { Cut, define, instance } from '../kit.ts'
import { K, stencil } from '../keeper.ts'

// What came down the week before, by the variant (roomDress.ts): cartons of dressings with their red cross, jerrycans, two gas bottles chained to the
// wall, sacks of milk for the young, a stretcher. Origin on the wall, front +Z. 2026-12-23: the crates were of darts, one broken open on
// rows of yellow, and by a light like this one it was a crate of brass.
export default define('keeper.stores', (press, variant) => {
  const kit = Math.max(0, variant % 5)
  const m = new Cut(press)
  const carton = (x: number, y: number, z: number, w: number, h: number, d: number, open = false) => {
    m.box('#cdbd97', x, y + h / 2, z, w, h, d)
    m.panel('#b3a27a', x, y + h - 0.05, z + d / 2 + 0.004, w, 0.05)
    m.panel('#f3efdf', x, y + h * 0.48, z + d / 2 + 0.006, 0.3, 0.3)
    m.panel('#c8372a', x, y + h * 0.48, z + d / 2 + 0.009, 0.22, 0.07)
    m.panel('#c8372a', x, y + h * 0.48, z + d / 2 + 0.01, 0.07, 0.22)
    if (!open) return
    // Its flaps up on what it was packed in: whoever was here before took what it held.
    for (const s of [-1, 1]) m.at([x + (s * w) / 2, y + h, z], 0, () => m.box('#bfae86', s * 0.1, 0.09, 0, 0.03, 0.26, d), 1, -s * 0.6)
    m.box(K.soot, x, y + h + 0.004, z, w - 0.08, 0.012, d - 0.08)
    for (const [a, b, t] of [[-0.18, 0.08, 0.4], [0.12, -0.1, -0.6], [0.2, 0.12, 0.2]] as const) m.at([x + a, y + h + 0.02, z + b], t, () => m.box('#e2dcc4', 0, 0, 0, 0.16, 0.05, 0.1), 1, 0.3)
  }
  const can = (x: number, z: number, ink: string) => {
    m.box(ink, x, 0.26, z, 0.3, 0.52, 0.42)
    m.box(ink, x, 0.57, z - 0.05, 0.08, 0.1, 0.26)
    m.post(K.bone, x, 0.56, z + 0.15, 0.05, 0.08, 0.05, 7)
  }
  if (kit !== 3) {
    carton(-0.6, 0, 0.46, 0.92, 0.5, 0.7)
    if (kit !== 1) carton(-0.66, 0.51, 0.44, 0.78, 0.46, 0.6, kit === 4)
    if (kit === 0) carton(-0.52, 0.98, 0.42, 0.66, 0.4, 0.52, true)
  } else {
    // Milk for what hatches: sacks one on another, a scoop, bottles with long teats.
    for (let i = 0; i < 4; i++) m.at([-0.6 + (i % 2) * 0.05, 0.13 + i * 0.24, 0.48], 0.08 * (i - 1), () => m.box(i % 2 ? '#e6dfc6' : '#d6cdaf', 0, 0, 0, 1.0, 0.23, 0.66))
    m.panel('#4c8a78', -0.58, 0.86, 0.82, 0.5, 0.12)
    for (let i = 0; i < 3; i++) {
      m.post('#eef4ea', 0.2 + i * 0.2, 0.17, 0.5, 0.075, 0.34, 0.07, 8)
      m.post(K.rust, 0.2 + i * 0.2, 0.42, 0.5, 0.04, 0.18, 0.02, 6)
    }
  }
  if (kit === 1 || kit === 2) {
    can(0.12, 0.5, '#3f6f8c')
    can(0.46, 0.56, '#d9dccb')
  }
  if (kit === 0 || kit === 4) can(0.3, 0.6, '#3f6f8c')
  if (kit === 4) {
    // The stretcher they had out, rolled on its poles.
    for (const s of [-1, 1]) m.beam('#8a6a3c', [0.1 + s * 0.1, 0.05, 0.86], [-0.25 + s * 0.1, 1.92, 0.1], 0.06)
    m.beam('#7d8a6a', [0.08, 0.3, 0.8], [-0.2, 1.7, 0.2], 0.26, 0.16)
  }
  if (kit === 1) m.at([-0.66, 0.51, 0.5], 0.5, () => {
    // One carton burst on the floor beside, with nothing in it.
    m.at([0.9, -0.36, 0.42], 0.4, () => m.box('#cdbd97', 0, 0, 0, 0.5, 0.3, 0.6), 1, 0.4)
  })
  for (const [x, col] of [[0.92, K.green], [0.64, K.bone]] as const) {
    m.post(col, x, 0.8, 0.2, 0.13, 1.6, 0.13, 9)
    m.post(K.bright, x, 1.68, 0.2, 0.06, 0.16)
    m.box('#f3efdf', x, 1.3, 0.32, 0.18, 0.12, 0.02)
  }
  m.box(K.iron, 0.78, 1.15, 0.34, 0.66, 0.05, 0.03)
  stencil(m, String(kit + 1), -0.42, 1.72, 0.02, 0.4, 0.5, 0.1, K.shade)
  return instance(m.finish(false))
})

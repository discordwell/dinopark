import { portrait } from '../wildlife.ts'
import { define, Cut, gold, ink, instance, paper, sea, tile, banner, title, cap } from '../kit.ts'

export default define('prop.bench', (press, variant) => {
  const m = new Cut(press)
  for (const s of [-1, 1]) {
    const x = s * 0.78
    m.box(ink, x, 0.047, 0, 0.21, 0.094, 0.56)
    m.beam(sea, [x, 0.07, 0], [x, 0.41, -0.096], 0.125)
    m.box(sea, x, 0.38, 0.03, 0.11, 0.088, 0.53)
    m.beam(ink, [x, 0.36, -0.16], [x, 0.883, -0.281], 0.063)
    m.beam(sea, [x, 0.43, 0.177], [x, 0.654, 0.108], 0.052)
    m.box(gold, x, 0.64, -0.021, 0.092, 0.052, 0.37)
  }
  for (const z of [-0.126, 0.05, 0.226]) m.box(gold, 0, 0.45, z, 2, 0.068, 0.155)
  m.box(ink, 0, 0.55, -0.191, 1.98, 0.098, 0.065)
  m.box(paper, 0, 0.762, -0.205, 2, 0.286, 0.078)
  m.label(title, 0, 0.759, -0.16, 1.14, 0.25)
  for (const s of [-1, 1]) m.panel(sea, s * 0.79, 0.762, -0.16, 0.29, 0.091)
  // On a paired seat the visitor's own things are already on the ground.
  if (m.night && variant !== 1) {
    // A cap, a little gift bag and its broken handle.
    cap(m, 0.33, 0.486, 0.015, -0.35)
    m.at([-0.26, 0.489, 0.191], 0.05, () => {
      m.surface = tile.leaflet
      m.box(paper, 0, 0.02, 0, 0.31, 0.042, 0.172)
      m.quad(paper, [-0.155, 0, 0.102], [0.155, 0, 0.102], [0.171, -0.34, 0.115], [-0.11, -0.34, 0.115])
      m.label(m.night ? portrait(variant) : banner, 0.015, -0.162, 0.119, 0.221, 0.318, true)
      m.beam(ink, [-0.12, 0.044, 0.063], [-0.21, 0.096, -0.072], 0.017)
      m.beam(ink, [0.12, 0.044, 0.063], [0.069, 0.074, -0.084], 0.015)
    })
  }
  m.shadowShape((c) => {
    c.panel(ink, 0, 0.693, -0.201, 2, 0.43)
    c.box(ink, 0, 0.45, 0, 2, 0.09, 0.56)
  })
  return instance(m.finish())
})

import { Cut, define, instance, paper, sides, tile } from '../kit.ts'

// A single concrete pour under the whole crossing. Thin expansion joints
// and the outer inlay sit above it so the view stays quiet at low angles.
export default define(
  'zone.floor',
  (press) => {
    const m = new Cut(press)
    const seam = '#768580'
    m.box('#a1a99d', 0, 0.006, 0, 24, 0.012, 20)
    m.box('#858e84', 0, 4.94, 0, 24, 0.12, 20)
    for (let x = -10; x <= 10; x += 4) m.box(seam, x, 0.014, 0, 0.035, 0.004, 20)
    for (let z = -8; z <= 8; z += 4) {
      m.box(seam, 0, 0.014, z, 24, 0.004, 0.035)
      m.box('#637372', 0, 4.77, z, 24, 0.22, 0.23)
      for (const s of sides) m.box('#b4beb1', 0, 4.71, z + s * 0.15, 24, 0.1, 0.065)
    }
    for (const s of sides) {
      for (const [off, col, w] of [
        [0, '#486761', 0.19],
        [0.21, paper, 0.06],
      ] as const) {
        m.box(col, (10 + off) * s, 0.02, 0, w, 0.005, 16.48)
        m.box(col, 0, 0.02, (8 + off) * s, 20, 0.005, w)
      }
      m.box('#465355', s * 10, 4.46, 0, 0.47, 0.34, 20)
      for (let z = -9; z <= 9; z++) m.box(seam, s * 10, 4.44, z, 0.52, 0.42, 0.087)
    }
    for (const x of [-8, 0, 8])
      for (const z of [-7, 0, 7]) {
        m.box('#404949', x, 4.6, z, 3.36, 0.48, 0.79)
        m.box('#c6cdc1', x, 4.35, z, 3.49, 0.13, 0.86)
        m.surface = tile.lit
        for (const sign of sides) m.box(paper, x, 4.25, z + sign * 0.18, 3.19, 0.09, 0.21)
        m.surface = tile.enamel
      }
    return instance(m.finish(false))
  },
  () => [-8, 0, 8].flatMap((x) => [-7, 0, 7].map((z) => [x, 3.71, z, 5.5] as const)),
)

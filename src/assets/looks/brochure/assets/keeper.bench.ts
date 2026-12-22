import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// Where they sat: a workbench with a kettle on its ring, mugs, a lamp left on over somebody's book, a wireless; a chair
// pushed back with a jacket over it. Origin on the wall, front +Z.
export default define('keeper.bench', (press) => {
  const m = new Cut(press)
  const wood = '#8c6a41'
  m.box(wood, 0, 0.86, 0.42, 3, 0.08, 0.8)
  m.box('#6e5232', 0, 0.8, 0.8, 3, 0.05, 0.03)
  for (const x of [-1.4, 1.4]) for (const z of [0.12, 0.74]) m.box(K.iron, x, 0.41, z, 0.09, 0.82, 0.09)
  m.box(K.green, 0.95, 0.44, 0.42, 0.8, 0.7, 0.68)
  for (const y of [0.26, 0.5, 0.7]) m.box(K.bone, 0.95, y, 0.765, 0.24, 0.04, 0.02)
  // A shelf: tins, a row of files, a clock stopped at the hour it went dark.
  m.box(wood, -0.3, 1.86, 0.16, 2.2, 0.05, 0.3)
  for (const [i, col] of [K.rust, K.mint, K.ochre, K.bone, K.green, K.rust, K.bone].entries()) m.box(col, -1.2 + i * 0.13, 2.05, 0.15, 0.1, 0.34, 0.24)
  for (const [i, col] of [K.ochre, K.steel, K.bone].entries()) m.post(col, 0.05 + i * 0.24, 1.98, 0.17, 0.08, 0.2, 0.08, 7)
  m.at([1.1, 2.24, 0.05], 0, () => {
    m.disc(K.iron, 0, 0, 0, 0.3, 0.3, 12)
    m.disc(K.bone, 0, 0.012, 0, 0.25, 0.25, 12)
    m.beam(K.soot, [0, 0.02, 0], [0.02, 0.02, -0.19], 0.035, 0.01)
    m.beam(K.soot, [0, 0.02, 0], [0.13, 0.02, 0.05], 0.04, 0.01)
  }, 1, 0, PI / 2)
  // Papers pinned over the bench, curling.
  for (const [x, y, w, h, r] of [[-1.2, 1.42, 0.3, 0.4, 0.06], [-0.82, 1.38, 0.34, 0.26, -0.05], [0.72, 1.36, 0.28, 0.38, 0.04]] as const) m.at([x, y, 0.03], 0, () => {
    m.panel(K.bone, 0, 0, 0, w, h)
    for (let i = 0; i < 3; i++) m.panel(K.joint, 0, h * (0.26 - i * 0.2), 0.004, w * 0.72, 0.022)
  }, 1, r)
  // The kettle on its ring, still warm: its ring glows.
  m.box(K.soot, -1.05, 0.93, 0.42, 0.46, 0.07, 0.42)
  m.surface = tile.interlock
  m.at([-1.05, 0.972, 0.42], 0, () => m.disc('#e0682c', 0, 0, 0, 0.17, 0.17, 10))
  m.surface = tile.armour
  m.lathe((_, j) => ['#5f726e', K.steel, K.steel, K.bright][j]!, [[0.985, 0.17, 0.17, -1.05, 0.42], [1.05, 0.19, 0.19, -1.05, 0.42], [1.2, 0.15, 0.15, -1.05, 0.42], [1.25, 0.06, 0.06, -1.05, 0.42], [1.27, 0.03, 0.03, -1.05, 0.42]], 10)
  m.surface = tile.enamel
  m.beam(K.steel, [-0.92, 1.08, 0.42], [-0.76, 1.22, 0.42], 0.055)
  m.beam(K.soot, [-1.2, 1.2, 0.42], [-1.05, 1.42, 0.42], 0.04)
  m.beam(K.soot, [-1.05, 1.42, 0.42], [-0.9, 1.2, 0.42], 0.04)
  for (const [x, z, col] of [[-0.55, 0.6, K.bone], [-0.38, 0.4, K.mint], [0.2, 0.66, K.bone]] as const) m.post(col, x, 0.96, z, 0.05, 0.12, 0.055, 7)
  // The lamp, its arm bent over an open book.
  m.post(K.iron, 0.62, 0.92, 0.24, 0.12, 0.05, 0.1, 8)
  m.beam(K.iron, [0.62, 0.92, 0.24], [0.7, 1.34, 0.2], 0.04)
  m.beam(K.iron, [0.7, 1.34, 0.2], [0.42, 1.5, 0.42], 0.04)
  m.at([0.36, 1.44, 0.46], 0, () => m.lathe(K.green, [[0, 0.17, 0.17], [0.14, 0.07, 0.07]], 8, false), 1, 0.3)
  m.surface = tile.interlock
  m.at([0.36, 1.445, 0.46], 0, () => m.disc(K.glow, 0, 0, 0, 0.15, 0.15, 8), 1, 0.3)
  m.surface = tile.enamel
  m.box(K.bone, 0.24, 0.915, 0.5, 0.2, 0.02, 0.28)
  m.box(K.bone, 0.45, 0.915, 0.5, 0.2, 0.02, 0.28)
  m.box(K.joint, 0.345, 0.93, 0.5, 0.015, 0.01, 0.28)
  // The wireless.
  m.box('#6b4527', 1.15, 1.08, 0.34, 0.56, 0.36, 0.26)
  m.box(K.ochre, 1.02, 1.08, 0.475, 0.24, 0.24, 0.01)
  m.box(K.soot, 1.3, 1.12, 0.475, 0.16, 0.1, 0.01)
  m.beam(K.steel, [1.36, 1.26, 0.3], [1.5, 1.8, 0.2], 0.02)
  // The chair turned out from it, and the jacket.
  m.at([-0.15, 0, 1.0], 0.5, () => {
    for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) m.box(K.iron, x, 0.22, z, 0.045, 0.44, 0.045)
    m.box(wood, 0, 0.46, 0, 0.48, 0.05, 0.48)
    for (const x of [-0.2, 0.2]) m.box(K.iron, x, 0.72, 0.21, 0.045, 0.5, 0.045)
    m.box(wood, 0, 0.88, 0.21, 0.48, 0.18, 0.04)
    // Ochre canvas, a pale band, one sleeve to the floor.
    const coat = '#b8792d'
    m.box(coat, 0, 0.96, 0.22, 0.56, 0.07, 0.16)
    m.box(coat, 0, 0.68, 0.3, 0.52, 0.56, 0.05)
    m.box('#d9d4b0', 0, 0.62, 0.33, 0.53, 0.08, 0.01)
    m.beam(coat, [-0.27, 0.94, 0.26], [-0.34, 0.3, 0.3], 0.13, 0.08)
    m.beam(coat, [0.27, 0.94, 0.26], [0.31, 0.46, 0.31], 0.13, 0.08)
    m.box('#d9d4b0', -0.33, 0.42, 0.3, 0.14, 0.07, 0.09)
  })
  return instance(m.finish(false))
}, () => [[0.36, 1.35, 0.6, 1.4, undefined, 'sodium']])

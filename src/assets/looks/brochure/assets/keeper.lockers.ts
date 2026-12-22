import { Cut, define, instance, tile } from '../kit.ts'
import { K, streak } from '../keeper.ts'

// Five steel lockers, dented where they have been kicked shut; one stands open on a hanging waterproof, a pair of boots
// and a photograph; helmets on top. Origin on the wall, front +Z.
export default define('keeper.lockers', (press) => {
  const m = new Cut(press)
  const doors = ['#4f7566', '#4f7566', '#587d6d', '#4f7566', '#6d7a5a']
  const D = 0.55
  for (let i = 0; i < 5; i++) {
    const x = -1.26 + i * 0.63
    if (i === 2) {
      // The open one.
      m.box(K.soot, x, 1.05, 0.02, 0.6, 2.02, 0.03)
      for (const s of [-1, 1]) m.box('#3f5f52', x + s * 0.3, 1.05, D / 2, 0.025, 2.02, D)
      m.box('#3f5f52', x, 1.72, D / 2, 0.58, 0.03, D)
      m.box('#3f5f52', x, 0.1, D / 2, 0.6, 0.12, D)
      m.box('#c9a33a', x, 1.15, 0.3, 0.42, 0.86, 0.16)
      m.beam('#c9a33a', [x - 0.21, 1.5, 0.3], [x - 0.24, 0.92, 0.34], 0.12)
      m.beam('#c9a33a', [x + 0.21, 1.5, 0.3], [x + 0.24, 0.92, 0.34], 0.12)
      m.box('#a7842b', x, 1.6, 0.31, 0.2, 0.12, 0.14)
      for (const s of [-1, 1]) {
        m.box(K.soot, x + s * 0.12, 0.33, 0.32, 0.13, 0.34, 0.16)
        m.box(K.soot, x + s * 0.12, 0.2, 0.38, 0.13, 0.1, 0.28)
      }
      m.box(K.bone, x + 0.05, 1.83, 0.4, 0.16, 0.18, 0.02)
      m.at([x - 0.3, 1.05, D], -1.95, () => {
        m.box('#587d6d', 0.3, 0, 0, 0.6, 1.98, 0.03)
        m.box(K.bone, 0.32, 0.42, 0.02, 0.22, 0.28, 0.01)
        m.box('#51707c', 0.32, 0.45, 0.028, 0.16, 0.14, 0.01)
      })
      continue
    }
    m.box(doors[i]!, x, 1.05, D / 2, 0.6, 2.02, D)
    m.box(K.soot, x - 0.305, 1.05, D + 0.004, 0.025, 2.0, 0.01)
    for (let k = 0; k < 4; k++) m.box(K.soot, x, 1.86 - k * 0.07, D + 0.004, 0.34, 0.025, 0.01)
    m.box(K.bone, x, 1.48, D + 0.006, 0.22, 0.09, 0.01)
    m.box(K.bright, x + 0.21, 1.1, D + 0.02, 0.05, 0.2, 0.04)
    if (i % 2) m.box(K.ochre, x + 0.21, 0.96, D + 0.04, 0.08, 0.09, 0.05)
    streak(m, x - 0.12, 0.6, D + 0.008, 0.14, 0.5)
  }
  m.box(K.iron, 0, 0.03, D / 2, 3.18, 0.08, D + 0.04)
  m.box('#3f5f52', 0, 2.08, D / 2, 3.18, 0.05, D + 0.04)
  for (const [x, col] of [[-1.1, K.ochre], [-0.62, K.bone], [0.72, K.ochre]] as const) {
    m.lathe(col, [[2.11, 0.2, 0.24, x, 0.3], [2.17, 0.19, 0.22, x, 0.3], [2.32, 0.1, 0.12, x, 0.3], [2.34, 0.02, 0.02, x, 0.3]], 9)
    m.box(col, x, 2.115, 0.52, 0.3, 0.02, 0.12)
  }
  m.surface = tile.pond
  m.disc(K.water, -0.05, 0.012, 0.95, 0.5, 0.28, 9, 0.15)
  m.surface = tile.enamel
  return instance(m.finish(false))
})

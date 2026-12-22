import { Cut, define, instance, PI, tile } from '../kit.ts'
import { K, SECTION, penSign, pipe, rib, shell, streak } from '../keeper.ts'

// Four metres of the keepers' way, local +X toward the pen. Kind 0 and 1 plain, 2 the pen's sign, 3 a leak.
export default define('keeper.tunnel', (press, variant) => {
  const kind = variant % 10
  const plate = Math.floor(variant / 10) % 10
  const pen = Math.floor(variant / 100)
  const m = new Cut(press)
  shell(m, -2, 2)
  rib(m, -1.9, 0.2)
  rib(m, 0)
  // The mains: a lagged heating pipe on one side, its bands and clamps, and a cold one under it.
  pipe(m, K.lagging, -2, 2, 2.42, -1.22, 0.17)
  for (const x of [-1.35, 0.65]) pipe(m, K.shade, x - 0.07, x + 0.07, 2.42, -1.22, 0.19)
  pipe(m, K.mint, -2, 2, 2.2, -1.4, 0.055, 6)
  // The cable tray on the other: four runs, sagging between the ribs.
  m.box(K.iron, 0, 2.27, 1.24, 4, 0.03, 0.4)
  m.box(K.steel, 0, 2.31, 1.05, 4, 0.1, 0.025)
  for (const [i, col] of [K.soot, K.ochre, K.soot, K.mint].entries()) {
    const z = 1.12 + i * 0.09
    for (const [a, b, u, v] of [[-2, -1, 2.36, 2.3], [-1, 0, 2.3, 2.36], [0, 1, 2.36, 2.3], [1, 2, 2.3, 2.36]] as const) m.beam(col, [a, u, z], [b, v, z], 0.06)
  }
  const left = (f: () => void) => m.at([0, 0, 0], 0, f)
  const right = (f: () => void) => m.at([0, 0, 0], PI, f)
  const face = -SECTION.wall + 0.02
  if (kind === 1) {
    left(() => {
      // A stop valve on a branch down into the floor.
      m.post(K.mint, -1, 1.1, face + 0.1, 0.06, 2.2, 0.06, 6)
      m.at([-1, 1.32, face + 0.24], 0, () => {
        m.lathe(K.ochre, [[-0.02, 0.2, 0.2], [0.02, 0.2, 0.2], [0.02, 0.15, 0.15], [-0.02, 0.15, 0.15], [-0.02, 0.2, 0.2]], 10, false)
        for (const r of [0, PI / 2]) m.at([0, 0, 0], r, () => m.box(K.ochre, 0, 0, 0, 0.34, 0.03, 0.05))
        m.post(K.iron, 0, -0.06, 0, 0.04, 0.16)
      }, 1, 0, PI / 2)
      streak(m, -1.03, 1.18, face, 0.22, 0.9)
    })
    right(() => {
      m.box(K.steel, 0.9, 1.55, face + 0.09, 0.62, 0.78, 0.2)
      m.box(K.iron, 0.9, 1.55, face + 0.2, 0.5, 0.66, 0.02)
      m.box(K.ochre, 0.9, 1.66, face + 0.215, 0.2, 0.17, 0.01)
      m.box(K.iron, 0.75, 2.1, face + 0.06, 0.06, 0.4, 0.06)
      m.box(K.iron, 1.04, 2.1, face + 0.06, 0.06, 0.4, 0.06)
    })
  }
  if (kind === 2) {
    left(() => penSign(m, plate, pen, 1.66, face, 1))
    right(() => penSign(m, plate, pen, 1.66, face, -1))
  }
  if (kind === 3) {
    left(() => {
      streak(m, 0.68, 2.3, face, 0.5, 2.1)
      streak(m, 0.5, 2.3, face + 0.002, 0.16, 1.5, K.joint)
      streak(m, -0.5, 1.13, face, 0.12, 0.6)
    })
    // The bucket that has stood under the joint for years.
    m.lathe((i, j) => (j === 2 ? K.water : i % 2 ? K.steel : K.shade), [[0.01, 0.13, 0.13, 0.65, -1.3], [0.34, 0.18, 0.18, 0.65, -1.3], [0.34, 0.16, 0.16, 0.65, -1.3], [0.28, 0.15, 0.15, 0.65, -1.3]], 8)
    m.surface = tile.pond
    m.disc(K.water, 0.4, 0.066, -0.3, 0.7, 0.34, 9, 0.14)
    m.surface = tile.enamel
  }
  return instance(m.finish(false))
})

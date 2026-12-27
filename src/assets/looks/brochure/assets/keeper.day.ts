import { Cut, PI, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'
import { LEFT } from './keeper.chest.ts'

// What stands and lies about the six keepers by day (R417; src/game/running/sixByDay.ts), each by its own middle on the ground: 0 a stool, 1 an upturned feed box to lay something on, 2 a feed bucket,
// 3 a bench for two; from 10 on, in the same order, the very things that lie in the night's cupboards (keeper.chest), as they were when they were somebody's.
const oak = '#b98a4a', pale = '#d3a869', dark = '#7d5a30'

const PIECES: readonly ((m: Cut) => void)[] = [
  (m) => {
    m.post(oak, 0, 0.43, 0, 0.21, 0.05, 0.21, 10)
    m.post(pale, 0, 0.458, 0, 0.185, 0.012, 0.185, 10)
    for (let k = 0; k < 3; k++) { const a = (k * 2 * PI) / 3 + 0.4; m.beam(dark, [Math.sin(a) * 0.1, 0.42, Math.cos(a) * 0.1], [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], 0.04) }
  },
  (m) => {
    m.box(oak, 0, 0.17, 0, 0.62, 0.3, 0.44)
    m.box(pale, 0, 0.33, 0, 0.66, 0.03, 0.48)
    for (const z of [-0.226, 0.226]) for (const y of [0.1, 0.22]) m.box(dark, 0, y, z, 0.6, 0.02, 0.012)
  },
  (m) => {
    m.lathe('#7f9aa0', [[0, 0.12, 0.12], [0.27, 0.17, 0.17]], 10)
    m.lathe('#a9c0c4', [[0.262, 0.178, 0.178], [0.288, 0.178, 0.178]], 10)
    // The feed in it, and the bow, up.
    m.post('#5f8f4a', 0, 0.277, 0, 0.15, 0.03, 0.15, 8)
    const y = 0.28, top = 0.47
    m.beam(K.iron, [-0.172, y, 0], [-0.1, top, 0], 0.016)
    m.beam(K.iron, [0.172, y, 0], [0.1, top, 0], 0.016)
    m.beam('#c8372a', [-0.105, top, 0], [0.105, top, 0], 0.03)
  },
  (m) => {
    for (const z of [-0.13, 0.02, 0.17]) m.box(z > 0.1 ? pale : oak, 0, 0.455, z, 1.7, 0.045, 0.13)
    for (const x of [-0.68, 0.68]) {
      m.box(dark, x, 0.22, 0.02, 0.07, 0.43, 0.36)
      m.beam(dark, [x, 0.42, -0.16], [x, 0.88, -0.27], 0.055)
    }
    for (const [y, z] of [[0.66, -0.2], [0.82, -0.24]] as const) m.box(oak, 0, y, z, 1.7, 0.11, 0.035)
  },
]

export default define('keeper.day', (press, variant) => {
  const m = new Cut(press), draw = variant >= 10 ? LEFT[(variant - 10) % LEFT.length]! : PIECES[Math.max(0, variant) % PIECES.length]!
  m.surface = tile.enamel
  draw(m)
  return instance(m.finish(false))
})

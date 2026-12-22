import { Cut, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// A ship's bulkhead lamp in its cage, hung from a tunnel's ceiling: origin at its foot, its plate HANGS over that, long side along X.
const HANGS = 0.315
export default define('keeper.lamp', (press) => {
  const m = new Cut(press)
  m.at([0, HANGS, 0], 0, () => {
    m.box(K.iron, 0, -0.05, 0, 0.9, 0.1, 0.36)
    m.surface = tile.interlock
    m.box(K.amber, 0, -0.18, 0, 0.72, 0.16, 0.22)
    m.box(K.glow, 0, -0.265, 0, 0.56, 0.02, 0.14)
    m.surface = tile.enamel
    for (const x of [-0.4, -0.13, 0.13, 0.4]) {
      for (const s of [-1, 1]) m.box(K.iron, x, -0.19, s * 0.14, 0.035, 0.22, 0.03)
      m.box(K.iron, x, -0.3, 0, 0.035, 0.03, 0.3)
    }
  })
  return instance(m.finish(false))
}, () => [[0, HANGS - 0.55, 0, 3, undefined, 'tunnel']])

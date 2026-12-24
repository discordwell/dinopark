import { Cut, define, instance, tile } from '../kit.ts'
import { K } from '../keeper.ts'

// A ship's bulkhead lamp in its cage, hung from a tunnel's ceiling: origin at its foot, its plate HANGS over that, long side along X. By the variant: 0 amber, 1 a
// cold tube put in since, 2 out, hanging by one end, 3 out as it hangs.
const HANGS = 0.315
export default define('keeper.lamp', (press, variant) => {
  const m = new Cut(press)
  const dead = variant === 2, out = dead || variant === 3
  m.at([dead ? -0.12 : 0, HANGS, 0], 0, () => {
    m.box(K.iron, 0, -0.05, 0, 0.9, 0.1, 0.36)
    m.surface = out ? tile.enamel : tile.interlock
    m.box(out ? '#3a3a30' : variant === 1 ? '#d3ecec' : K.amber, 0, -0.18, 0, 0.72, 0.16, 0.22)
    m.box(out ? '#2b2c26' : variant === 1 ? '#f2ffff' : K.glow, 0, -0.265, 0, 0.56, 0.02, 0.14)
    m.surface = tile.enamel
    for (const x of [-0.4, -0.13, 0.13, 0.4]) {
      for (const s of [-1, 1]) m.box(K.iron, x, -0.19, s * 0.14, 0.035, 0.22, 0.03)
      m.box(K.iron, x, -0.3, 0, 0.035, 0.03, 0.3)
    }
  }, 1, dead ? -0.42 : 0)
  if (dead) m.beam(K.soot, [0.5, HANGS, 0], [0.32, HANGS - 0.24, 0], 0.03)
  return instance(m.finish(false))
}, (_clip, _t, variant) => (variant >= 2 ? [] : [[0, HANGS - 0.55, 0, 3, undefined, variant === 1 ? 'cold' : 'tunnel']]))

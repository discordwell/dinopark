import { define, instance, Cut, lettering, nightOnly, paper, tile } from '../kit.ts'

export default define('prop.keycap', (press, variant) => {
  if (!press.night) return nightOnly(press)
  const key = ['E', 'M', 'SHIFT', 'W'][variant] ?? 'E'
  const m = new Cut(press)
  const w = key === 'SHIFT' ? 0.76 : 0.218
  const black = '#071115'
  m.surface = tile.lens
  m.box(black, 0, 0.104, 0, w, 0.208, 0.016)
  m.panel('#907d53', 0, 0.104, 0.009, w - 0.024, 0.182)
  m.panel(paper, 0, 0.112, 0.011, w - 0.035, 0.156)
  if (key === 'W') {
    // A higher centre and flat feet stay apart at thirteen pixels.
    for (const s of [-1, 1]) {
      m.quad(
        black,
        [s * 0.077, 0.17, 0.013],
        [s * 0.048, 0.17, 0.013],
        [s * 0.031, 0.052, 0.013],
        [s * 0.059, 0.052, 0.013],
      )
      m.quad(
        black,
        [s * 0.05, 0.052, 0.013],
        [s * 0.027, 0.052, 0.013],
        [-s * 0.011, 0.136, 0.013],
        [s * 0.013, 0.136, 0.013],
      )
    }
  } else lettering(m, key, 0, 0.112, 0.013, key === 'SHIFT' ? 0.646 : 0.153, 0.126, black)
  return instance(m.finish(false))
})

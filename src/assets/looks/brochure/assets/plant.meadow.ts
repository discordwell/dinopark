import { shrub, spray } from '../foliage.ts'
import { Cut, define, instance, random, tile, type V } from '../kit.ts'

// Broad leaves and flat, cupped flowers read at both plan and shoe height.
// Keep red out of the night print, including the signal separation.
export default define('plant.meadow', (press, variant) => {
  const m = new Cut(press),
    v = Math.abs(variant % 4)
  const r = random(5993 + v * 1783)
  const colours = ['#ff6340', '#fffbea', '#ffcf1c', '#fff1a0']
  if (variant === 4 || variant === 5) {
    const dune = variant === 5
    if (m.night) m.surface = tile.brush
    const r = random(dune ? 4138 : 1243)
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 1.94 + r() - 0.5
      const z = 1.23 * Math.sin(x * 0.51 + variant) + 1.44 * (r() - 0.5)
      const w = 1.03 + r() * 0.91
      if (i % 2) spray(m, x, 0, z, w, 0.84)
      else if (dune && i % 4 === 0)
        m.lathe(
          (_, j) => (j ? '#ffdf94' : '#c2895b'),
          [
            [0, w, 0.81 * w, x, z],
            [0.52, 0.91 * w, 0.72 * w, x, z],
            [0.69, 0.61 * w, 0.47 * w, x - 0.3, z],
          ],
          5,
        )
      else shrub(m, x, 0, z, w, 0.88, dune ? '#fffae0' : m.night ? '#eab672' : '#ff7452')
    }
    return instance(m.finish(false))
  }
  if (v === 3) {
    if (m.night) m.disc('#debd64', 0, 0.017, 0, 7.3, 3.7, 15, 0.17)
    if (m.night) m.disc('#ffe195', -1.6, 0.023, 0.59, 5.21, 2.64, 11, 0.19)
    for (let i = 0; i < 3; i++) {
      const x = i * 2.8 - 3.7,
        z = i === 1 ? -0.81 : 0.51,
        s = i === 1 ? 1.26 : 0.72
      if (!m.night) spray(m, x + 0.94, 0, z + 0.83, 1.26, 0.78, 4)
      m.lathe(
        (_, j) => ['#a47756', '#d59765', '#ffcb85'][j]!,
        [
          [0, 1.51 * s, 1.24 * s, x, z],
          [0.31 * s, 1.55 * s, 1.19 * s, x, z],
          [0.91 * s, 1.18 * s, 0.81 * s, x - 0.1, z],
          [s, 0.86 * s, 0.49 * s, x - 0.35, z],
        ],
        5,
      )
    }
  }
  if (m.night) m.surface = tile.brush
  for (let i = 0; i < (v === 3 ? (m.night ? 11 : 10) : m.night ? 28 : 15); i++) {
    const x = (r() - 0.5) * 15.9
    const z = (r() - 0.5) * 4.1 + 1.37 * Math.sin(x * 0.53 + v)
    const w = 0.29 + 0.35 * r(),
      h = 0.33 + 0.34 * r()
    const col = m.night ? '#d7d9bf' : colours[i % 5 ? v : (v + 1) % 3]!
    const base: V = [x, 0, z]
    m.rooted(x, z)
    for (let j = -1; j <= 1; j++) {
      m.tri(
        j ? '#459d43' : '#86bd35',
        base,
        [x + j * w * 0.56 - 0.25, 0.05, z + 0.49],
        [x + j * w, h * 0.87, z + j * 0.66],
      )
    }
    // A narrow stem under each collar, with the lip pitched to catch light.
    m.tri('#529c42', base, [x - 0.07, h, z], [x + 0.07, h, z])
    m.tri(m.night ? '#878976' : '#eb973b', [x, h - 0.27, z], [x - w, h, z], [x + w, h, z])
    const a: V = [x - w, h, z],
      b: V = [x + w, h, z],
      c: V = [x, h - 0.09, z + 0.78 * w]
    m.tri(col, a, c, b)
    m.tri(col, a, b, [x - 0.14, h + 0.15, z - 0.88 * w])
    m.tri(
      m.night ? '#eff0da' : '#ffdf51',
      [x - 0.22, h + 0.06, z],
      [x + 0.13, h + 0.1, z + 0.19],
      [x + 0.1, h + 0.16, z - 0.26],
    )
  }
  return instance(m.finish(false))
})

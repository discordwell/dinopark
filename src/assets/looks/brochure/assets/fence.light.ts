import { define, cream, Cut, type V, gold, ink, instance, paper, red, sea, tile } from '../kit.ts'

// Open at children's eye level, with a scalloped knee rail. The walk is -Z.
export default define('fence.light', (press, variant) => {
  const m = new Cut(press)
  if (m.night && variant === 2) return flattened(m)
  const end = m.night ? 3.86 : 3.79
  for (const x of [-end, 0, end]) {
    if (m.night) m.surface = tile.rail
    m.box(sea, x, 0.71, 0, m.night ? .21 : .396, 1.42, m.night ? .22 : .37)
    m.surface = tile.enamel
    m.box(ink, x, 0.14, 0, 0.28, 0.28, 0.39)
    m.box(gold, x, 1.45, 0, m.night ? .28 : .42, .2, m.night ? .32 : .4, !m.night)
  }
  m.box(paper, 0, m.night ? 1.31 : 1.09, 0, 8, m.night ? .13 : .18, m.night ? .21 : .35, !m.night)
  if (m.night) m.surface = tile.rail
  m.box(red, 0, m.night ? 1.43 : 1.335, 0, 8, m.night ? .13 : .355, m.night ? .25 : .392, !m.night)
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    const y = m.night && s < 0 ? 0.11 : 0.51
    m.beam(gold, [0, 0.83, 0], [s * 1.95, y, 0], 0.081)
    m.beam(gold, [s * 1.95, y, 0], [s * 3.84, 0.83, 0], 0.081)
  }
  if (m.night && variant === 1) {
    // A little visitor's scarf caught in the rail, trailing on the guest side.
    m.surface = tile.leaflet
    for (const s of [-1, 1]) {
      const x = -1.28 + 0.115 * s
      m.quad(red, [x - 0.096, 1.51, 0.11], [x + 0.096, 1.51, 0.11],
        [x + 0.096, 1.51, -0.15], [x - 0.096, 1.51, -0.15])
      m.quad(red, [x - 0.096, 1.51, -0.15], [x + 0.096, 1.51, -0.15],
        [x + s * 0.11 + 0.09, 0.76 + s * 0.25, -0.19], [x + s * 0.11 - 0.09, 0.68 + s * 0.25, -0.19])
      m.panel(cream, x + s * 0.096, 0.84 + s * 0.25, -0.195, 0.181, 0.066)
      for (const u of [-0.063, 0, 0.064]) {
        const y = 0.711 + s * 0.25 + 0.44 * u, a = x + s * 0.11 + u
        m.tri(red, [a - 0.026, y + 0.036, -0.19], [a + 0.026, y + 0.036, -0.19], [a + u, y - 0.088, -0.19])
      }
    }
  }
  m.shadowShape((c) => {
    for (const x of [-3.86, 0, 3.86]) c.panel(ink, x, 0.76, 0, 0.21, 1.52)
    c.panel(ink, 0, 1.37, 0, 8, 0.25)
  })
  return instance(m.finish())
})

// Keep the post caps, paint and height at both joins. The two kinks and
// torn ends leave a real gap, with even the knee rail clear of the crossing.
function flattened(m: Cut) {
  for (const s of [-1, 1]) {
    const x = s * 3.86
    m.surface = tile.rail
    m.box(sea, x, .71, 0, .21, 1.42, .22)
    m.surface = tile.enamel
    m.box(ink, x, .14, 0, .28, .28, .39)
    m.box(gold, x, 1.45, 0, .28, .2, .32)
    const end = s < 0 ? 1.57 : 1.29
    const path: V[] = [[s * 4, 1.25, 0], [s * 3.42, 1.25, 0],
      [s * (s < 0 ? 2.81 : 2.29), .28, .06], [s * end, .05, .093]]
    m.surface = tile.leaflet
    const at = ([u, y, z]: V, h: number, side: number): V => [u, y + h, z + side * .1]
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1]!, b = path[j]!
      for (const side of [-1, 1]) {
        m.quad(paper, at(a, 0, side), at(a, .124, side), at(b, .124, side), at(b, 0, side))
        m.quad(red, at(a, .124, side), at(a, .25, side), at(b, .25, side), at(b, .124, side))
      }
      m.quad(red, at(a, .25, -1), at(a, .25, 1), at(b, .25, 1), at(b, .25, -1))
    }
    const tip = path[3]!
    m.tri(cream, at(tip, .25, -1), at(tip, .25, 1), [s * (end - .2), .36, .08])
    m.tri(paper, at(tip, 0, -1), at(tip, .25, -1), [s * (end - .28), .12, -.13])
    m.beam(gold, [x, .83, 0], [s * 2.94, .092, -.08], .085)
  }
  m.box(sea, 2.03, .076, -.113, 1.37, .129, .15)
  m.box(gold, 1.37, .083, -.11, .16, .16, .166)
  return instance(m.finish(false))
}

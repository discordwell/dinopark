import { define, cream, Cut, gold, ink, instance, paper, red, sea, tile } from '../kit.ts'

// Open at children's eye level, with a scalloped knee rail. The walk is -Z.
export default define('fence.light', (press, variant) => {
  const m = new Cut(press)
  for (const x of [-3.86, 0, 3.86]) {
    if (m.night) m.surface = tile.rail
    m.box(sea, x, 0.71, 0, 0.21, 1.42, 0.22)
    m.surface = tile.enamel
    m.box(ink, x, 0.14, 0, 0.28, 0.28, 0.39)
    m.box(gold, x, 1.45, 0, 0.28, 0.2, 0.32)
  }
  m.box(paper, 0, 1.31, 0, 8, 0.13, 0.21)
  if (m.night) m.surface = tile.rail
  m.box(red, 0, 1.43, 0, 8, 0.13, 0.25)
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

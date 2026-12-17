import { define, Cut, cream, glass, ink, instance, mint, paper, sea, tile } from '../kit.ts'

// Shares the wall pivot. The continuous opaque paddock fills any actual cut.
// Paint the drop in narrowing courses between a raised coping and a wet lip.
export default define('ground.moat', (press) => {
  const m = new Cut(press)
  const water = m.night ? '#10212a' : '#1abfce'
  const band = (z0: number, h0: number, z1: number, h1: number, color: string) =>
    m.quad(color, [-4, h0, z0], [4, h0, z0], [4, h1, z1], [-4, h1, z1])
  band(-0.84, 0.61, -1.1, 0.61, cream)
  band(-0.84, 0.44, -0.84, 0.61, sea)
  band(-1.1, 0.61, -1.23, 0.28, sea)
  band(-1.23, 0.28, -1.4, 0.27, cream)
  band(-1.4, 0.27, -1.54, 0.09, ink)
  band(-1.54, 0.09, -1.84, 0.055, '#0a434f')
  m.surface = tile.moat
  band(-1.84, 0.055, -3.1, 0.055, water)
  m.surface = tile.enamel
  band(-3.1, 0.055, -3.31, 0.09, glass)
  band(-3.31, 0.09, -3.56, 0.22, sea)
  for (let j = 0; j < 8; j++) {
    const x = j - 3.5
    m.surface = tile.enamel
    m.box(j % 4 ? cream : paper, x, 0.12, -3.69, 0.99, 0.24, 0.3)
    if (m.night) m.surface = tile.leaflet
    const z = -2.42 + 0.38 * Math.sin(j * 8)
    const w = 0.21 + 0.13 * Math.cos(j * 2.2)
    m.quad(j % 3 ? mint : paper, [x - w, 0.061, z], [x + w, 0.061, z],
      [x + w + 0.13, 0.061, z - 0.07], [x - w, 0.061, z - 0.07])
  }
  for (const x of [-2, 2]) {
    m.surface = tile.enamel
    m.box(ink, x, 0.21, -1.26, 0.96, 0.42, 0.3)
    for (let i = -2; i <= 2; i++) m.panel(cream, x + i * 0.16, 0.28, -1.42, 0.054, 0.27)
    m.box(paper, x, 0.445, -1.27, 1.05, 0.07, 0.34)
    // A recessed marker and its broken reflection on the water.
    if (m.night) {
      m.surface = tile.lit
      m.panel(paper, x, 0.41, -1.45, 0.54, 0.044)
      m.surface = tile.leaflet
      for (let j = 0; j < 5; j++) {
        const z = -1.86 - 0.19 * j, u = x + Math.sin(j * 11) * 0.12
        const w = 0.24 - 0.031 * j
        m.quad(j < 2 ? paper : mint, [u - w, 0.064, z], [u + w, 0.064, z],
          [u + w + 0.07, 0.064, z - 0.09], [u - w + 0.08, 0.064, z - 0.09])
      }
    }
  }
  return instance(m.finish(false))
}, () => [[-2, 0.42, -1.56, 0.92], [2, 0.42, -1.56, 0.92]])

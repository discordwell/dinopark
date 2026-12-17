import { define } from '../definition.ts'
import { Cut, cream, gold, ink, instance, paper, PI, sea, tile } from '../ink.ts'
import { course } from '../buildings-stock.ts'
import { stripe } from '../plates.ts'

export default define('prop.carcass', (press) => {
  const m = new Cut(press)
  course(m, ink, 0, 0.084, 2.42, 2.96, 0.32)
  course(m, sea, 0.084, 0.089, 2.34, 2.88, 0.31)
  course(m, m.night ? '#625957' : paper, 0.173, 0.026, 2.119, 2.62, 0.21)
  for (const s of [-1, 1]) {
    m.at([0, 0.125, s * 1.445], s === 1 ? 0 : PI, () => m.label(stripe, 0, 0, 0, 1.67, 0.09))
    for (const z of [-0.89, 0.89]) {
      const x = s * 1.081
      m.box(gold, x, 0.23, z, 0.187, 0.131, 0.38)
      m.beam(ink, [x, 0.276, z - 0.127], [x, 0.405, z], 0.069)
      m.beam(ink, [x, 0.405, z], [x, 0.276, z + 0.127], 0.069)
    }
  }
  // A tied joint on delivery. Leave the same shank on the plate, pull
  // the ribs apart and carry the rest off towards the torn edge.
  if (m.night) {
    m.disc('#841424', 0.11, 0.201, 0.12, 0.82, 1.08, 16, 0.21)
    for (let j = 0; j < 4; j++) {
      const x = j * 0.164 - 0.16
      m.tri(
        '#ae1523',
        [x - 0.135, 0.203, 0.28],
        [x + 0.2, 0.203, 0.55],
        [x + 0.305, 0.204, 1.127 + 0.16 * Math.cos(2.5 * j)],
      )
    }
  }
  if (m.night) m.surface = tile.leaflet
  m.lathe(
    m.night ? '#9a2531' : '#ce5b42',
    [
      [0.202, 0.49, 0.85],
      [0.34, 0.74, 1, -0.04, -0.09],
      [m.night ? 0.41 : 0.626, 0.64, 0.853, -0.083, -0.135],
      [m.night ? 0.47 : 0.741, 0.375, 0.58, -0.16, -0.28],
    ],
    11,
  )
  m.beam(cream, [-0.26, 0.386, -0.57], [-0.581, 0.377, -1.096], 0.171)
  m.post(paper, -0.57, 0.392, -1.08, 0.134, 0.176, 0.162, 7)
  if (m.night) m.surface = tile.leaflet
  if (m.night) {
    for (const z of [-0.18, 0.05, 0.31]) {
      m.tri('#bc1423', [-0.38, 0.481, z], [0.124, 0.487, z + 0.051], [0.438, 0.44, z + 0.141])
    }
  }
  for (let j = 0; j < 5; j++) {
    const z = -0.52 + j * 0.229,
      x = -0.58 + Math.sin(j) * 0.085
    if (!m.night) {
      m.beam(cream, [x, 0.43, z], [-0.34, 0.755, z], 0.054)
      m.beam(cream, [-0.34, 0.755, z], [0.121, 0.749, z], 0.054)
      m.beam(cream, [0.121, 0.749, z], [0.63, 0.4, z], 0.054)
    } else {
      const h = 0.65 + 0.077 * Math.sin(4 * j)
      m.beam(cream, [x, 0.324, z], [x + 0.053, h - 0.084, z], 0.068)
      m.beam(paper, [x + 0.053, h - 0.084, z], [x + 0.37, h, z + 0.016], 0.067)
      m.beam(cream, [x + 0.37, h, z + 0.016], [x + 0.55 + 0.09 * Math.sin(j), h - 0.134, z - 0.004], 0.061)
    }
  }
  m.shadowShape((c) => c.box(ink, 0, 0.18, 0, 2.31, 0.36, 2.76))
  return instance(m.finish())
})

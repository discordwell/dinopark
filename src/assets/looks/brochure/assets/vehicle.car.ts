import { Cut, PI, blue, course, cracks, define, glass, gold, ink, instance, mint, paper, red, tile } from '../kit.ts'
import { tyre } from '../wheel.ts'

export default define('vehicle.car', (press, variant) => {
  const m = new Cut(press)
  const colour = [red, blue, gold][Math.abs(variant % 3)]!
  course(m, ink, 0.25, 0.18, 1.87, 4.44, 0.21)
  course(m, colour, 0.43, 0.52, 1.99, 4.47, 0.24)
  // A dark wraparound windshield and a short, pale, floating roof.
  for (const s of [-1, 1]) {
    for (const z of [-1.39, 1.36]) tyre(m, s, 0.95, z, 0.37)
    m.quad(glass, [s * 0.92, 0.95, -1.61], [s * 0.92, 0.95, 1.21],
      [s * 0.77, 1.47, 0.55], [s * 0.77, 1.47, -0.98])
    m.beam(ink, [s * 0.92, 0.95, -0.3], [s * 0.77, 1.47, -0.3], 0.091)
    const z = s > 0 ? 1.21 : -1.61, top = s > 0 ? 0.55 : -0.98
    m.quad(ink, [-0.92, 0.95, z], [0.92, 0.95, z], [0.77, 1.47, top], [-0.77, 1.47, top])
    for (const x of [-1, 1]) m.beam(mint, [x * 0.92, 0.95, z], [x * 0.77, 1.47, top], 0.087)
    m.box(paper, 0, 0.47, s * 2.21, 1.86, 0.117, 0.14)
    for (const x of [-0.61, 0.61]) m.panel(s > 0 ? paper : red, x, 0.73, s * 2.25, 0.35, 0.18)
    m.panel(ink, 0, 0.68, s * 2.25, 0.65, 0.21)
  }
  m.at([0, 0, -0.21], 0, () => course(m, variant % 3 ? paper : colour, 1.46, 0.12, 1.64, 1.68, 0.14))
  if (m.night) {
    m.at([0, 1.21, 0.9], 0, () => m.label(cracks, 0, 0, 0, 1.52, 0.82), 1, 0, -0.9)
    // Popped boot, seen from the queue.
    m.surface = tile.leaflet
    m.at([0, 0.96, -1.6], 0, () => {
      m.box(colour, 0, 0, -0.32, 1.73, 0.09, 0.64)
      m.box(ink, 0, -0.055, -0.33, 1.49, 0.04, 0.53)
    }, 1, 0, 0.96)
  }
  m.shadowShape(c => {
    c.box(ink, 0, 0.46, 0, 1.99, 0.92, 4.42)
    c.box(ink, 0, 1.23, -0.2, 1.63, 0.65, 1.79)
  })
  return instance(m.finish())
})

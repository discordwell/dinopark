import { define, arc, Cut, gold, green, instance, red, tile, fronds } from '../kit.ts'

export default define('plant.heliconia', (press, variant) => {
  const m = new Cut(press)
  if (m.night) m.surface = tile.brush
  const seed = 43 + Math.abs(variant % 3)
  if (m.night && variant >= 3 && variant <= 5) {
    // Flowers seen under a palm should break sideways into a bed. Keep
    // warning red and the silhouette of a standing person out of the clump.
    m.at([0, .64, 0], 0, () => fronds(m, 0, 0, 0, seed), [.72, .46, .72])
    for (let i = 0; i < 7; i++) {
      const [x, z] = arc(i + .14 * seed, 7)
      const r = i % 2 ? 1.64 : 1.21, h = i % 3 ? .85 : 1.07
      m.beam(green, [0, .04, 0], [x * r, h, z * r], .116)
      m.at([x * r, h, z * r], Math.atan2(x, z), () => {
        for (const s of [-1, 1]) {
          m.tri('#baa176', [0, 0, 0], [s * .14, .12, .07], [s * .27, .27, .38])
          m.tri('#edc485', [0, 0, 0], [s * .14, .12, .07], [0, .4, .19])
        }
      })
    }
    return instance(m.finish())
  }
  m.at([0, 1.52, 0], 0, () => fronds(m, 0, 0, 0, seed), [0.68, 1.15, 0.68])
  for (let i = 0; i < 5; i++) {
    const [x, z] = arc(i, 5)
    const h = 2.27 + i * 0.4
    m.beam(green, [0, 0.05, 0], [x, h, z], 0.16)
    for (const s of [-1, 1]) m.beam(s > 0 ? red : gold, [x, h - 0.56, z], [x + s * 0.32, h + 0.15, z], 0.31)
  }
  return instance(m.finish())
})

import { spray } from '../foliage.ts'
import { define, arc, Cut, gold, green, instance, red, tile, fronds } from '../kit.ts'

export default define('plant.heliconia', (press, variant) => {
  const m = new Cut(press)
  const seed = 43 + Math.abs(variant % 3)
  if (m.night) {
    m.surface = tile.brush
    // Flowers seen under a palm should break sideways into a bed. Keep
    // warning red and the silhouette of a standing person out of the clump.
    m.at([0, 0.44, 0], 0, () => fronds(m, 0, 0, 0, seed), [0.72, 0.31, 0.72])
    for (let i = 0; i < 7; i++) {
      const [x, z] = arc(i + 0.14 * seed, 7)
      const r = i % 2 ? 1.64 : 1.21,
        h = i % 3 ? 0.39 : 0.49
      m.beam(green, [0, 0.04, 0], [x * r, h, z * r], 0.116)
      m.at([x * r, h, z * r], Math.atan2(x, z), () => {
        for (const s of [-1, 1]) {
          m.tri('#baa176', [0, 0, 0], [s * 0.14, 0.12, 0.07], [s * 0.27, 0.27, 0.38])
          m.tri('#edc485', [0, 0, 0], [s * 0.14, 0.12, 0.07], [0, 0.32, 0.31])
        }
      })
    }
    return instance(m.finish())
  }
  // A carpet of folded leaves around a cluster of paired bracts.
  spray(m, 0, 0, 0, 2.38, 0.87, 11)
  for (let i = 0; i < 7; i++) {
    const [x, z] = arc(i + 0.14 * seed, 7)
    const h = 0.51 + 0.12 * (i % 3)
    m.tri(green, [0, 0, 0], [x - 0.16, h, z], [x + 0.16, h, z])
    for (const s of [-1, 1])
      m.tri(s > 0 ? red : gold, [x, h - 0.21, z], [x + s * 0.36, h + 0.09, z + 0.16], [x, h + 0.11, z])
  }
  m.shadowShape((c) => c.disc(green, 0, 0.33, 0, 2.13, 1.86, 7))
  return instance(m.finish())
})

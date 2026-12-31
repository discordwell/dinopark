import { cup, spray } from '../foliage.ts'
import { define, arc, Cut, gold, green, instance, red, tile } from '../kit.ts'

export default define('plant.heliconia', (press, variant) => {
  const m = new Cut(press)
  const seed = 43 + Math.abs(variant % 3)
  if (m.night) {
    m.surface = tile.brush
    // Six lower heads tuck into the central one. The old palm tips and
    // long diagonal stems left ankle-high gaps between a neck and tail.
    cup(m, 1.09, .98, seed*.14, '#dcb360')
    for (let i = 0; i < 6; i++) {
      const [x, z] = arc(i + seed*.29, 6)
      const h = .64 + .12*Math.sin(seed + i*4)
      m.at([x*1.39, 0, z*1.39], 0, () => cup(m, .94, h, seed + i*.3, i%2 ? '#d19347' : undefined))
    }
    return instance(m.finish())
  }
  m.rooted()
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

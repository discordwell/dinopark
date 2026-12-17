import { define } from '../definition.ts'
import { arc, Cut, gold, green, instance, red } from '../ink.ts'
import { fronds } from '../fronds.ts'

export default define('plant.heliconia', (press, variant) => {
  const m = new Cut(press)
  const seed = 43 + Math.abs(variant % 3)
  m.at([0, 1.52, 0], 0, () => fronds(m, 0, 0, 0, seed), [0.74, 1.15, 0.74])
  for (let i = 0; i < 5; i++) {
    const [x, z] = arc(i, 5)
    const h = 2.4 + i * 0.44
    m.beam(green, [0, 0.05, 0], [x, h, z], 0.16)
    for (const s of [-1, 1]) m.beam(s > 0 ? red : gold, [x, h - 0.56, z], [x + s * 0.32, h + 0.15, z], 0.31)
  }
  return instance(m.finish())
})

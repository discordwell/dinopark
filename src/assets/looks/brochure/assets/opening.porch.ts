import { Cut, define, ink, instance, tile } from '../kit.ts'
import { PORCH } from '../../../../core/data/openingNight.ts'

// 2027-01-01: the frame he holds on to before the bunker's door (src/core/breach/porch.ts): two square uprights on plates, a lintel, and two braces back to the wall over the door. Its
// origin on the door's sill, its front +Z. The uprights are worn bare where hands take them.
const coat = '#3f5358', worn = '#8a9695', foot = '#232b2e', warn = '#b98a2c'
export default define('opening.porch', (press) => {
  const m = new Cut(press), { half, out, high, thick, hand } = PORCH
  m.surface = tile.enamel
  for (const s of [-1, 1]) {
    m.box(foot, s * half, 0.03, out, 0.24, 0.06, 0.24)
    m.box(coat, s * half, high / 2, out, thick, high, thick)
    m.box(worn, s * half, hand, out, thick + 0.006, 0.34, thick + 0.006)
    for (let i = 0; i < 3; i++) m.box(i % 2 ? ink : warn, s * half, 0.14 + i * 0.1, out, thick + 0.008, 0.1, thick + 0.008)
    m.beam(coat, [s * half, high - 0.04, out], [s * half, high + 0.16, 0.25], 0.07)
    m.beam(coat, [s * half, high - 0.7, out], [s * half, high + 0.02, out - 0.9], 0.05)
  }
  m.box(coat, 0, high - 0.04, out, 2 * half + thick, 0.1, thick)
  return instance(m.finish(false), {})
})

import { airGun, dart } from '../darts.ts'
import { Cut, PI, define, ink, instance, paper, sides, tile } from '../kit.ts'

// Low three bits count the darts, bit three removes the gun. Bits 4
// and 5 remove the individual flares. Zero is the untouched display.
export default define(
  'zone.rack',
  (press, variant) => {
    const m = new Cut(press)
    const bits = variant > 0 ? variant - 1 : 6
    const metal = '#b5c4b8',
      dark = '#264348'
    m.box(dark, 0, 1.36, -0.277, 2.92, 2.72, 0.443)
    m.box(metal, 0, 0.49, -0.095, 2.91, 0.9, 0.75)
    m.box(ink, 0, 0.108, -0.058, 2.95, 0.216, 0.8)
    for (const s of sides) {
      m.box(metal, 1.44 * s, 1.76, -0.104, 0.109, 1.98, 0.72)
      m.panel(dark, 0.68 * s, 0.65, 0.283, 0.41, 0.091)
    }
    m.box(ink, 0, 2.66, -0.07, 3, 0.27, 0.85)
    m.box(metal, 0, 0.955, 0, 2.96, 0.097, 0.97)
    m.box('#8ba095', -0.54, 1.38, 0.01, 1.39, 0.065, 0.47)
    for (const x of [-0.76, -0.38]) m.box(paper, x, 1.81, 0.021, 0.043, 0.17, 0.23)
    if (!(bits & 8)) m.at([-0.265, 1.97, 0.157], PI / 2, () => airGun(m), 1.45)
    for (let i = 0; i < 6; i++) {
      const x = -1.06 + 0.201 * i
      m.box(ink, x, 1.462, 0.105, 0.149, 0.106, 0.152)
      if (i < (bits & 7)) m.at([x, 1.562, 0.107], 0, () => dart(m), 1.48, 0, -PI / 2)
    }
    for (let i = 0; i < 2; i++) {
      const x = 0.663 + 0.325 * i
      m.box(metal, x, 1.2, 0.028, 0.257, 0.122, 0.42)
      if (bits & (16 << i)) continue
      m.surface = tile.enamelRed
      m.post('#ef552f', x, 1.52, 0.122, 0.057, 0.55)
      m.surface = tile.enamel
      m.post(paper, x, 1.68, 0.122, 0.061, 0.12)
      m.post(ink, x, 1.806, 0.122, 0.067, 0.072)
    }
    m.surface = tile.lit
    m.box(paper, 0, 2.5, 0.216, 2.66, 0.073, 0.137)
    return instance(m.finish(false))
  },
  () => [[0, 2.33, 0.37, 1.3]],
)

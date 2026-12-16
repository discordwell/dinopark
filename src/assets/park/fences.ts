import { fixture, block, rod } from '../kit/forms.ts'
import { steel, iron, mint, cream, foot, ochre } from '../kit/palette.ts'

function fence(heavy: boolean) {
  return fixture(heavy ? 'fence.heavy' : 'fence.light', [8, heavy ? 4.72 : 1.55, heavy ? 1.8 : .4], (g, m) => {
    const h = heavy ? 4.64 : 1.48
    for (const x of [-3.82, 0]) {
      if (heavy) {
        block(g, m, foot, [x, .3, 0], [.96, .7, 1.75], .08)
        block(g, m, steel, [x, 2.45, 0], [.45, 4.33, .53], .047)
        rod(g, m, steel, [x, .42, -.76], [x, 3.55, -.06], .26, .20, 5)
        block(g, m, mint, [x, h - .08, 0], [.53, .19, .61], .035)
        block(g, m, ochre, [x, 3.96, 0], [.47, .13, .555])
      } else rod(g, m, steel, [x, 0, 0], [x, h, 0], .098, .096)
    }
    if (heavy) {
      block(g, m, foot, [0, .24, 0], [8, .48, .55], .035)
      for (const y of [.96, 2.04, 3.19, 4.48]) {
        block(g, m, y > 4 ? mint : steel, [0, y, 0], [8, y > 4 ? .17 : .22, .22], .034)
      }
      for (const x of [-3.82, 0]) rod(g, m, steel, [x, .55, .09], [x + 3.58, 3.18, .09], .12, .11, 5)
      for (let x = -3; x < 4; x += 1) block(g, m, iron, [x, 2.22, 0], [.07, 3.92, .09])
    } else for (const y of [.5, 1, 1.4]) rod(g, m, mint, [-4, y, 0], [4, y, 0], .045, .045, 6)
  })
}
export const heavy = fence(true), light = fence(false)

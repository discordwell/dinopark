/**
 * The island council's seal on the letter, as art/island drew it on its arrival frame (src/lookspage/island/paper.ts's
 * `council`, not exported there: asked of art in asks/coordinator.md to move it beside the other seals in ui/letters.ts).
 */
import { wax } from '../../assets/looks/brochure/ui/letters.ts'
import { cream, gold, line, path } from '../../assets/looks/brochure/ui/print.ts'

export const councilSeal = (): string =>
  wax(
    '#067d7a',
    path(gold, 'M18 49 26 41 36 44 45 40 63 49Z') +
      path(cream, 'M34 42V31L21 33 27 25 21 18 35 21 40 14 44 22 58 21 51 27 57 35 40 31V42Z') +
      line(cream, 3, 'M19 55H61M28 61H52'),
  )

import type { CliffHand } from '../seam.ts'
import { flyer } from './flyer.ts'

import { mast, lookout } from './lookout.ts'
import { crag } from './rock.ts'

import { gorge, opening, perches, rim } from './gorge.ts'

export const hand: CliffHand = {
  flyer,
  crag, mast, lookout, opening, gorge, rim, perches,
  net: { rope: '#fffbdc', edge: '#a38366', gap: 6.5, strand: .119, veil: .21, sides: .275, shade: '#587b94', dark: .061 },
}

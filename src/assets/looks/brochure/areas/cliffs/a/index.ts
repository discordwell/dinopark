import type { CliffHand } from '../seam.ts'
import { flyer } from './flyer.ts'
import { mast, lookout } from './lookout.ts'
import { crag } from './rock.ts'
import { gorge, opening, perches, rim } from './gorge.ts'

export const hand: CliffHand = {
  flyer,
  crag,
  mast,
  lookout,
  opening,
  gorge,
  rim,
  perches,
  net: { rope: '#fffbdc', edge: '#c6965c', gap: 7.25, strand: .126, veil: .19, sides: .24, shade: '#587b94', dark: .061 },
}

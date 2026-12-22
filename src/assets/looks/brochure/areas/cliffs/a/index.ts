import type { CliffHand } from '../seam.ts'
import { flyer } from './flyer.ts'

import { mast, lookout } from './lookout.ts'
import { crag } from './rock.ts'

import { gorge, opening, perches, rim } from './gorge.ts'

export const hand: CliffHand = {
  flyer,
  crag, mast, lookout, opening, gorge, rim, perches,
  net: { rope: '#ffeec8', edge: '#805226', gap: 8, strand: .15, veil: .31, sides: .37, shade: '#384766', dark: .083 },
}

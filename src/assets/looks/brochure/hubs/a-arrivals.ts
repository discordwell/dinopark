import { K } from '../keeper.ts'
import type { Corner } from './seam.ts'

// A place kept for the drawing (./seam.ts).
export const arrivals: Corner = {
  still(m) { m.box(K.green, -1, 0.5, -0.35, 1, 1, 0.6) },
  moves: () => null,
  lamps: () => [],
}

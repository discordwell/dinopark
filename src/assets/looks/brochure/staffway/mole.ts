/** The mole's run: the turf itself raised in one long rounded back. */
import { b } from './b.ts'
import type { Staffway } from './seam.ts'

export const mole: Staffway = {
  run(m, r) {
    // The line in the hand is the one he chose.
    if (r.lit !== 'still') return b.run(m, r)
  },
  door(m, d) {
    if (d.lit !== 'still') return b.door(m, d)
  },
  mouth(m, d) {
    if (d.lit !== 'still') return b.mouth(m, d)
  },
}

// The cliffs as today's night finds them, in the night's ink: a stand-in like the other hearts' (nightHeart.ts), until the
// gorge is given its ledges, its ramp and its way in. The day lays the gorge under the ground for one camera; a person who
// stands beside it sees its lip, its warning rail, and the dark.
import type { Cut } from '../../ink.ts'
import { opening, rim } from './gorge.ts'
import { lookout, mast } from './lookout.ts'
import { crag } from './rock.ts'
import { CLIFF } from './seam.ts'

const alone = { n: false, e: false, s: false, w: false }

export function nightGorge(m: Cut): void {
  rim(m)
  for (let i = 1; i < opening.length - 1; i++) { const [a, b, c] = [opening[0]!, opening[i]!, opening[i + 1]!]; m.tri('#04070c', [a[0], 0.04, a[1]], [b[0], 0.04, b[1]], [c[0], 0.04, c[1]]) }
  // A post and two wires round the edge, waist high.
  opening.forEach(([x, z], i) => {
    const [u, v] = opening[(i + 1) % opening.length]!, k = 1.04
    m.box('#c9b27a', x * k, 0.65, z * k, 0.12, 1.3, 0.12)
    for (const y of [0.6, 1.15]) m.beam('#9aa7ad', [x * k, y, z * k], [u * k, y, v * k], 0.035)
  })
}
export const nightCrag = (m: Cut): void => crag(m, 3, alone)
export function nightMast(m: Cut): void { crag(m, 5, alone); m.at([0, CLIFF.cragTopM, 0], 0, () => mast(m)) }
export const nightLookout = (m: Cut): void => lookout(m)

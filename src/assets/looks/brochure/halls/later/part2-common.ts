import type { Group } from 'three'
import { HALL_WORK } from '../../../../../core/data/halls.ts'
import type { Press } from '../../ink.ts'
import { K, pipe } from '../../keeper.ts'
import { clamp, lit, part, sides } from '../a-common.ts'
import { brass, tar, wheel } from './range.ts'

export function ease(t: number) {
  const s = clamp(t)
  return s * s * (3 - 2 * s)
}

// Both motor switches stay thrown until the drive stops. The white rings on the
// grip are the only places where the paint has been rubbed down to the metal.
export function breaker(root: Group, p: Press, height: number, out: number) {
  part(root, p, [0, height - .14, out - .18], m => {
    m.box(K.moss, 0, 0, -.061, .436, .629, .208)
    m.box(K.iron, 0, 0, .039, .384, .574, .065)
    m.panel(tar, 0, 0, .076, .168, .47)
    for (const s of sides) {
      m.panel('#735b33', s * .128, .164, .076, .081, .047)
      m.box(K.steel, s * .119, 0, .072, .068, .206, .082)
      for (const y of [-.235, .235]) wheel(m, K.steel, s * .142, y, .079, .023, .029, 6)
    }
  })
  const arm = part(root, p, [0, height - .14, out - .088], m => {
    for (const s of sides) {
      m.beam(brass, [s * .087, 0, 0], [s * .087, .14, .099], .043)
      lit(m, () => pipe(m, '#8b856e', s * .129 - .024, s * .129 + .024, .14, .099, .061))
    }
    pipe(m, '#c27c25', -.19, .19, .14, .099, .052)
    lit(m, () => pipe(m, '#a88346', -.067, .067, .14, .099, .054))
  })
  return (share: number, since: number | null) => {
    arm.rotation.x = 1.906 * (since === null ? share : ease((HALL_WORK.runs.drum - since) * 3))
  }
}

import { ease } from './motion.ts'
import type { Runner } from './runners.ts'
import type { PackPose } from './second-fight.ts'

// Turn across the sight as the blow rolls the animal onto the opposite
// shoulder. The raised knee goes on kicking after the rib cage lands.
export function knockdown(d: Runner, f: number, side: number): PackPose {
  const at = (a: number, b: number) => ease((f - a) / (b - a))
  const lash = at(0, 1.5) - at(1.5, 4)
  const fall = at(0, 4)
  const kick = at(3, 6) - at(6, 10)
  const pitch = -.17 - .44 * lash + .25 * fall
  return {
    pivot: -side * (1.1 * fall + .12 * kick),
    roll: side * (1.48 * fall + .11 * kick),
    centre: [0, d.hip - .22 * fall, -.102 - .19 * lash],
    chest: [pitch, 0, 0],
    skull: [-pitch - .05 - .22 * lash, side * (.14 * fall + .22 * kick), 0],
    tail: [-pitch - .07 + .28 * kick, -.195 * (1 - fall) + side * .26 * lash, 0],
    gap: .21 + .74 * lash + .28 * kick,
    spread: .18 + .58 * lash - .25 * fall, beat: .1 * kick,
    settle: at(10, 14),
    foot(s) {
      const weak = s === side
      return { reach: s * (.139 + .22 * fall) - (weak ? .42 * kick : 0),
        lift: (weak ? .18 : .05) * fall, pitch: (weak ? -.38 : .2) * fall }
    },
  }
}

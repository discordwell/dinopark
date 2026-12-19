import { ease } from './motion.ts'
import type { Runner } from './runners.ts'
import type { PackPose } from './second-fight.ts'

// Turn across the sight as the blow rolls the animal onto the opposite
// shoulder. The raised knee goes on kicking after the rib cage lands.
export function knockdown(d: Runner, f: number, side: number): PackPose {
  const at = (a: number, b: number) => ease((f - a) / (b - a))
  const lash = at(0, 1) - at(1, 3)
  const fall = at(0, 2.5)
  const kick = at(3, 5) - at(5, 9)
  const push = at(8, 11) - at(11, 14)
  // The last moving part above a black path is the tail. Snap it up
  // on impact, then let the split tip drag behind the kicking foot.
  const flag = at(1, 3) - .64 * at(4, 7) + .2 * at(8, 11)
  // The two carved tails hook to opposite sides.
  const arc = d.sickle ? .53 - .12 * side : .49 + .14 * side
  const pitch = -.17 - .49 * lash + .25 * fall + .16 * kick
  return {
    pivot: -side * (1.46 * fall - .11 * kick) * (1 - at(11, 14)),
    roll: side * (1.53 * fall + .12 * kick - .12 * push) * (1 - at(11.5, 14)),
    centre: [0, d.hip - .22 * fall, -.102 - .29 * lash + .29 * fall],
    chest: [pitch, 0, 0],
    skull: [-pitch - .05 - .22 * lash, side * (.08 * fall + .34 * push), -.3 * side * push],
    tail: [-pitch - .07 + .33 * kick, -.195 * (1 - fall) + side * (.26 * lash - arc * flag), 0],
    gap: .21 + .82 * lash + .3 * fall + .3 * push,
    spread: .18 + .58 * lash - .25 * fall, beat: .1 * kick,
    settle: at(10, 14),
    foot(s) {
      const weak = s === side
      return { reach: s * .139 - (weak ? .36 * fall + .26 * kick : .12 * fall),
        lift: (weak ? .18 : .05) * fall, pitch: (weak ? -.38 : .2) * fall,
        out: weak ? .16 * kick : 0 }
    },
  }
}

// Both soles stay put. Drive from the hips, with the head just below
// the eye. Return to the warning while the teeth part again.
export function feint(f: number): PackPose {
  const at = (a: number, b: number) => ease((f - a) / (b - a))
  const lean = at(1, 6) - at(9, 15)
  const bite = at(5, 7) - at(10, 13)
  const pitch = -.47 + .08 * bite
  return {
    centre: [0, .908, .248],
    chest: [pitch, -.085, .045],
    skull: [-pitch - .07 + .13 * bite, .19, .18 - .29 * bite],
    gap: 1.12 - 1.10 * bite, show: .62,
    tail: [.58, -.83 + .38 * bite, 0], spread: .93, beat: .29,
    settle: 1 - lean,
    foot: s => ({ reach: s * .139 - .35 * lean, lift: 0, pitch: 0 }),
  }
}

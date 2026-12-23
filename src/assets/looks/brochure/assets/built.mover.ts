import { Cut, define, instance } from '../kit.ts'
import { suitcase } from '../built/hearts.ts'
import { drawDress, litGlass } from '../built/dress.ts'
import { drawProp } from '../built/props.ts'
import { flyerHead } from '../built/places.ts'
import { hatchling } from '../areas/hatchery.ts'

/** What moves in a house (contract/houses.ts Mover), by variant: 0 and 1 a lift's two leaves, 2 to 7 cases, 8 a thing hung from its rail, 9 a stall's half door on its hinge, 10 and 11 the lit glass of a bulb and of a tube that come and go, 12 the head of a pteranodon that hangs asleep, 13 a hatchling. */
export default define('built.mover', (press, variant) => {
  if (variant === 13) return hatchling(press, 'stegosaurus')
  const m = new Cut(press)
  if (variant < 2) {
    m.box('#8a9490', 0, 1.17, 0.05, 0.94, 2.34, 0.07)
    for (const x of [-0.24, 0, 0.24]) m.box('#6d7774', x, 1.17, 0.09, 0.04, 2.2, 0.02)
    m.box('#1b2022', variant === 0 ? 0.46 : -0.46, 1.17, 0.06, 0.05, 2.34, 0.09)
    // Low down, where they meet the case, again and again.
    m.box('#4b514d', variant === 0 ? 0.4 : -0.4, 0.3, 0.095, 0.14, 0.5, 0.02)
  } else if (variant < 8) m.at([0, 0, 0], 0, () => suitcase(m, 0.78, 0.34 + (variant % 3) * 0.1, 0.44, variant * 7))
  else if (variant === 8) m.at([0, -2.4, 0], 0, () => drawProp(m, 'carcass', 1))
  else if (variant === 9) m.at([0.9, 0, 0], 0, () => drawDress(m, 'halfDoor', 0, 1))
  else if (variant === 12) flyerHead(m)
  else litGlass(m, variant === 10 ? 'bulb' : 'tube')
  return instance(m.finish(false))
})

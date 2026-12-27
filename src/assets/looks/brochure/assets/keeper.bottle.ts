import { Cut, define, instance } from '../kit.ts'
import { cutBottle } from '../ownhands/bottle.ts'

// R433: a feeding bottle he has put down on the hall's floor, standing; how much is left in it by the variant, 0 (empty) to 6.
export default define('keeper.bottle', (press, variant) => {
  const m = new Cut(press)
  cutBottle(m, Math.max(0, Math.min(6, variant)))
  return instance(m.finish(false))
})

import { define, Cut, instance } from '../kit.ts'
import { bore, boreOf } from '../staffway/index.ts'

export default define('staff.bore', (press, variant) => {
  const m = new Cut(press)
  bore(m, boreOf(variant))
  return instance(m.finish(false))
})

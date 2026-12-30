import { define, Cut, instance } from '../kit.ts'
import { staffway } from '../staffway/index.ts'

export default define('staff.cart', (press) => {
  const m = new Cut(press)
  staffway.cart(m)
  // It has a clip so that it counts among what moves: without one the whole still park was laid anew in every frame it rolled on (builder/still.ts).
  return instance(m.finish(false), { idle: 1 })
})

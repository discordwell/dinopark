import { define, Cut, instance } from '../kit.ts'
import { ochre, steel } from '../works.ts'
import { cartOf } from '../staffway/index.ts'

export default define('staff.cart', (press, variant) => {
  const m = new Cut(press)
  const own = cartOf(variant).inside
  if (own) own.cart(m)
  else { m.box(ochre, 0, 0.7, 0, 1.3, 0.7, 2.2); m.box(steel, 0, 0.18, 0, 1.1, 0.36, 1.6) }
  // It has a clip so that it counts among what moves: without one the whole still park was laid anew in every frame it rolled on (builder/still.ts).
  return instance(m.finish(false), { idle: 1 })
})

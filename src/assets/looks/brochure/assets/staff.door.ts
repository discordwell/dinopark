import { define, Cut, instance } from '../kit.ts'
import { door, doorOf } from '../staffway/index.ts'

export default define('staff.door', (press, variant) => {
  const m = new Cut(press)
  door(m, doorOf(variant))
  return instance(m.finish())
})

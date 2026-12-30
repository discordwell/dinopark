import { define, Cut, instance } from '../kit.ts'
import { mouth, mouthOf } from '../staffway/index.ts'

export default define('staff.mouth', (press, variant) => {
  const m = new Cut(press)
  mouth(m, mouthOf(variant))
  return instance(m.finish())
})

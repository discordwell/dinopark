import { define, Cut, instance } from '../kit.ts'
import { grate } from '../staffway/index.ts'

export default define('staff.grate', (press) => {
  const m = new Cut(press)
  grate(m)
  return instance(m.finish(false))
})

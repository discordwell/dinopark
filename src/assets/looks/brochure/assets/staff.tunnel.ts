import { define, Cut, instance } from '../kit.ts'
import { runOf } from '../staffway/index.ts'

export default define('staff.tunnel', (press, variant) => {
  const m = new Cut(press), { look, run } = runOf(variant)
  look.run(m, run)
  return instance(m.finish(false))
})

import { define, Cut, instance } from '../kit.ts'
import { runOf, seenThrough } from '../staffway/index.ts'

export default define('staff.tunnel', (press, variant) => {
  const m = new Cut(press), { look, run } = runOf(variant)
  look.run(m, run)
  const mesh = m.finish(false)
  return instance(run.lit === 'still' ? mesh : seenThrough(mesh, press))
})

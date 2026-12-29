import { define, Cut, instance } from '../kit.ts'
import { mouthOf, seenThrough } from '../staffway/index.ts'

export default define('staff.mouth', (press, variant) => {
  const m = new Cut(press), { look, mouth } = mouthOf(variant)
  look.mouth(m, mouth)
  const mesh = m.finish(mouth.lit === 'still')
  return instance(mouth.lit === 'still' ? mesh : seenThrough(mesh, press))
})

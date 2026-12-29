import { define, Cut, instance } from '../kit.ts'
import { mouthOf, seenThrough, staffway } from '../staffway/index.ts'

export default define('staff.mouth', (press, variant) => {
  const m = new Cut(press), mouth = mouthOf(variant)
  staffway.mouth(m, mouth)
  const mesh = m.finish(mouth.lit === 'still')
  return instance(mouth.lit === 'still' ? mesh : seenThrough(mesh, press))
})

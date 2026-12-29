import { define, Cut, instance } from '../kit.ts'
import { mouthOf } from '../staffway/index.ts'

export default define('staff.mouth', (press, variant) => {
  const m = new Cut(press), { look, mouth } = mouthOf(variant)
  look.mouth(m, mouth)
  return instance(m.finish(mouth.lit === 'still'))
})

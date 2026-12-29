import { define, Cut, instance } from '../kit.ts'
import { doorOf } from '../staffway/index.ts'

export default define('staff.door', (press, variant) => {
  const m = new Cut(press), { look, door } = doorOf(variant)
  look.door(m, door)
  return instance(m.finish(door.lit === 'still'))
})

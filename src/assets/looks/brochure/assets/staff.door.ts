import { define, Cut, instance } from '../kit.ts'
import { doorOf, seenThrough, staffway } from '../staffway/index.ts'

export default define('staff.door', (press, variant) => {
  const m = new Cut(press), door = doorOf(variant)
  staffway.door(m, door)
  const mesh = m.finish(door.lit === 'still')
  return instance(door.lit === 'still' ? mesh : seenThrough(mesh, press))
})

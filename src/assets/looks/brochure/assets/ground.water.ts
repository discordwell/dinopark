import { Cut, define, instance } from '../kit.ts'
import { waterSquare } from '../water.ts'

export default define('ground.water', (press, variant) => {
  const m = new Cut(press)
  waterSquare(m, variant)
  return instance(m.finish(false))
})

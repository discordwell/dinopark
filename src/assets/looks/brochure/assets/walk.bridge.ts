import { Cut, define, instance } from '../kit.ts'
import { bridgeOf, footbridge } from '../bridge.ts'

export default define('walk.bridge', (press, variant) => {
  const m = new Cut(press)
  footbridge(m, bridgeOf(variant))
  return instance(m.finish())
})

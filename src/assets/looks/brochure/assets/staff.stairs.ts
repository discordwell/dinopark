import { define, Cut, instance } from '../kit.ts'
import { DUG, doorOf, mouthOf, stairs } from '../staffway/index.ts'

export default define('staff.stairs', (press, variant) => {
  const m = new Cut(press), v = Math.max(0, variant), dug = DUG[Math.floor(v / 1000)] ?? 'there', n = v % 1000
  if (n >= 100) stairs(m, 'mouth', mouthOf(n - 100), dug)
  else stairs(m, 'door', doorOf(n), dug)
  return instance(m.finish(false))
})

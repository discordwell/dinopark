import { define, instance } from '../kit.ts'
import { hand } from '../ways/index.ts'

// R402: who sleeps along an area's own way (../ways/seam.ts). 0 to 3 a heap of small ones (frilled, plated, long-necked, runners); 9 one that hangs head down from a beam, its feet at 0.
// `idle`: asleep, by the seconds they breathe; `hold`: how far they are from sleep, 0 to 1.
export default define('keeper.way.sleeper', (press, variant) => {
  const { root, pose } = variant === 9 ? hand.sleeper(press) : hand.heap(press, Math.max(0, variant) % 4)
  return instance(root, { idle: 1e9, hold: 1 }, (clip, t) => (clip === 'hold' ? pose(t, 0) : pose(0, t)))
})

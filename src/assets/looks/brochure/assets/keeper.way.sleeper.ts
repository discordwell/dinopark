import { define, instance } from '../kit.ts'
import { hand } from '../ways/index.ts'

// R402: who sleeps along an area's own way (../ways/seam.ts). 0 to 3 a heap of small ones (frilled, plated, long-necked, runners); 9 one that hangs head down from a beam, its feet at 0.
// 4 and 5 a nest they have left, its shells broken, or whole with an egg rolled out of it.
// `idle`: asleep, by the seconds they breathe; `hold`: how far they are from sleep, 0 to 1, and twice the night's tick over that, by which what is awake moves (core/view/wayInView.ts HELD).
export default define('keeper.way.sleeper', (press, variant) => {
  const { root, pose } = variant === 9 ? hand.sleeper(press) : variant === 4 || variant === 5 ? hand.left(press, variant - 4) : hand.heap(press, Math.max(0, variant) % 4)
  return instance(root, { idle: 1e9, hold: 1e9 }, (clip, t) => (clip === 'hold' ? pose(t - 2 * Math.floor(t / 2), Math.floor(t / 2) / 30) : pose(0, t)))
})

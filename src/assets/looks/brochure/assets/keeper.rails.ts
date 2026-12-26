import { Cut, define, instance } from '../kit.ts'
import { hand } from '../rails/index.ts'

// R384: the rails of a long keepers' tunnel, about their own middle line, local +X along them: 0 four metres of them, 1 the quarter turn at a corner, 2 the stop at their end, 3 the sacks that lie across them.
export default define('keeper.rails', (press, variant) => {
  const m = new Cut(press)
  ;[hand.rails, hand.bend, hand.stop, hand.sacks][Math.max(0, variant) % 4]!(m)
  return instance(m.finish(false))
})

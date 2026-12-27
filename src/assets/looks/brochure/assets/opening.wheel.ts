import { Cut, define, instance } from '../kit.ts'
import { wheel } from './opening.door.ts'

// 531 (2026-12-27, far-11): "the wheel was not turned by me, hand only lay on it". The wheel on the side of the staff door he stands on, by itself, so that it goes round with his hand
// (src/core/view/opening.ts sets it on the leaf). The one on the other side, which only the raptor sees, is the leaf's own.
export default define('opening.wheel', (press) => {
  const m = new Cut(press)
  wheel(m)
  return instance(m.finish(false), {})
})

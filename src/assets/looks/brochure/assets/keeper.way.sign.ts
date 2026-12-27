import { Cut, define, instance } from '../kit.ts'
import { drawnWay, hand } from '../ways/index.ts'

// R402: the board by an area's house that shows its own way down (../ways/seam.ts), the same picture on both its faces.
export default define('keeper.way.sign', (press, variant) => {
  const m = new Cut(press)
  hand.sign(m, drawnWay(variant)[0])
  return instance(m.finish(false))
}, (_clip, _t, variant) => hand.signLamps(drawnWay(variant)[0]).map((l) => [...l]))

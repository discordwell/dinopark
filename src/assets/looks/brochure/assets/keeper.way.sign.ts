import { Cut, define, instance } from '../kit.ts'
import { WAY_SIGN } from '../../../../core/data/waysIn.ts'
import { hand, signedWay } from '../ways/index.ts'

// R402: the board by an area's house that shows its own way down (../ways/seam.ts), the same picture on both its faces; variant 1 of a way's ten: the one that stands at the way itself, with the keepers' words under it.
export default define('keeper.way.sign', (press, variant) => {
  const m = new Cut(press)
  hand.sign(m, signedWay(variant), variant % 10 === 1 ? WAY_SIGN.scale : undefined)
  return instance(m.finish(false))
}, (_clip, _t, variant) => hand.signLamps(signedWay(variant)).map((l) => [...l]))

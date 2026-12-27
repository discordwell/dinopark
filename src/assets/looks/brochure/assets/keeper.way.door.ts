import { define, instance } from '../kit.ts'
import type { Light } from '../press.ts'
import { drawnWay, hand } from '../ways/index.ts'

// R402: the hall's end of an area's own way (../ways/seam.ts), its front +Z into the hall, a little of the hall's light behind it on the way's own side: `open` 0 what hangs in it is shut, 1 it is pushed aside.
export default define('keeper.way.door', (press, variant) => {
  const { root, pose } = hand.door(press, drawnWay(variant)[0])
  return instance(root, { open: 1 }, (clip, t) => pose(clip === 'open' ? t : 0, 0))
}, (_clip, _t, variant) => [...hand.doorLamps(drawnWay(variant)[0]).map((l): Light => [...l]), [0, 1.9, -1.5, 1.3, undefined, drawnWay(variant)[0] === 'nets' ? 'cold' : 'ember']])

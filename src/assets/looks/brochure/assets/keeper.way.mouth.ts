import { define, instance } from '../kit.ts'
import { drawnWay, hand } from '../ways/index.ts'

// R402: where an area's own way goes down, in the place of a hatch (../ways/seam.ts), its front +Z. `turn`: how far he has worked it loose; `open`: how far it stands open; each 0 to 1.
export default define('keeper.way.mouth', (press, variant) => {
  const { root, pose } = hand.mouth(press, drawnWay(variant)[0])
  return instance(root, { turn: 1, open: 1 }, (clip, t) => pose(clip === 'turn' ? t : 1, clip === 'open' ? t : 0))
}, (_clip, _t, variant) => hand.mouthLamps(drawnWay(variant)[0]).map((l) => [...l]))

import { Cut, define, instance } from '../kit.ts'
import type { Light } from '../press.ts'
import { drawnWay, hand } from '../ways/index.ts'

// R402: an area's own way down (../ways/seam.ts), ten variants to a way: 0 to 3 four metres of it by kind, 4 and 5 where it turns (toward its +Z, toward its -Z), 6 its outer end under the mouth,
// 7 what is seen past the net. `on`: how far lightning stands over it, 0 to 1; else the seconds.
export default define('keeper.way.bay', (press, variant) => {
  const m = new Cut(press), [way, piece] = drawnWay(variant)
  if (piece === 7) hand.beyond(m)
  else if (piece === 6) hand.foot(m, way)
  else if (piece >= 4) hand.corner(m, way, piece === 4)
  else hand.bay(m, way, piece)
  return instance(m.finish(false), { idle: 1e9, on: 1 }, () => {})
}, (clip, t, variant): Light[] => {
  const [way, piece] = drawnWay(variant)
  // From 100 on its lamps are out.
  return piece === 7 || variant >= 100 ? [] : hand.lamps(way, piece === 6 ? 'foot' : piece >= 4 ? 'corner' : 'bay', piece, clip === 'on' ? 0 : t, clip === 'on' ? t : 0).map((l) => [...l])
})

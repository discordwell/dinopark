import { Group } from 'three'
import { Cut, define, instance, tile } from '../kit.ts'
import type { Light } from '../press.ts'
import { drawnWay, hand } from '../ways/index.ts'

// R402: an area's own way down (../ways/seam.ts), ten variants to a way: 0 to 3 four metres of it by kind, 4 and 5 where it turns (toward its +Z, toward its -Z), 6 its outer end under the mouth,
// 7 what is seen past the net. `on`: how far lightning stands over it, 0 to 1; else the seconds.
export default define('keeper.way.bay', (press, variant) => {
  const m = new Cut(press), [way, piece] = drawnWay(variant)
  if (piece === 7) {
    // Too far off for any lamp: it has the sky's own light on it, for as long as that stands, and else it is dark out there.
    m.surface = tile.interlock
    hand.beyond(m)
    const root = new Group(), far = m.finish(false)
    root.add(far)
    far.visible = false
    return instance(root, { idle: 1e9, on: 1 }, (clip, t) => { far.visible = clip === 'on' && t > 0.12 })
  }
  if (piece === 6) hand.foot(m, way)
  else if (piece >= 4) hand.corner(m, way, piece === 4)
  else hand.bay(m, way, piece)
  return instance(m.finish(false), { idle: 1e9, on: 1 }, () => {})
}, (clip, t, variant): Light[] => {
  const [way, piece] = drawnWay(variant)
  // From 100 on its lamps are out.
  // Along the nets a little of the night comes in from over the gorge, so that the planks and the rock are there.
  const night: Light[] = way === 'nets' && piece === 1 && clip !== 'on' ? [[0, 3.4, 3.6, 1.5, undefined, 'cold']] : []
  // Where the way turns there is light to see that it does, and to which hand (walked on the page, 2026-12-27: he stood with his nose to the dark boards and turned the wrong way): it lies to the hall's side of the turn.
  const turn: Light[] = piece === 4 || piece === 5 ? [[-1.2, way === 'nest' ? 1.1 : 1.9, piece === 4 ? 0.4 : -0.4, 2.6, undefined, way === 'nets' ? 'cold' : 'ember']] : []
  return piece === 7 || variant >= 100 ? [] : [...night, ...turn, ...hand.lamps(way, piece === 6 ? 'foot' : piece >= 4 ? 'corner' : 'bay', piece, clip === 'on' ? 0 : t, clip === 'on' ? t : 0).map((l): Light => [...l])]
})

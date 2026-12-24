import { Cut, define, instance } from '../kit.ts'
import { drawn, hallHand } from '../halls/index.ts'
import { BASIN } from '../../../../core/data/halls.ts'

/** How high over the floor the grate of the high land's shaft lies. */
const GRATE = 7.7

// An area's own keepers' hall (R352; ../halls/seam.ts): floor, ceiling and what is fixed in it, one mesh. Its lamps go by the clock and by what stands over its shaft.
export default define('keeper.own.hall', (press, variant) => {
  const m = new Cut(press)
  hallHand().shell(m, drawn(variant))
  const root = m.finish(false)
  if (drawn(variant) !== 'high') return instance(root, { idle: 1, on: 1 }, () => {})
  // What comes to the grate over the shaft: from one side of it, till its head is over the middle.
  const l = new Cut(press)
  hallHand().looks(l)
  const head = l.finish(false)
  root.add(head)
  return instance(root, { idle: 1, on: 1 }, (clip, t) => { head.visible = clip === 'on'; head.position.set(-2.6 * (1 - t), GRATE - 0.12, BASIN.z) })
}, (clip, t, variant) => hallHand().shellLamps(drawn(variant), clip === 'on' ? 0 : t, clip === 'on' ? t : 0).map((l) => [...l]))

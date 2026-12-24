import { define, instance } from '../kit.ts'
import { drawn, hallHand } from '../halls/index.ts'

// The one thing of an area's own hall that is done by hand, and what it sets going (R354; ../halls/seam.ts): `hold` by how far it is held, `on` by the seconds since it was done.
export default define('keeper.own.thing', (press, variant) => {
  const it = hallHand().thing(press, drawn(variant))
  const a = instance(it.root, { hold: 1, on: 1e9 }, (clip, t) => it.pose(clip === 'on' ? 1 : t, clip === 'on' ? t : null))
  a.setPose('hold', 0)
  return a
}, (clip, t, variant) => hallHand().thingLamps(drawn(variant), clip === 'on' ? 1 : t, clip === 'on' ? t : null).map((l) => [...l]))

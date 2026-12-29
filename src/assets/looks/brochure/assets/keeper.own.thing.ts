import { Group } from 'three'
import { define, instance } from '../kit.ts'
import { drawn, hall } from '../halls/index.ts'
import { laterOf } from '../halls/later/index.ts'

// The one thing of an area's own hall that is done by hand, and what it sets going (R354; ../halls/seam.ts): `hold` by how far it is held, `on` by the seconds since it was done. A later zone's room (../halls/later) has its own.
export default define('keeper.own.thing', (press, variant) => {
  const own = laterOf(variant)?.thing?.(press), it = own ?? hall.thing(press, drawn(variant))
  // The scene places this outer node at the hall's origin every frame.
  const a = instance(new Group().add(it.root), { hold: 1, on: 1e9 }, (clip, t) => it.pose(clip === 'on' ? 1 : t, clip === 'on' ? t : null))
  a.setPose('hold', 0)
  return a
}, (clip, t, variant) => {
  const later = laterOf(variant), [share, since] = clip === 'on' ? [1, t] : [t, null]
  return (later === undefined ? hall.thingLamps(drawn(variant), share, since) : later.thingLamps?.(share, since) ?? []).map((l) => [...l])
})
